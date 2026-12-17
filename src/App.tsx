import { useEffect, useMemo, useState } from "react";
import LabelPreview from "./components/LabelPreview";
import { createSscc, incrementNumericString, validateCompanyPrefix } from "./services/sscc";
import { normalizeGtin, validateBestBeforeDate, validateItemCount } from "./services/gs1";
import { downloadLabelsPdf } from "./services/pdf";
import type { GeneratorInput, LabelDetails } from "./types";

const STORAGE_KEY = "sscc-generator-settings";

const initial: GeneratorInput = {
  companyPrefix: "",
  extensionDigit: "0",
  startingSerial: "1",
  gtin: "",
  bestBefore: "",
  itemCount: "",
  labelCount: 1,
  company: "",
  description: "",
};

type SavedSettings = Pick<GeneratorInput, "companyPrefix" | "extensionDigit" | "startingSerial" | "company">;

function readSavedSettings(): { settings: Partial<SavedSettings>; error: string } {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return { settings: {}, error: "" };

    const parsed: unknown = JSON.parse(stored);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new Error("Saved settings have an invalid format.");
    }

    const values = parsed as Record<string, unknown>;
    const settings: Partial<SavedSettings> = {};
    if (typeof values.companyPrefix === "string") settings.companyPrefix = values.companyPrefix;
    if (typeof values.extensionDigit === "string") settings.extensionDigit = values.extensionDigit;
    if (typeof values.startingSerial === "string") settings.startingSerial = values.startingSerial;
    if (typeof values.company === "string") settings.company = values.company;
    return { settings, error: "" };
  } catch {
    return { settings: {}, error: "Saved settings could not be loaded from this browser." };
  }
}

export default function App() {
  const [savedSettings] = useState(readSavedSettings);
  const [form, setForm] = useState<GeneratorInput>(() => ({ ...initial, ...savedSettings.settings }));
  const [labels, setLabels] = useState<LabelDetails[]>([]);
  const [error, setError] = useState("");
  const [storageError, setStorageError] = useState(savedSettings.error);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      const settings: SavedSettings = {
        companyPrefix: form.companyPrefix,
        extensionDigit: form.extensionDigit,
        startingSerial: form.startingSerial,
        company: form.company,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      setStorageError("");
    } catch {
      setStorageError("Settings could not be saved to this browser.");
    }
  }, [form.companyPrefix, form.extensionDigit, form.startingSerial, form.company]);

  const update = <K extends keyof GeneratorInput>(key: K, value: GeneratorInput[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const buildLabels = (): LabelDetails[] => {
    validateCompanyPrefix(form.companyPrefix);
    if (!/^\d$/.test(form.extensionDigit)) throw new Error("Extension digit must be one digit.");
    if (!/^\d+$/.test(form.startingSerial)) throw new Error("Starting serial reference must contain digits only.");
    if (!Number.isInteger(form.labelCount) || form.labelCount < 1 || form.labelCount > 500) {
      throw new Error("Choose between 1 and 500 labels.");
    }
    const gtin = normalizeGtin(form.gtin);
    const bestBefore = validateBestBeforeDate(form.bestBefore);
    const count = validateItemCount(form.itemCount);

    const result: LabelDetails[] = [];
    let serial = form.startingSerial;
    for (let i = 0; i < form.labelCount; i += 1) {
      result.push({
        sscc: createSscc(form.companyPrefix, form.extensionDigit, serial),
        gtin,
        bestBefore,
        count,
        company: form.company.trim(),
        description: form.description.trim(),
      });
      serial = incrementNumericString(serial);
    }
    return result;
  };

  const generate = () => {
    try {
      const result = buildLabels();
      setLabels(result);
      setError("");
      // Advance the serial input to the next unused serial.
      let next = form.startingSerial;
      for (let i = 0; i < result.length; i += 1) next = incrementNumericString(next);
      update("startingSerial", next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to generate SSCC labels.");
      setLabels([]);
    }
  };

  const exportPdf = async () => {
    try {
      setBusy(true);
      setError("");
      const exportLabels = labels.length ? labels : buildLabels();
      await downloadLabelsPdf(exportLabels);
      if (!labels.length) setLabels(exportLabels);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "PDF export failed.");
    } finally {
      setBusy(false);
    }
  };

  const previewLabel = labels[0] ?? null;
  const previewCount = useMemo(() => labels.length, [labels]);

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <div className="eyebrow">WAREHOUSE TOOLS</div>
          <h1>SSCC Label Generator</h1>
          <p>Generate GS1-128 logistics labels · A6 PDF export</p>
        </div>
        <span className="version-pill">MVP · 0.1</span>
      </header>

      <div className="workspace">
        <section className="panel form-panel">
          <h2>Label configuration</h2>
          <div className="field">
            <label htmlFor="prefix">GS1 Company Prefix</label>
            <input id="prefix" inputMode="numeric" value={form.companyPrefix}
              placeholder="e.g. 9312345" onChange={(e) => update("companyPrefix", e.target.value.replace(/\D/g, "").slice(0, 10))} />
            <small>Use the prefix allocated to your organisation by GS1. Length determines the available serial-reference digits.</small>
          </div>
          <div className="two-columns">
            <div className="field">
              <label htmlFor="extension">Extension digit</label>
              <input id="extension" inputMode="numeric" maxLength={1} value={form.extensionDigit}
                onChange={(e) => update("extensionDigit", e.target.value.replace(/\D/g, "").slice(0, 1))} />
            </div>
            <div className="field">
              <label htmlFor="serial">Starting serial reference</label>
              <input id="serial" inputMode="numeric" value={form.startingSerial}
                onChange={(e) => update("startingSerial", e.target.value.replace(/\D/g, ""))} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="gtin">Content GTIN</label>
            <input id="gtin" inputMode="numeric" maxLength={14} value={form.gtin}
              placeholder="8, 12, 13, or 14 digits"
              onChange={(e) => update("gtin", e.target.value.replace(/\D/g, "").slice(0, 14))} />
            <small>Encoded as AI (02). GTINs shorter than 14 digits are padded with leading zeros.</small>
          </div>
          <div className="two-columns">
            <div className="field">
              <label htmlFor="bestBefore">Best Before Date</label>
              <input id="bestBefore" type="date" value={form.bestBefore}
                onChange={(e) => update("bestBefore", e.target.value)} />
              <small>Printed as DD.MM.YY and encoded as AI (15).</small>
            </div>
            <div className="field">
              <label htmlFor="itemCount">Count</label>
              <input id="itemCount" type="number" min="1" max="99999999" step="1" inputMode="numeric"
                value={form.itemCount} onChange={(e) => update("itemCount", e.target.value)} />
              <small>Encoded as AI (37), from 1 to 99,999,999.</small>
            </div>
          </div>
          <div className="field">
            <label htmlFor="labelCount">Number of labels</label>
            <input id="labelCount" type="number" min="1" max="500" value={form.labelCount}
              onChange={(e) => update("labelCount", Number(e.target.value))} />
          </div>
          <div className="field">
            <label htmlFor="company">Company / sender name <span>(optional)</span></label>
            <input id="company" maxLength={60} value={form.company} placeholder="Your company name"
              onChange={(e) => update("company", e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="description">Product description <span>(optional)</span></label>
            <input id="description" maxLength={60} value={form.description} placeholder="e.g. OIL 330ML CO330V6"
              onChange={(e) => update("description", e.target.value)} />
          </div>
          {error && <div className="error-message" role="alert">{error}</div>}
          {storageError && <div className="error-message" role="alert">{storageError}</div>}
          <button className="button button-primary full-width" onClick={generate}>Generate preview</button>
          <button className="button button-secondary full-width" onClick={exportPdf} disabled={busy}>
            {busy ? "Preparing PDF…" : `Download A6 PDF${previewCount > 1 ? ` (${previewCount} pages)` : ""}`}
          </button>
          <p className="form-footnote">Your GS1 company prefix, extension digit, starting serial reference, and sender name are saved in this browser. Keep a controlled record of issued numbers to avoid reuse.</p>
        </section>

        <LabelPreview label={previewLabel} />
      </div>
    </main>
  );
}