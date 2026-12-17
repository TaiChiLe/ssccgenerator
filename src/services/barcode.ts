import bwipjs from "bwip-js/browser";
import { createContentsBarcodeData, createSsccBarcodeData } from "./gs1";
import type { LabelDetails } from "../types";

function renderGs1Barcode(canvas: HTMLCanvasElement, text: string, scaleX: number): void {
  bwipjs.toCanvas(canvas, {
    bcid: "gs1-128",
    text,
    scaleX,
    scaleY: 3,
    height: 30,
    includetext: false,
    padding: 8,
  });
}

export function renderSsccBarcode(canvas: HTMLCanvasElement, sscc: string): void {
  renderGs1Barcode(canvas, createSsccBarcodeData(sscc), 5.1);
}

export function renderContentsBarcode(canvas: HTMLCanvasElement, label: LabelDetails): void {
  renderGs1Barcode(canvas, createContentsBarcodeData(label), 3.3);
}