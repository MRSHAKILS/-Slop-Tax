"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Receipt } from "@/components/Receipt";
import { auditHtml, closedAudit } from "@/lib/detect";
import { SPECIMENS } from "@/lib/fixtures";
import type { AuditResult } from "@/lib/types";

export function AuditDesk() {
  const [url, setUrl] = useState("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<AuditResult | null>(null);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("specimen");
    if (!id) return;
    const specimen = SPECIMENS.find((s) => s.id === id);
    if (!specimen) return;
    setResult(auditHtml(specimen.html, { sourceLabel: specimen.label }));
  }, []);

  async function assessUrl(event: FormEvent) {
    event.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setResult(closedAudit());
      return;
    }

    setPending(true);
    try {
      const response = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      if (!response.ok) {
        setResult(closedAudit(trimmed));
        return;
      }
      const data = (await response.json()) as AuditResult;
      setResult(data);
    } catch {
      setResult(closedAudit());
    } finally {
      setPending(false);
    }
  }

  function assessSpecimen(id: string) {
    const specimen = SPECIMENS.find((s) => s.id === id);
    if (!specimen) return;
    setPending(false);
    setResult(
      auditHtml(specimen.html, { sourceLabel: specimen.label }),
    );
  }

  return (
    <div className="desk">
      <header className="chrome wordmark-block">
        <h1 className="wordmark">SLOP TAX</h1>
        <p className="dept">DEPT OF DERIVATIVE DESIGN</p>
      </header>

      <form className="chrome assess-form" onSubmit={assessUrl}>
        <label htmlFor="url">URL</label>
        <div className="field-row">
          <input
            id="url"
            name="url"
            type="text"
            inputMode="url"
            autoComplete="url"
            spellCheck={false}
            placeholder="naseemalhaya.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button type="submit" disabled={pending}>
            {pending ? "PROCESSING" : "ASSESS"}
          </button>
        </div>
      </form>

      <section className="chrome specimens">
        <p className="specimens-label">SPECIMENS ON FILE</p>
        <div className="specimen-list">
          {SPECIMENS.map((specimen) => (
            <button
              key={specimen.id}
              type="button"
              onClick={() => assessSpecimen(specimen.id)}
            >
              {specimen.label}
            </button>
          ))}
        </div>
      </section>

      {result ? (
        <>
          <Receipt result={result} />
          <div className="chrome print-row">
            <button type="button" onClick={() => window.print()}>
              PRINT RECEIPT
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
