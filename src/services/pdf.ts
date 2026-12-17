import { jsPDF } from "jspdf";
import type { LabelDetails } from "../types";
import { renderContentsBarcode, renderSsccBarcode } from "./barcode";
import { createContentsBarcodeData, createSsccBarcodeData, formatBestBeforeDate } from "./gs1";

function makeBarcodeDataUrl(render: (canvas: HTMLCanvasElement) => void): string {
  const canvas = document.createElement("canvas");
  render(canvas);
  return canvas.toDataURL("image/png");
}

/** A6 portrait PDF, one logistics label per page. */
export async function downloadLabelsPdf(labels: LabelDetails[]): Promise<void> {
  if (labels.length === 0) throw new Error("There are no labels to export.");

  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a6" });
  const pageWidth = 105;
  const margin = 8;

  for (let index = 0; index < labels.length; index += 1) {
    if (index > 0) pdf.addPage("a6", "portrait");
    const label = labels[index];
    const ssccBarcode = makeBarcodeDataUrl((canvas) => renderSsccBarcode(canvas, label.sscc));
    const contentsBarcode = makeBarcodeDataUrl((canvas) => renderContentsBarcode(canvas, label));

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(14);
    if (label.company) pdf.text(label.company.toUpperCase(), pageWidth / 2, 15, {
      align: "center",
      maxWidth: pageWidth - margin * 2,
    });
    pdf.setLineWidth(0.6);
    pdf.line(margin, 19, pageWidth - margin, 19);

    pdf.setFontSize(8);
    pdf.text("SSCC", margin + 10, 25);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(13);
    pdf.text(label.sscc, margin + 10, 32);

    pdf.setFontSize(11);
    if (label.description) pdf.text(label.description, margin + 10, 42, {
      maxWidth: pageWidth - margin * 2 - 20,
    });

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.text("CONTENT", margin + 10, 52);
    pdf.text("COUNT", pageWidth / 2 + 5, 52);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
    pdf.text(label.gtin, margin + 10, 58);
    pdf.text(label.count, pageWidth / 2 + 5, 58);

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.text("BEST BEFORE (ddmmyy)", margin + 10, 67);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
    pdf.text(formatBestBeforeDate(label.bestBefore), margin + 10, 73);
    pdf.setLineWidth(0.4);
    pdf.line(margin, 78, pageWidth - margin, 78);

    const addBarcode = (dataUrl: string, top: number): number => {
      const { width, height } = pdf.getImageProperties(dataUrl);
      const scale = Math.min((pageWidth - margin * 2) / width, 26 / height);
      const barcodeWidth = width * scale;
      const barcodeHeight = height * scale;
      pdf.addImage(dataUrl, "PNG", (pageWidth - barcodeWidth) / 2, top, barcodeWidth, barcodeHeight);
      return barcodeHeight;
    };

    let y = 80;
    y += addBarcode(contentsBarcode, y) + 2;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.text(createContentsBarcodeData(label), pageWidth / 2, y, { align: "center" });
    y += 7;
    y += addBarcode(ssccBarcode, y) + 2;
    pdf.text(createSsccBarcodeData(label.sscc), pageWidth / 2, y, { align: "center" });
  }

  pdf.save(`SSCC-labels-${new Date().toISOString().slice(0, 10)}.pdf`);
}