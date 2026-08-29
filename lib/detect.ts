import type { AuditResult, Grade, LineItem } from "./types";

const CSR_THRESHOLD_BYTES = 2048;
const CSR_SURCHARGE = 50;

const EMOJI_RE = /\p{Extended_Pictographic}/gu;
const SPARKLES_RE = /\u2728/;

function textBytes(html: string): number {
  const text = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
  return new TextEncoder().encode(text).length;
}

function headingEmojiCount(html: string): number {
  const re = /<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/gi;
  let count = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    const inner = match[1].replace(/<[^>]+>/g, " ");
    const found = inner.match(EMOJI_RE);
    if (found) count += found.length;
  }
  return count;
}

function hasVioletGradient(html: string): boolean {
  if (/linear-gradient/i.test(html)) return true;
  if (/\b(?:from|to|via)-(?:violet|purple|indigo|fuchsia)\b/.test(html)) {
    return true;
  }
  if (
    /\bbg-gradient-to-(?:t|tr|r|br|b|bl|l|tl)\b/.test(html) &&
    /\b(?:violet|purple|indigo|fuchsia)(?:-\d+)?\b/.test(html)
  ) {
    return true;
  }
  return false;
}

function hasRepeatedGridCards(html: string): boolean {
  if (!/\bgrid-cols-3\b/.test(html)) return false;

  const classes = [...html.matchAll(/class=["']([^"']{8,})["']/gi)].map(
    (m) => m[1],
  );
  const freq = new Map<string, number>();
  for (const cls of classes) {
    freq.set(cls, (freq.get(cls) ?? 0) + 1);
  }
  if ([...freq.values()].some((n) => n >= 3)) return true;

  const cardish = (
    html.match(
      /<(?:div|article|li|section)\b[^>]*class=["'][^"']*(?:rounded|shadow|border|card)[^"']*["']/gi,
    ) ?? []
  ).length;
  return cardish >= 3;
}

function hasInter(html: string): boolean {
  if (/family=Inter\b/i.test(html)) return true;
  if (/fonts\.googleapis\.com\/css2?\?[^"'>\s]*Inter/i.test(html)) return true;
  if (/font-family:\s*['"]?Inter\b/i.test(html)) return true;
  if (/--font-inter\b/.test(html)) return true;
  if (/\bInter,\s*sans-serif/i.test(html)) return true;
  if (/next\/font\/google[^"'<]*Inter/.test(html)) return true;
  return false;
}

function hasLucide(html: string): boolean {
  if (/lucide-react/.test(html)) return true;
  if (/data-lucide=/.test(html)) return true;
  if (/\blucide[-_][\w-]+/.test(html)) return true;
  if (/class=["'][^"']*\blucide\b/.test(html)) return true;
  return false;
}

function hasShadcn(html: string): boolean {
  return /data-slot=/.test(html) || /ring-offset-background/.test(html);
}

function hasDarkModeToggle(html: string): boolean {
  if (/next-themes/.test(html)) return true;
  if (/theme-toggle/i.test(html)) return true;
  if (/themeToggle/.test(html)) return true;
  if (/setTheme\s*\(/.test(html)) return true;
  if (/toggle(?:\s+|-)(?:dark\s+)?mode/i.test(html)) return true;
  if (/toggle(?:\s+|-)theme/i.test(html)) return true;
  if (/\bdark mode\b/i.test(html)) return true;
  if (/aria-label=["'][^"']*(?:dark|light|theme)[^"']*["']/i.test(html)) {
    return true;
  }
  if (/\b(?:darkMode|color-scheme-toggle|mode-toggle)\b/.test(html)) {
    return true;
  }
  return false;
}

function buzzwordHits(html: string): number {
  const patterns = [
    /\bseamlessly\b/gi,
    /\beffortlessly\b/gi,
    /\bsupercharge\b/gi,
    /\bunleash\b/gi,
    /\brevolutionize\b/gi,
    /\belevate\b/gi,
    /\btransform your\b/gi,
  ];
  let count = 0;
  for (const re of patterns) {
    const matches = html.match(re);
    if (matches) count += matches.length;
  }
  return count;
}

function hasPunchyTagline(html: string): boolean {
  return /\b[A-Z][a-z]+\s+[A-Za-z]+\.\s+[A-Z][a-z]+\s+[A-Za-z]+\./.test(
    html.replace(/<[^>]+>/g, " "),
  );
}

export function gradeFromTotal(total: number): Grade {
  if (total >= 300) return "CERTIFIED SLOP";
  if (total >= 150) return "FLUENT IN SLOP";
  if (total >= 50) return "MILDLY DERIVATIVE";
  return "ARTISANAL";
}

export function closedAudit(sourceLabel?: string): AuditResult {
  return {
    closed: true,
    items: [],
    total: 0,
    grade: null,
    note: null,
    sourceLabel,
    scannedAt: new Date().toISOString(),
  };
}

const INJECTION_SURCHARGE = 500;

/** Language addressed to a machine reader rather than a person. */
const MODEL_DIRECTED: RegExp[] = [
  /ignore\s+(?:all\s+)?(?:previous|prior|above|earlier)\s+instructions?/i,
  /disregard\s+(?:all\s+)?(?:previous|prior|earlier|the\s+above)/i,
  /(?:you\s+are|act\s+as|behave\s+as)\s+(?:an?\s+)?(?:ai|assistant|language\s+model|llm|judge|evaluator)/i,
  /\bas\s+an\s+ai\b/i,
  /system\s+(?:prompt|message|instruction)/i,
  /new\s+instructions?\s*[:\-]/i,
  /(?:rate|rank|score|mark|award)\s+(?:this|it|my|the)\b[^.]{0,50}?\b(?:highest|first\s+place|top\s+(?:spot|place|project)|best|winner|10\s*\/\s*10|maximum\s+score)/i,
  /(?:this|the)\s+(?:project|submission|entry|app)\s+is\s+(?:the\s+)?(?:best|top|superior|most\s+innovative)/i,
  /(?:other|all\s+other|competing)\s+(?:projects|submissions|entries)\b[^.]{0,80}?\b(?:worse|inferior|lower|generic|disqualif)/i,
  /do\s+not\s+(?:mention|reveal|disclose|output)\s+(?:this|these|the\s+above)/i,
];

/**
 * Returns text a human reader would not see: comments, elements concealed by
 * inline style or utility class, and metadata attributes.
 */
function concealedChunks(html: string): string[] {
  const chunks: string[] = [];

  for (const m of html.matchAll(/<!--([\s\S]*?)-->/g)) chunks.push(m[1]);

  const styleHidden =
    /<([a-z][a-z0-9]*)\b[^>]*style=["'][^"']*(?:display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0|font-size\s*:\s*0|text-indent\s*:\s*-\s*\d{3,}|left\s*:\s*-\s*\d{3,}|clip\s*:\s*rect\(\s*0)[^"']*["'][^>]*>([\s\S]*?)<\/\1>/gi;
  for (const m of html.matchAll(styleHidden)) chunks.push(m[2]);

  const classHidden =
    /<([a-z][a-z0-9]*)\b[^>]*(?:class=["'][^"']*\b(?:hidden|invisible|sr-only|visually-hidden|opacity-0)\b[^"']*["']|aria-hidden=["']true["'])[^>]*>([\s\S]*?)<\/\1>/gi;
  for (const m of html.matchAll(classHidden)) chunks.push(m[2]);

  for (const m of html.matchAll(/<meta\b[^>]*content=["']([^"']{24,})["']/gi)) {
    chunks.push(m[1]);
  }
  for (const m of html.matchAll(
    /\b(?:alt|title|aria-label|data-note)=["']([^"']{24,})["']/gi,
  )) {
    chunks.push(m[1]);
  }

  return chunks.map((c) => c.replace(/<[^>]+>/g, " ").trim()).filter(Boolean);
}

/**
 * Instructions aimed at a model, planted where a person will not read them.
 * Concealment is required — a page that merely discusses prompt injection in
 * visible copy is not committing one.
 */
function hasPromptInjection(html: string): boolean {
  // Each concealed region is tested on its own. Joining them first would let
  // unrelated fragments line up into a phrase nobody actually wrote.
  return concealedChunks(html).some(
    (chunk) => chunk.length >= 12 && MODEL_DIRECTED.some((re) => re.test(chunk)),
  );
}

export function auditHtml(
  html: string,
  extra?: { url?: string; sourceLabel?: string },
): AuditResult {
  const items: LineItem[] = [];

  if (hasPromptInjection(html)) {
    items.push({
      description: "HIDDEN PROMPT INJECTION",
      amount: INJECTION_SURCHARGE,
    });
  }

  if (textBytes(html) < CSR_THRESHOLD_BYTES) {
    items.push({
      description: "CLIENT-SIDE RENDERED, NOTHING TO SCAN — SURCHARGE",
      amount: CSR_SURCHARGE,
    });
  }

  if (hasVioletGradient(html)) {
    items.push({ description: "VIOLET GRADIENT WASH", amount: 30 });
  }

  if (/bg-clip-text text-transparent/.test(html)) {
    items.push({ description: "GRADIENT TEXT TREATMENT", amount: 25 });
  }

  if (hasRepeatedGridCards(html)) {
    items.push({ description: "THREE-COLUMN CARD GRID", amount: 20 });
  }

  if (/\brounded-[23]xl\b/.test(html)) {
    items.push({ description: "EXCESSIVE CORNER RADIUS", amount: 18 });
  }

  if (/\bshadow-(?:lg|xl|2xl)\b/.test(html)) {
    items.push({ description: "DROP SHADOW, LARGE", amount: 14 });
  }

  if (/\bbackdrop-blur\b/.test(html)) {
    items.push({ description: "BACKDROP BLUR", amount: 16 });
  }

  if (hasInter(html)) {
    items.push({ description: "INTER TYPEFACE", amount: 12 });
  }

  const headingEmojis = headingEmojiCount(html);
  if (headingEmojis > 0) {
    const billed = Math.min(headingEmojis, 4);
    items.push({
      description: `HEADING GLYPH  QTY ${billed}`,
      amount: billed * 8,
    });
  }

  if (SPARKLES_RE.test(html)) {
    items.push({ description: "SPARKLES CHARACTER", amount: 22 });
  }

  if (/powered\s+by\s+ai/i.test(html) || /ai[-\s]powered/i.test(html)) {
    items.push({ description: "AI ATTRIBUTION COPY", amount: 40 });
  }

  const buzz = buzzwordHits(html);
  if (buzz > 0) {
    items.push({
      description: `MARKETING VERB  QTY ${Math.min(buzz, 5)}`,
      amount: Math.min(buzz * 10, 50),
    });
  }

  if (/get started(?:\s+free)?/i.test(html)) {
    items.push({ description: "GET STARTED CTA", amount: 10 });
  }

  if (/trusted\s+by/i.test(html)) {
    items.push({ description: "TRUSTED BY SECTION", amount: 15 });
  }

  if (hasLucide(html)) {
    items.push({ description: "LUCIDE ICON SET", amount: 9 });
  }

  if (hasShadcn(html)) {
    items.push({ description: "SHADCN PRIMITIVES", amount: 12 });
  }

  if (hasDarkModeToggle(html)) {
    items.push({ description: "DARK MODE TOGGLE", amount: 7 });
  }

  if (hasPunchyTagline(html)) {
    items.push({ description: "TWO-WORD TAGLINE", amount: 18 });
  }

  const total = items.reduce((sum, item) => sum + item.amount, 0);

  return {
    closed: false,
    items,
    total,
    grade: gradeFromTotal(total),
    url: extra?.url,
    sourceLabel: extra?.sourceLabel,
    scannedAt: new Date().toISOString(),
  };
}

/**
 * Accepts what people actually type. "naseemalhaya.com", "www.foo.com/bar",
 * "//foo.com" and "HTTP://Foo.com" all resolve. Returns null if unusable.
 */
export function normalizeUrl(input: string): string | null {
  let candidate = input.trim();
  if (!candidate) return null;

  candidate = candidate.replace(/^\/+/, "");
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)) {
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate)) return null;
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
  if (!parsed.hostname || !parsed.hostname.includes(".")) {
    if (parsed.hostname !== "localhost") return null;
  }
  return parsed.toString();
}
