import { useEffect, useRef } from "react";
import type { LabelDetails } from "../types";
import { renderContentsBarcode, renderSsccBarcode } from "../services/barcode";
import { createContentsBarcodeData, createSsccBarcodeData, formatBestBeforeDate } from "../services/gs1";

interface Props {
  label: LabelDetails | null;
}

export default function LabelPreview({ label }: Props) {
  const ssccCanvasRef = useRef<HTMLCanvasElement>(null);
  const contentsCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!label || !ssccCanvasRef.current || !contentsCanvasRef.current) return;
    try {
      renderSsccBarcode(ssccCanvasRef.current, label.sscc);
      renderContentsBarcode(contentsCanvasRef.current, label);
    } catch (error) {
      console.error(error);
    }
  }, [label]);

  return (
    <section className="panel preview-panel">
      <div className="section-heading">
        <h2>Label preview</h2>
        <span>A6 portrait · 105 × 148 mm</span>
      </div>
      <div className="preview-stage">
        <article className="label">
          <div className="label-company">{label?.company || "COMPANY NAME"}</div>
          <div className="label-sscc-heading">SSCC</div>
          <div className="label-sscc-number">{label?.sscc || "000000000000000000"}</div>
          {label?.description && <div className="label-description">{label.description}</div>}
          <div className="label-product-details">
            <div><b>CONTENT</b><span>{label?.gtin || "—"}</span></div>
            <div><b>COUNT</b><span>{label?.count || "—"}</span></div>
          </div>
          <div className="label-best-before">
            <b>BEST BEFORE (ddmmyy)</b>
            <span>{label ? formatBestBeforeDate(label.bestBefore) : "—"}</span>
          </div>
          <div className="barcode-stack">
            <div className="barcode-area">
              <canvas ref={contentsCanvasRef} aria-label="GS1-128 contents barcode" />
              {label && <div className="barcode-human-readable">{createContentsBarcodeData(label)}</div>}
            </div>
            <div className="barcode-area">
              <canvas ref={ssccCanvasRef} aria-label="SSCC GS1-128 barcode" />
              {label && <div className="barcode-human-readable">{createSsccBarcodeData(label.sscc)}</div>}
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}