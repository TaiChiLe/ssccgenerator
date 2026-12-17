/**
 * SSCC-18 generation utilities.
 *
 * The 17-digit body is:
 * extension digit + GS1 Company Prefix + serial reference.
 * The final digit is the GS1 Modulo-10 check digit.
 */

export function calculateGs1CheckDigit(body: string): string {
  if (!/^\d{17}$/.test(body)) {
    throw new Error("SSCC body must contain exactly 17 digits.");
  }

  let sum = 0;
  // Apply alternating 3/1 weights, starting with 3 at the right edge.
  for (let indexFromRight = 0; indexFromRight < body.length; indexFromRight += 1) {
    const digit = Number(body[body.length - 1 - indexFromRight]);
    sum += digit * (indexFromRight % 2 === 0 ? 3 : 1);
  }
  return String((10 - (sum % 10)) % 10);
}

export function validateCompanyPrefix(prefix: string): void {
  if (!/^\d{6,10}$/.test(prefix)) {
    throw new Error("Enter a numeric GS1 Company Prefix between 6 and 10 digits.");
  }
}

export function createSscc(
  companyPrefix: string,
  extensionDigit: string,
  serialReference: string,
): string {
  validateCompanyPrefix(companyPrefix);

  if (!/^\d$/.test(extensionDigit)) {
    throw new Error("Extension digit must be one digit (0–9).");
  }
  if (!/^\d+$/.test(serialReference)) {
    throw new Error("Serial reference must contain digits only.");
  }

  const serialWidth = 16 - companyPrefix.length;
  if (serialReference.length > serialWidth) {
    throw new Error(`This prefix leaves ${serialWidth} digits for the serial reference.`);
  }

  const serial = serialReference.padStart(serialWidth, "0");
  const body = `${extensionDigit}${companyPrefix}${serial}`;
  return `${body}${calculateGs1CheckDigit(body)}`;
}

export function incrementNumericString(value: string): string {
  // BigInt avoids precision loss for long serial references.
  return (BigInt(value) + 1n).toString();
}

export function isValidSscc(value: string): boolean {
  return /^\d{18}$/.test(value) && calculateGs1CheckDigit(value.slice(0, 17)) === value[17];
}