/*
    Copyright (C) Paul Falstad and Iain Sharp

    This file is part of CircuitJS1.

    CircuitJS1 is free software: you can redistribute it and/or modify
    it under the terms of the GNU General Public License as published by
    the Free Software Foundation, either version 2 of the License, or
    (at your option) any later version.

    CircuitJS1 is distributed in the hope that it will be useful,
    but WITHOUT ANY WARRANTY; without even the implied warranty of
    MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
    GNU General Public License for more details.

    You should have received a copy of the GNU General Public License
    along with CircuitJS1.  If not, see <http://www.gnu.org/licenses/>.
*/

import { CirSim } from "./CirSim";
import { CircuitLoader } from "../io/CircuitLoader";
import { ModelRegistry } from "../models/ModelRegistry";

class UndoItem {
    dump: string;
    scale: number;
    transform4: number;
    transform5: number;

    constructor(sim: CirSim, dump: string) {
        this.dump = dump;
        this.scale = sim.transform[0];
        this.transform4 = sim.transform[4];
        this.transform5 = sim.transform[5];
    }
}

export class UndoManager {
    sim: CirSim;
    undoStack: UndoItem[];
    redoStack: UndoItem[];
    // a circuit given by the URL is held: the local save is neither written nor restored until
    // the circuit is modified (urlBaseline is its dump once it has finished loading)
    private urlHeld = false;
    private urlBaseline: string | null = null;
    // the view (zoom and position) the saved circuit was last seen with
    recoveryView: { scale: number; transform4: number; transform5: number } | null = null;

    constructor(sim: CirSim) {
        this.sim = sim;
        this.undoStack = [];
        this.redoStack = [];
    }

    holdForUrlCircuit(): void {
        this.urlHeld = true;
        this.urlBaseline = null;
    }

    // call once the URL circuit has finished loading
    urlCircuitLoaded(): void {
        if (this.urlHeld)
            this.urlBaseline = UndoManager.withoutSliders(this.sim.dumpCircuit());
    }

    // the dump without the sidebar slider settings (simulation speed, current speed, power
    // brightness), which are saved in the root element
    static withoutSliders(dump: string): string {
        const end = dump.indexOf('>');
        if (end < 0)
            return dump;
        return dump.substring(0, end).replace(/ (ic|cb|pb)="[^"]*"/g, "") + dump.substring(end);
    }

    pushUndo(): void {
        this.redoStack.length = 0;
        const s = this.sim.dumpCircuit();
        // (moving a sidebar slider isn't an undoable change, and shouldn't mark the circuit changed)
        if (this.undoStack.length > 0 &&
                UndoManager.withoutSliders(s) === UndoManager.withoutSliders(this.undoStack[this.undoStack.length - 1].dump))
            return;
        this.undoStack.push(new UndoItem(this.sim, s));
        this.enableUndoRedo();
        this.sim.savedFlag = false;
        this.sim.unsavedChanges = true;
        this.writeRecoveryToStorage();
    }

    doUndo(): void {
        this.undoOrRedo(this.undoStack, this.redoStack);
    }

    doRedo(): void {
        this.undoOrRedo(this.redoStack, this.undoStack);
    }

    // load the top state of the from stack, pushing the current state onto the other stack
    private undoOrRedo(from: UndoItem[], to: UndoItem[]): void {
        const dump = this.sim.dumpCircuit();
        // skip states identical to the current one (edits push the state after the change too),
        // so undo doesn't appear to do nothing
        const cur = UndoManager.withoutSliders(dump);
        while (from.length > 0 && UndoManager.withoutSliders(from[from.length - 1].dump) === cur)
            from.pop();
        if (from.length > 0) {
            to.push(new UndoItem(this.sim, dump));
            this.loadUndoItem(from.pop()!);
        }
        this.enableUndoRedo();
    }

    loadUndoItem(ui: UndoItem): void {
        // everything in an undo state was loaded when it was saved
        ModelRegistry.loadingUndoState = true;
        try {
            this.sim.loader.readCircuitNow(ui.dump, CircuitLoader.RC_NO_CENTER | CircuitLoader.RC_KEEP_MODELS);
        } finally {
            ModelRegistry.loadingUndoState = false;
        }
        this.sim.transform[0] = this.sim.transform[3] = ui.scale;
        this.sim.transform[4] = ui.transform4;
        this.sim.transform[5] = ui.transform5;
        this.writeRecoveryToStorage();
    }

    async doRecover(): Promise<void> {
        this.pushUndo();
        await this.restoreRecovery();
        this.sim.allowSave(false);
        this.sim.menus.recoverItem.setEnabled(false);
        this.sim.unsavedChanges = false;
    }

    // read the saved circuit back, keeping the view (zoom and position) it was saved with
    async restoreRecovery(): Promise<void> {
        const view = this.recoveryView;
        await this.sim.loader.readCircuit(this.sim.recovery!, CircuitLoader.RC_NO_CENTER);
        if (view != null) {
            this.sim.transform[0] = this.sim.transform[3] = view.scale;
            this.sim.transform[4] = view.transform4;
            this.sim.transform[5] = view.transform5;
        }
        this.writeRecoveryToStorage();
    }

    enableUndoRedo(): void {
        this.sim.menus.redoItem.setEnabled(this.redoStack.length > 0);
        this.sim.menus.undoItem.setEnabled(this.undoStack.length > 0);
    }

    writeRecoveryToStorage(): void {
        const stor = window.localStorage;
        if (stor == null)
            return;
        // while a superseded URL circuit is held, the local save stays as it is
        if (this.urlHeld) {
            if (this.urlBaseline == null)
                return;
            if (UndoManager.withoutSliders(this.sim.dumpCircuit()) === this.urlBaseline)
                return;
            this.urlHeld = false;
        }
        // while a subcircuit is being edited in place, the circuit on screen is just its
        // contents; keep the whole circuit (as it was when editing started) instead
        const ctx = this.sim.contextStack;
        const s = ctx.length > 0 ? ctx[0].circuitDump : this.sim.dumpCircuit();
        stor.setItem("circuitRecovery", s);
        if (ctx.length === 0) {
            const t = this.sim.transform;
            stor.setItem("circuitRecoveryView", JSON.stringify({ scale: t[0], transform4: t[4], transform5: t[5] }));
        }
    }

    readRecovery(): void {
        const stor = window.localStorage;
        if (stor == null)
            return;
        this.sim.recovery = stor.getItem("circuitRecovery");
        try {
            const v = stor.getItem("circuitRecoveryView");
            this.recoveryView = v == null ? null : JSON.parse(v);
        } catch (e) {
            this.recoveryView = null;
        }
    }
}

