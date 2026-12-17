export interface LabelDetails {
  sscc: string;
  gtin: string;
  bestBefore: string;
  count: string;
  company: string;
  description: string;
}

export interface GeneratorInput {
  companyPrefix: string;
  extensionDigit: string;
  startingSerial: string;
  gtin: string;
  bestBefore: string;
  itemCount: string;
  labelCount: number;
  company: string;
  description: string;
}