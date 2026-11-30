/// <reference types="vite/client" />
import { CircuitElm } from "./src/CircuitElm";
import { Graphics } from "./src/Graphics";
import { Color } from "./src/Color";
import { CirSim } from "./src/CirSim";
import { SimulationManager } from "./src/SimulationManager";
import { UIManager } from "./src/UIManager";
import { ScopeManager } from "./src/ScopeManager";
import { CircuitLoader } from "./src/CircuitLoader";
import { JSInterface } from "./src/JSInterface";
import { HookRegistry } from "./src/HookRegistry";
import { Locale } from "./src/Locale";
import * as LZString from "lz-string";
import "./src/canvas2svg.js";
import { ImageExporter } from "./src/ImageExporter";
import { CommandManager } from "./src/CommandManager";
import { registerElements, registerLastElements } from "./src/registerElements";
// these only install themselves into window or HookRegistry
import "./src/Adjustable";
import "./src/AboutBox";
import "./src/SliderDialog";
import "./src/ScopePropertiesDialog";
import "./src/ShortcutsDialog";
import "./src/ModelManagerDialog";
import "./src/ExportAsUrlDialog";
import "./src/ExportAsImageDialog";
import "./src/ScopeExportImageDialog";
import "./src/ImportFromDropboxDialog";

// used via the global (window.LZString) by CirSim.decompress() and ExportAsUrlDialog
(window as any).LZString = LZString;
// canvas2svg.js sets window.C2S; used by ImageExporter for SVG export

HookRegistry.createJSInterface = (app: any) => new JSInterface(app);

// loadLocale() launches the sim after determining the language (see circuitjs1.java)
await Locale.load();


// regression tests (see TestManager.ts): loaded only when asked for
{
    const qp = new URLSearchParams(window.location.search);
    if (["test", "testlist", "testui"].some(k => qp.has(k))) {
        const { TestManager } = await import("./src/TestManager");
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
