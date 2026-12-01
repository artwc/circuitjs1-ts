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

import { Dialog } from "./Dialog";
import { moduleBaseURL } from "../../core/ModuleBase";
import { Locale } from "../../util/Locale";

export class AboutBox extends Dialog {

    constructor(version: string) {
        super();

        // Add versionString variable to SessionStorage for iFrame in AboutBox
        sessionStorage.setItem("versionString", version);

        const vp = document.createElement("div");
        vp.style.width = "560px";
        vp.style.maxWidth = "100%";
        this.dialogEl.appendChild(vp);

        const iframe = document.createElement("iframe");
        const lang = this.getLanguage();
        iframe.src = moduleBaseURL + (lang.toLowerCase().replace(/[_-].*$/, "") === "zh" ? "about_zh.html" : "about.html");
        iframe.width = "560";
        iframe.height = "600";
        iframe.style.maxWidth = "100%";
        iframe.style.maxHeight = "100%";
        iframe.scrolling = "auto";
        iframe.frameBorder = "0";
        vp.appendChild(iframe);

        vp.appendChild(document.createElement("br"));

        const okButton = document.createElement("button");
        okButton.textContent = Locale.LS("OK");
        okButton.onclick = () => this.closeDialog();
        vp.appendChild(okButton);

        this.show();
    }

    private getLanguage(): string {
        const queryLang = new URLSearchParams(window.location.search).get("lang");
        if (queryLang)
            return queryLang;

        try {
            const storedLang = window.localStorage.getItem("language");
            if (storedLang)
                return storedLang;
        } catch (e) {}

        return Locale.language();
    }
}

(window as any).AboutBox = AboutBox;
