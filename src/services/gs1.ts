import type { LabelDetails } from "../types";

function calculateCheckDigit(body: string): string {
  let sum = 0;
  for (let indexFromRight = 0; indexFromRight < body.length; indexFromRight += 1) {
    const digit = Number(body[body.length - 1 - indexFromRight]);
    sum += digit * (indexFromRight % 2 === 0 ? 3 : 1);
  }
  return String((10 - (sum % 10)) % 10);
}

export function normalizeGtin(value: string): string {
  if (!/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(value)) {
    throw new Error("Enter an 8, 12, 13, or 14-digit GTIN.");
  }

  const gtin = value.padStart(14, "0");
  if (calculateCheckDigit(gtin.slice(0, 13)) !== gtin[13]) {
    throw new Error("Enter a GTIN with a valid check digit.");
  }
  return gtin;
}

export function validateBestBeforeDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("Enter a valid best-before date.");
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error("Enter a valid best-before date.");
  }
  return value;
}

export function formatBestBeforeDate(value: string): string {
  if (!value) return "—";
  const [year, month, day] = value.split("-");
  return `${day}.${month}.${year.slice(-2)}`;
}

export function validateItemCount(value: string): string {
  if (!/^[1-9]\d{0,7}$/.test(value)) {
    throw new Error("Enter an item count between 1 and 99,999,999.");
  }
  return value;
}

export function createSsccBarcodeData(sscc: string): string {
  if (!/^\d{18}$/.test(sscc)) {
    throw new Error("A valid 18-digit SSCC is required to render the barcode.");
  }
  return `(00)${sscc}`;
}

export function createContentsBarcodeData(
  label: Pick<LabelDetails, "gtin" | "bestBefore" | "count">,
): string {
  const gtin = normalizeGtin(label.gtin);
  const bestBefore = validateBestBeforeDate(label.bestBefore);
  const count = validateItemCount(label.count);
  const gs1Date = `${bestBefore.slice(2, 4)}${bestBefore.slice(5, 7)}${bestBefore.slice(8, 10)}`;

  return `(02)${gtin}(37)${count}(15)${gs1Date}`;
}
