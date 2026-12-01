/*
    SPDX-License-Identifier: GPL-2.0-or-later
    Part of Circuit Simulator (a derivative work of CircuitJS1). See NOTICE for the
    copyright statement, the attribution and the third-party notices.
*/

/// <reference types="vite/client" />
import { CirSim } from "./core/CirSim";
import { SimulationManager } from "./core/SimulationManager";
import { UIManager } from "./ui/UIManager";
import { CircuitLoader } from "./io/CircuitLoader";
import "./style.css";
import { JSInterface } from "./io/JSInterface";
import { HookRegistry } from "./core/HookRegistry";
import { Locale } from "./util/Locale";
import * as LZString from "lz-string";
import { ImageExporter } from "./io/ImageExporter";
import { CommandManager } from "./core/CommandManager";
import { registerElements, registerLastElements } from "./core/registerElements";
// these only install themselves into window or HookRegistry
import "./ui/controls/Adjustable";
import "./ui/dialogs/AboutBox";
import "./ui/dialogs/SliderDialog";
import "./ui/dialogs/ScopePropertiesDialog";
import "./ui/dialogs/ShortcutsDialog";
import "./ui/dialogs/ModelManagerDialog";
import "./ui/dialogs/ExportAsUrlDialog";
import "./ui/dialogs/ExportAsImageDialog";
import "./ui/dialogs/ScopeExportImageDialog";
import "./ui/dialogs/ImportFromDropboxDialog";

// used via the global (window.LZString) by CirSim.decompress() and ExportAsUrlDialog
(window as any).LZString = LZString;

HookRegistry.createJSInterface = (app: any) => new JSInterface(app);

// loadLocale() launches the sim after determining the language (see circuitjs1.java)
await Locale.load();


// regression tests (see TestManager.ts): loaded only when asked for
{
    const qp = new URLSearchParams(window.location.search);
    if (["test", "testlist", "testui"].some(k => qp.has(k))) {
        const { TestManager } = await import("./core/TestManager");
        TestManager.enabled = qp.has("testui");
    }
}

const app = new CirSim();
await app.init({ SimulationManager, UIManager, ImageExporter, CommandManager, CircuitLoader,
                 registerElements, registerLastElements });

// the UI tests (ui-tests/) reach into the app through this
if (new URLSearchParams(window.location.search).has("uitest"))
    (window as any).__app = app;

// load circuit

/*
const loader = new CircuitLoader(app, sim, new ScopeManager(), app.menus);
const file = '/circuits/amp-invert.txt';
loader.loadCircuitFromUrl(file, null);
*/
