/*
    SPDX-License-Identifier: GPL-2.0-or-later
    Copyright (C) 2026 章永峰 (artwc) <artwc@qq.com>
    Part of Circuit Simulator (a derivative work of CircuitJS1). See NOTICE for the
    copyright statement, the attribution and the third-party notices.
*/

// The toolbar's icons, one SVG file each. They are imported as text (`?raw`)
// rather than as image URLs because the toolbar inlines the markup into its
// buttons, where `currentColor` has to pick up the button's colour.
//
// Every file carries the xmlns and viewBox the toolbar needs, so its contents can
// be assigned to innerHTML as they are.
import undoSvg from "./undo.svg?raw";
import redoSvg from "./redo.svg?raw";
import cutSvg from "./cut.svg?raw";
import copySvg from "./copy.svg?raw";
import pasteSvg from "./paste.svg?raw";
import cloneSvg from "./clone.svg?raw";
import searchSvg from "./search.svg?raw";
import zoom11Svg from "./zoom11.svg?raw";
import zoomInSvg from "./zoom-in.svg?raw";
import zoomOutSvg from "./zoom-out.svg?raw";
import lightDarkSvg from "./light-dark.svg?raw";
import languageSvg from "./language.svg?raw";
import wireSvg from "./wire.svg?raw";
import resistorSvg from "./resistor.svg?raw";
import euroResistorSvg from "./euro-resistor.svg?raw";
import groundSvg from "./ground.svg?raw";
import capacitorSvg from "./capacitor.svg?raw";
import polarCapacitorSvg from "./polar-capacitor.svg?raw";
import diodeSvg from "./diode.svg?raw";
import switchSvg from "./switch.svg?raw";
import spdtSwitchSvg from "./spdt-switch.svg?raw";
import analogSwitchSvg from "./analog-switch.svg?raw";
import analogSwitch2Svg from "./analog-switch-2.svg?raw";
import dpdtSwitchSvg from "./dpdt-switch.svg?raw";
import dcVoltageSourceSvg from "./dc-voltage-source.svg?raw";
import acVoltageSourceSvg from "./ac-voltage-source.svg?raw";
import npnTransistorSvg from "./npn-transistor.svg?raw";
import pnpTransistorSvg from "./pnp-transistor.svg?raw";
import nmosfetSvg from "./nmosfet.svg?raw";
import pmosfetSvg from "./pmosfet.svg?raw";
import inductorSvg from "./inductor.svg?raw";
import railSvg from "./rail.svg?raw";
import andGateSvg from "./and-gate.svg?raw";
import orGateSvg from "./or-gate.svg?raw";
import xorGateSvg from "./xor-gate.svg?raw";
import nandGateSvg from "./nand-gate.svg?raw";
import norGateSvg from "./nor-gate.svg?raw";
import xnorGateSvg from "./xnor-gate.svg?raw";
import inverterSvg from "./inverter.svg?raw";
import opAmpTopSvg from "./op-amp-top.svg?raw";
import opAmpBottomSvg from "./op-amp-bottom.svg?raw";
import fullScreenSvg from "./full-screen.svg?raw";
import clearBlackSvg from "./clear-blank.svg?raw";
import playSvg from "./play.svg?raw";
import pauseSvg from "./pause.svg?raw";
import stopSvg from "./stop.svg?raw";
import forwardSvg from "./forward.svg?raw";
import restoreSvg from "./restore.svg?raw";

export const icons = {
    undo: undoSvg,
    redo: redoSvg,
    cut: cutSvg,
    copy: copySvg,
    paste: pasteSvg,
    clone: cloneSvg,
    search: searchSvg,
    zoom11: zoom11Svg,
    zoomIn: zoomInSvg,
    zoomOut: zoomOutSvg,
    lightDark: lightDarkSvg,
    language: languageSvg,
    wire: wireSvg,
    resistor: resistorSvg,
    euroResistor: euroResistorSvg,
    ground: groundSvg,
    capacitor: capacitorSvg,
    polarCapacitor: polarCapacitorSvg,
    diode: diodeSvg,
    switch: switchSvg,
    spdtSwitch: spdtSwitchSvg,
    analogSwitch: analogSwitchSvg,
    analogSwitch2: analogSwitch2Svg,
    dpdtSwitch: dpdtSwitchSvg,
    dcVoltageSource: dcVoltageSourceSvg,
    acVoltageSource: acVoltageSourceSvg,
    npnTransistor: npnTransistorSvg,
    pnpTransistor: pnpTransistorSvg,
    nmosfet: nmosfetSvg,
    pmosfet: pmosfetSvg,
    inductor: inductorSvg,
    rail: railSvg,
    andGate: andGateSvg,
    orGate: orGateSvg,
    xorGate: xorGateSvg,
    nandGate: nandGateSvg,
    norGate: norGateSvg,
    xnorGate: xnorGateSvg,
    inverter: inverterSvg,
    opAmpTop: opAmpTopSvg,
    opAmpBottom: opAmpBottomSvg,
    fullScreen: fullScreenSvg,
    clearBlack: clearBlackSvg,
    play: playSvg,
    pause: pauseSvg,
    stop: stopSvg,
    forward: forwardSvg,
    restore: restoreSvg,
} as const;
