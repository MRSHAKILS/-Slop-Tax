export type LineItem = {
  description: string;
  amount: number;
};

export type Grade =
  | "ARTISANAL"
  | "MILDLY DERIVATIVE"
  | "FLUENT IN SLOP"
  | "CERTIFIED SLOP";

export type AuditResult = {
  closed: boolean;
  items: LineItem[];
  total: number;
  grade: Grade | null;
  note?: string | null;
  url?: string;
  sourceLabel?: string;
  scannedAt: string;
};
