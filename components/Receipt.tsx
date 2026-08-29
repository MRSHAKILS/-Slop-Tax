import type { AuditResult } from "@/lib/types";

function money(n: number): string {
  return `$${n.toFixed(2)}`;
}

function formatStamp(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return { date: `${mm}/${dd}/${yyyy}`, time: `${hh}:${min}:${ss}` };
}

function barcodeWidths(seed: string): number[] {
  let n = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    n ^= seed.charCodeAt(i);
    n = Math.imul(n, 16777619);
  }
  const widths: number[] = [];
  for (let i = 0; i < 52; i++) {
    n = Math.imul(n, 1664525) + 1013904223;
    n = n >>> 0;
    const r = n % 7;
    widths.push(r === 0 ? 3 : r === 1 || r === 2 ? 2 : 1);
  }
  return widths;
}

function PaperGrain() {
  return (
    <svg className="receipt-grain" aria-hidden="true">
      <filter id="paper-grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.9"
          numOctaves="4"
          stitchTiles="stitch"
          result="n"
        />
        <feColorMatrix type="saturate" values="0" in="n" />
      </filter>
      <rect width="100%" height="100%" filter="url(#paper-grain)" />
    </svg>
  );
}

function Barcode({ seed }: { seed: string }) {
  const widths = barcodeWidths(seed);
  return (
    <div className="barcode" aria-hidden="true">
      {widths.map((w, i) => (
        <div
          key={i}
          className="barcode-bar"
          style={{
            width: `${w}px`,
            opacity: i % 5 === 4 ? 0 : 1,
          }}
        />
      ))}
    </div>
  );
}

export function Receipt({ result }: { result: AuditResult }) {
  const { date, time } = formatStamp(result.scannedAt);
  const ref =
    result.sourceLabel?.toUpperCase() ??
    (result.url ? result.url.replace(/^https?:\/\//, "").toUpperCase() : "WALK-IN");
  const seed = `${result.total}-${result.scannedAt}-${ref}`;

  return (
    <div className="receipt-stage">
      <div className="receipt">
        <div className="tear tear-top" aria-hidden="true" />
        <div className="receipt-body">
          <PaperGrain />

          <header className="receipt-head">
            <p className="store-name">SLOP TAX</p>
            <p>DEPT OF DERIVATIVE DESIGN</p>
            <p>400 CIVIC CENTER PLAZA</p>
            <p>FLOOR 4, WEST ANNEX</p>
            <div className="receipt-meta">
              <p>REGISTER #04</p>
              <p>CASHIER: CLAUDE</p>
              <p>
                {date}&nbsp;&nbsp;{time}
              </p>
              <p>REF: {ref}</p>
            </div>
          </header>

          <div className="receipt-rule" />

          {result.closed ? (
            <p className="closed-line">STORE CLOSED — ITEM UNAVAILABLE</p>
          ) : (
            <ul className="items">
              {result.items.length === 0 ? (
                <li className="item">
                  <span className="item-name">NO CHARGEABLE MARKERS</span>
                  <span className="item-leader" />
                  <span className="item-price">{money(0)}</span>
                </li>
              ) : (
                result.items.map((item) => (
                  <li key={item.description} className="item">
                    <span className="item-name">{item.description}</span>
                    <span className="item-leader" />
                    <span className="item-price">{money(item.amount)}</span>
                  </li>
                ))
              )}
            </ul>
          )}

          <div className="receipt-rule" />

          <div className="totals">
            <div className="item">
              <span className="item-name">SUBTOTAL</span>
              <span className="item-leader" />
              <span className="item-price">{money(result.total)}</span>
            </div>
            <div className="item total-line">
              <span className="item-name">TOTAL</span>
              <span className="item-leader" />
              <span className="item-price total-amount">{money(result.total)}</span>
            </div>
          </div>

          {result.note ? (
            <div className="auditor-note">
              <p className="note-label">AUDITOR&apos;S NOTE</p>
              <p>{result.note}</p>
            </div>
          ) : null}

          <p className="thanks">THANK YOU FOR YOUR BUSINESS</p>
          <p className="copies">CUSTOMER COPY</p>

          <Barcode seed={seed} />
          <p className="barcode-num">
            {String(Math.abs(result.total * 97 + 4004)).padStart(12, "0")}
          </p>

          {result.grade ? (
            <div className="grade-stamp" aria-hidden="true">
              <span>{result.grade}</span>
            </div>
          ) : (
            <div className="grade-stamp void-stamp" aria-hidden="true">
              <span>VOID</span>
            </div>
          )}
        </div>
        <div className="tear tear-bottom" aria-hidden="true" />
      </div>
    </div>
  );
}
