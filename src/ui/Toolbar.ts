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

import { CirSim } from "../core/CirSim";
import { UIManager } from "./UIManager";
import { Locale } from "../util/Locale";
import { MyCommand } from "../core/MyCommand";
import { icons } from "../assets/icons";

export class Toolbar {
    element: HTMLElement;
    private modeLabel: HTMLElement;
    private highlightableButtons: Map<string, HTMLElement> = new Map();
    private activeButton: HTMLElement | null = null;
    resistorButton: HTMLElement;

    // variant popups (from createButtonSet) and the buttons that open them, so
    // opening one can close the others, and tapping/clicking outside any of them
    // can close them all (mainly needed on touch devices, which have no hover-out)
    private paletteContainers: HTMLElement[] = [];
    private paletteButtons: HTMLElement[] = [];
    private globalPopupCloserInstalled = false;

    constructor() {
        const splitter = document.createElement('div');
        splitter.className = 'spliter';
        this.element = document.createElement('div');
        this.element.className = 'toolbar';  // colors and layout: style.css

        this.element.appendChild(this.createActionButton(icons.clearBlack,   "New Blank Circuit", ()=> {
            CirSim.theApp.undoManager?.pushUndo();
            CirSim.theApp.menus.readSetupFile("blank.txt", null);
        }));
        this.element.appendChild(this.createIconButton(icons.undo,   "Undo", new MyCommand("edit", "undo")));
        this.element.appendChild(this.createIconButton(icons.redo,   "Redo", new MyCommand("edit", "redo")));
        this.element.appendChild(this.createIconButton(icons.cut,    "Cut", new MyCommand("edit", "cut")));
        this.element.appendChild(this.createIconButton(icons.copy,   "Copy", new MyCommand("edit", "copy")));
        this.element.appendChild(this.createIconButton(icons.paste,  "Paste", new MyCommand("edit", "paste")));
        this.element.appendChild(this.createIconButton(icons.clone,  "Duplicate", new MyCommand("edit", "duplicate")));
        this.element.appendChild(splitter.cloneNode(true));
        this.element.appendChild(this.createIconButton(icons.search, "Find Component/Command...", new MyCommand("edit", "search")));
        this.element.appendChild(this.createIconButton(icons.zoom11,  "Zoom 100%", new MyCommand("zoom", "zoom100")));
        this.element.appendChild(this.createIconButton(icons.zoomIn,  "Zoom In", new MyCommand("zoom", "zoomin")));
        this.element.appendChild(this.createIconButton(icons.zoomOut, "Zoom Out", new MyCommand("zoom", "zoomout")));
        this.element.appendChild(splitter.cloneNode(true));
        if(document.fullscreenEnabled === true) {
            this.element.appendChild(this.createActionButton(icons.fullScreen, "Switch Screen", () => UIManager.theUI.toggleFullScreenMode()));
        }
        this.element.appendChild(this.createActionButton(icons.lightDark, "Switch Color Mode", () => UIManager.theUI.toggleDarkMode()));
        if(Locale.nativeLanguage() !== 'en') {
            this.element.appendChild(this.createActionButton(icons.language, "Switch Native Language", () => Locale.toggleLanguage()));
        }

        this.element.appendChild(splitter.cloneNode(true));

        this.element.appendChild(this.createIconButtonForClass(icons.wire, "WireElm"));
        this.resistorButton = this.createIconButtonForClass(icons.resistor, "ResistorElm");
        this.element.appendChild(this.resistorButton);
        this.element.appendChild(this.createIconButtonForClass(icons.ground, "GroundElm"));
        const capacitorInfo = [icons.capacitor, "CapacitorElm", icons.polarCapacitor, "PolarCapacitorElm"];
        this.element.appendChild(this.createButtonSet(capacitorInfo));
        this.element.appendChild(this.createIconButtonForClass(icons.inductor, "InductorElm"));
        this.element.appendChild(this.createIconButtonForClass(icons.diode, "DiodeElm"));
        const srcInfo = [icons.dcVoltageSource, "DCVoltageElm", icons.acVoltageSource, "ACVoltageElm"];
        this.element.appendChild(this.createButtonSet(srcInfo));
        this.element.appendChild(this.createIconButtonForClass(icons.rail, "RailElm"));

        const switchInfo = [icons.switch, "SwitchElm", icons.spdtSwitch, "Switch2Elm", icons.analogSwitch, "AnalogSwitchElm",
                            icons.analogSwitch2, "AnalogSwitch2Elm"];
        this.element.appendChild(this.createButtonSet(switchInfo));

        const opAmpInfo = [icons.opAmpBottom, "OpAmpElm", icons.opAmpTop, "OpAmpSwapElm"];
        this.element.appendChild(this.createButtonSet(opAmpInfo));

        const transistorInfo = [icons.npnTransistor, "NTransistorElm", icons.pnpTransistor, "PTransistorElm"];
        this.element.appendChild(this.createButtonSet(transistorInfo));

        const fetInfo = [icons.nmosfet, "NMosfetElm", icons.pmosfet, "PMosfetElm"];
        this.element.appendChild(this.createButtonSet(fetInfo));

        this.element.appendChild(this.createIconButtonForClass(icons.inverter, "InverterElm"));
        const gateInfo = [icons.andGate, "AndGateElm", icons.nandGate, "NandGateElm",
                          icons.orGate, "OrGateElm", icons.norGate, "NorGateElm", icons.xorGate, "XorGateElm",
                          icons.xnorGate, "XnorGateElm"];
        this.element.appendChild(this.createButtonSet(gateInfo));

        // Create and add the mode label
        this.modeLabel = document.createElement('span');
        this.styleModeLabel(this.modeLabel);
        this.element.appendChild(this.modeLabel);
    }

    setModeLabel(text: string): void { this.modeLabel.textContent = text; }

    private createIconButtonForClass(iconSvg: string, cls: string): HTMLElement {
        const app = CirSim.theApp;
        return this.createIconButton(iconSvg, app.getLabelTextForClass(cls) ?? cls, new MyCommand("main", cls));
    }

    // a plain button that runs an action directly, without a menu command
    private createActionButton(iconSvg: string, tooltip: string, action: () => void): HTMLElement {
        const iconLabel = document.createElement('span');
        iconLabel.innerHTML = iconSvg;
        iconLabel.title = Locale.LS(tooltip);
        iconLabel.classList.add('toolbarButton', 'svgIcon');
        iconLabel.addEventListener('click', action);
        return iconLabel;
    }

    private createIconButton(iconSvg: string, tooltip: string, command: MyCommand): HTMLElement {
        // Create a span to hold the icon
        const iconLabel = document.createElement('span');
        iconLabel.innerHTML = iconSvg;
        iconLabel.title = Locale.LS(tooltip);

        // look and hover effect: .toolbarButton in style.css
        iconLabel.classList.add('toolbarButton', 'svgIcon', command.className);

        // Add a click handler to perform the action
        iconLabel.addEventListener('click', () => {
            if (iconLabel === this.activeButton) {
                new MyCommand("main", "Select").execute();
                this.activeButton = null;
            } else
                command.execute();
        });
        // Prevent the context menu from appearing on right-click, since we don't have any right-click actions for toolbar buttons
        iconLabel.addEventListener('contextmenu', e => {
            e.preventDefault();
            e.stopPropagation();
        });


        // Track buttons that belong to the "main" command group
        if (command.getMenuName() === "main") {
            this.highlightableButtons.set(command.getItemName(), iconLabel);

            // pressing and dragging (rather than just clicking) drops a new element
            // where the mouse is released, instead of switching modes
            iconLabel.addEventListener('mousedown', (mde: MouseEvent) => {
                if (mde.button === 0)
                    UIManager.theUI.mouse.beginToolbarDrag(command.getItemName(), mde.clientX, mde.clientY);
            });
            this.addTouchDragSupport(iconLabel);

            // while hovering over an element-creation button, tell the user how to use it
            iconLabel.addEventListener('mouseover', () => {
                const label = CirSim.theApp.getLabelTextForClass(command.getItemName());
                if (label != null)
                    this.setModeLabel(label + Locale.LS(": Drag And Drop To Create"));
            });
            iconLabel.addEventListener('mouseout', () => UIManager.theUI.updateToolbar());
        }

        return iconLabel;
    }

    // Translate touch gestures on a toolbar button into the synthetic mouse events that
    // beginToolbarDrag/toolbarDragMove/toolbarDragEnd already expect, since iOS/touch browsers
    // don't emit real mousemove events during a touch-drag (they just pan the page instead).
    // touchstart re-dispatches a "mousedown" on the button itself, which the existing
    // mousedown handler picks up; touchmove/touchend dispatch "mousemove"/"mouseup" on the
    // document so the document-level listeners (which drive the drag once it's pending)
    // see them just like they would for a real mouse drag.
    private addTouchDragSupport(el: HTMLElement): void {
        let startX = 0, startY = 0, moved = false;
        const TAP_THRESHOLD = 6;
        el.addEventListener('touchstart', (e: TouchEvent) => {
            if (e.touches.length !== 1)
                return;
            const t = e.touches[0];
            startX = t.clientX;
            startY = t.clientY;
            moved = false;
            // touchmove below calls preventDefault(), which suppresses the browser's own
            // synthetic mouseover/mousedown/click sequence for this touch -- so dispatch
            // mouseover ourselves, otherwise hover-triggered popups (e.g. the variant
            // palette) never appear on touch devices.
            el.dispatchEvent(new MouseEvent('mouseover', { clientX: t.clientX, clientY: t.clientY, bubbles: true, cancelable: true }));
            el.dispatchEvent(new MouseEvent('mousedown', { clientX: t.clientX, clientY: t.clientY, bubbles: true, cancelable: true, button: 0 }));
        }, { passive: true });
        el.addEventListener('touchmove', (e: TouchEvent) => {
            if (e.touches.length !== 1)
                return;
            e.preventDefault();
            const t = e.touches[0];
            const dx = t.clientX - startX, dy = t.clientY - startY;
            if (dx*dx + dy*dy > TAP_THRESHOLD*TAP_THRESHOLD)
                moved = true;
            document.dispatchEvent(new MouseEvent('mousemove', { clientX: t.clientX, clientY: t.clientY, bubbles: true, cancelable: true }));
        }, { passive: false });
        el.addEventListener('touchend', (e: TouchEvent) => {
            e.preventDefault();
            const t = e.changedTouches[0];
            document.dispatchEvent(new MouseEvent('mouseup', { clientX: t.clientX, clientY: t.clientY, bubbles: true, cancelable: true }));
            // preventDefault() suppressed the browser's own synthetic click for this tap,
            // so re-create it ourselves when the touch didn't turn into a drag.
            if (!moved)
                el.dispatchEvent(new MouseEvent('click', { clientX: t.clientX, clientY: t.clientY, bubbles: true, cancelable: true }));
        }, { passive: false });
        el.addEventListener('touchcancel', (e: TouchEvent) => {
            const t = e.changedTouches[0];
            document.dispatchEvent(new MouseEvent('mouseup', { clientX: t.clientX, clientY: t.clientY, bubbles: true, cancelable: true }));
        }, { passive: true });
    }

    // Closes the palette once a touch that started on its owning button (which is
    // where the popup opens from) moves off of both the button and the popup.
    // Can't just close on touchstart/mousedown like a real mouse-drag effectively
    // does via mouseout -- touchstart on this same element is also what opens the
    // popup (see addTouchDragSupport's synthetic mouseover), so closing immediately
    // there would close the popup the instant it appears.
    private addPopupDismissOnLeave(el: HTMLElement, popupEl: HTMLElement): void {
        el.addEventListener('touchmove', (e: TouchEvent) => {
            if (e.touches.length !== 1)
                return;
            if (popupEl.style.display === 'none')
                return;
            const t = e.touches[0];
            const pr = popupEl.getBoundingClientRect();
            const er = el.getBoundingClientRect();
            const inPopup = t.clientX >= pr.left && t.clientX <= pr.right && t.clientY >= pr.top && t.clientY <= pr.bottom;
            const inButton = t.clientX >= er.left && t.clientX <= er.right && t.clientY >= er.top && t.clientY <= er.bottom;
            if (!inPopup && !inButton)
                this.closeAllPalettes();
        }, { passive: true });
    }

    private closeAllPalettes(): void {
        for (const p of this.paletteContainers)
            p.style.display = 'none';
    }

    // Closes all open variant popups when the user taps/clicks anywhere that isn't
    // one of the popups or one of the buttons that open them. Needed on touch
    // devices, which never send a mouseout to close a popup the way hovering away
    // does on desktop.
    private installGlobalPopupCloser(): void {
        if (this.globalPopupCloserInstalled)
            return;
        this.globalPopupCloserInstalled = true;

        const handler = (e: Event) => {
            const t = e.target;
            if (!(t instanceof Node))
                return;
            for (const p of this.paletteContainers)
                if (p.contains(t))
                    return;
            for (const b of this.paletteButtons)
                if (b.contains(t))
                    return;
            this.closeAllPalettes();
        };
        document.addEventListener('mousedown', handler);
        document.addEventListener('touchstart', handler, { passive: true });
    }

    // New method for creating variant buttons
    private createButtonSet(info: string[]): HTMLElement {
        const mainCommand = new MyCommand("main", info[1]);
        const app = CirSim.theApp;
        const iconLabel = this.createIconButton(info[0], app.getLabelTextForClass(info[1]) ?? info[1], mainCommand);

        const paletteContainer = document.createElement('div');
        paletteContainer.style.display = 'none';
        paletteContainer.className = 'palette-container';  // look and position: style.css

        for (let i = 0; i < info.length; i += 2) {
            // Create each variant button
            const variantButton = document.createElement('span');
            variantButton.innerHTML = info[i];
            variantButton.title = app.getLabelTextForClass(info[i + 1]) ?? info[i + 1];

            variantButton.className = 'paletteVariant';

            const command = new MyCommand("main", info[i + 1]);

            // Change the icon of the main button to reflect the variant selected, and
            // switch the mouse mode to it right away -- don't wait for a click event,
            // since hiding paletteContainer here means the browser won't deliver one
            // (hiding the click target between mousedown and mouseup suppresses it).
            const selectVariant = () => {
                iconLabel.innerHTML = info[i];
                this.highlightableButtons.delete(mainCommand.getItemName());
                this.highlightableButtons.set(command.getItemName(), iconLabel);
                mainCommand.setItemName(command.getItemName());
                this.closeAllPalettes();
                command.execute();  // switch to the mode for the selected variant
            };

            // Add click handler to update the main button and execute the command
            variantButton.addEventListener('click', () => selectVariant());

            // pressing and dragging (rather than just clicking) a variant drops that
            // variant directly, instead of switching modes
            variantButton.addEventListener('mousedown', (mde: MouseEvent) => {
                if (mde.button === 0) {
                    selectVariant();
                    UIManager.theUI.mouse.beginToolbarDrag(command.getItemName(), mde.clientX, mde.clientY);
                }
            });
            this.addTouchDragSupport(variantButton);

            // while hovering over a variant button, tell the user how to use it
            variantButton.addEventListener('mouseover', () => {
                const label = app.getLabelTextForClass(command.getItemName());
                if (label != null)
                    this.setModeLabel(label + Locale.LS(": Drag And Drop To Create"));
            });
            variantButton.addEventListener('mouseout', () => UIManager.theUI.updateToolbar());

            // Append the variant button to the palette container
            paletteContainer.appendChild(variantButton);
        }

        // Add the palette container to the document (or you could append it to the toolbar directly)
        document.body.appendChild(paletteContainer);

        this.paletteContainers.push(paletteContainer);
        this.paletteButtons.push(iconLabel);
        this.installGlobalPopupCloser();
        this.addPopupDismissOnLeave(iconLabel, paletteContainer);

        // Show palette on mouse-over
        iconLabel.addEventListener('mouseover', () => {
            // close any other open palette first
            for (const p of this.paletteContainers)
                if (p !== paletteContainer)
                    p.style.display = 'none';

            paletteContainer.style.display = 'flex';

            // Position the palette relative to the icon label
            const rect = iconLabel.getBoundingClientRect();
            const leftOffset = rect.left + window.scrollX - 12;
            const topOffset = rect.top + window.scrollY + iconLabel.offsetHeight - 2;
            paletteContainer.style.left = leftOffset + 'px';
            paletteContainer.style.top = topOffset + 'px';
        });

        // Hide palette on mouse-out
        iconLabel.addEventListener('mouseout', () => { paletteContainer.style.display = 'none'; });

        // Keep the palette visible when hovering over it
        paletteContainer.addEventListener('mouseover', () => paletteContainer.style.display = 'flex');
        paletteContainer.addEventListener('mouseout', () => { paletteContainer.style.display = 'none'; });

        return iconLabel;
    }

    private styleModeLabel(el: HTMLElement): void {
        el.className = 'toolbarModeLabel';
    }

    highlightButton(key: string): void {
        // Deactivate the currently active button
        if (this.activeButton !== null)
            this.activeButton.classList.remove('active');

        // Activate the new button
        const newActiveButton = this.highlightableButtons.get(key) ?? null;
        if (newActiveButton !== null) {
            newActiveButton.classList.add('active');
            this.activeButton = newActiveButton;
        }
    }

    setEuroResistors(euro: boolean): void {
        this.resistorButton.innerHTML = euro ? icons.euroResistor : icons.resistor;
    }
}
