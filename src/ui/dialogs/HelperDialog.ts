/*
    SPDX-License-Identifier: GPL-2.0-or-later
    Copyright (C) 2026 章永峰 (artwc) <artwc@qq.com>
    Part of Circuit Simulator (a derivative work of CircuitJS1). See NOTICE for the
    copyright statement, the attribution and the third-party notices.
*/

import { Dialog } from "./Dialog";
import { moduleBaseURL } from "../../core/ModuleBase";
import { Locale } from "../../util/Locale";

export class HelperDialog extends Dialog {
    constructor(file: string) {
        super();
        this.dialogEl.innerHTML = "";

        const vp = document.createElement("div");
        vp.style.width = "880px";
        vp.style.maxWidth = "100%";
        this.dialogEl.appendChild(vp);

        const iframe = document.createElement("iframe");
        const normalized = this.getLanguage().toLowerCase();
        const isChinese = /^(zh(?:[-_]|$)|zh-tw|zh_tw|zh-cht)/.test(normalized);
        const dot = file.lastIndexOf(".");
        const base = dot >= 0 ? file.slice(0, dot) : file;
        const ext = dot >= 0 ? file.slice(dot) : "";
        const localizedFile = isChinese ? `${base}_zh${ext}` : file;
        iframe.src = moduleBaseURL + "helper/" + localizedFile;
        iframe.width = "880";
        iframe.height = "650";
        iframe.style.maxWidth = "100%";
        iframe.style.maxHeight = "100%";
        iframe.scrolling = "auto";
        iframe.frameBorder = "0";
        vp.appendChild(iframe);

        vp.appendChild(document.createElement("br"));
        const okButton = document.createElement("button");
        okButton.textContent = Locale.LS("closed");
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
