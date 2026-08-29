import { NextResponse } from "next/server";
import { auditorNote } from "@/lib/auditor";
import { auditHtml, closedAudit } from "@/lib/detect";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

const FETCH_TIMEOUT_MS = 5000;
const MAX_HTML_CHARS = 1_500_000;

function closed() {
  return NextResponse.json(closedAudit());
}

async function fetchHtml(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });
    if (!response.ok) return null;
    const text = await response.text();
    if (!text) return null;
    return text.length > MAX_HTML_CHARS ? text.slice(0, MAX_HTML_CHARS) : text;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { url?: unknown };
    const url = typeof body.url === "string" ? body.url.trim() : "";
    if (!url) return closed();

    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return closed();
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return closed();
    }

    const html = await fetchHtml(parsed.toString());
    if (html === null) return closed();

    const result = auditHtml(html, {
      url: parsed.toString(),
      sourceLabel: parsed.hostname,
    });

    try {
      const note = await auditorNote(result);
      return NextResponse.json({ ...result, note: note ?? null });
    } catch {
      return NextResponse.json({ ...result, note: null });
    }
  } catch {
    return closed();
  }
}
