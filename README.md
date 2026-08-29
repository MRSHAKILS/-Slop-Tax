<div align="center">

# SLOP TAX

**Paste a URL. Get billed for every AI cliché on the page.**

[**Live app**](https://slop-tax.vercel.app) · [Rate card](#the-rate-card) · [How it works](#how-it-works)

[![Next.js](https://img.shields.io/badge/Next.js-16-000?style=flat-square&logo=nextdotjs)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://typescriptlang.org)
[![Deployed on Vercel](https://img.shields.io/badge/Vercel-live-000?style=flat-square&logo=vercel)](https://slop-tax.vercel.app)
[![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](#license)

</div>

<br>

![The assessment desk](docs/01-desk.png)

---

## What this is

Every AI coding assistant converges on the same interface. Violet gradient hero,
three-card feature grid, `rounded-2xl`, a sparkles emoji, and the words *Powered by AI*
somewhere near the fold.

Slop Tax treats that convergence as a municipal offense. It fetches a page, scans it
against a fixed schedule of billable design clichés, and issues an itemized receipt.

Built in 30 minutes at the **Stripe Dhaka AI Event 2026**, Moar Dhanmondi 27.

---

## Screenshots

<table>
<tr>
<td width="50%" valign="top">

**A typical hackathon submission**

Seventeen offenses. Three hundred and forty-two dollars. The grade stamp is not
negotiable.

</td>
<td width="50%" valign="top">

**A live assessment**

Real pages get an auditor's note, written by a model in the same deadpan register as
the rest of the document.

</td>
</tr>
<tr>
<td width="50%"><img src="docs/02-certified-slop.png" alt="A receipt graded CERTIFIED SLOP totalling $342"></td>
<td width="50%"><img src="docs/03-auditors-note.png" alt="A receipt graded ARTISANAL with an auditor's note"></td>
</tr>
</table>

---

## How it works

1. **Fetch.** The scheme is optional — `naseemalhaya.com`, `www.foo.com/bar` and
   `https://foo.com` all resolve. The server then retrieves the raw HTML with an
   8 second timeout and a real browser user agent.
2. **Assess.** A deterministic scanner matches the markup against a fixed schedule of
   offenses. No model participates in detection, so the same page always produces the
   same receipt.
3. **Bill.** Each hit becomes a line item. The total sets the grade.
4. **Annotate.** A model writes a short auditor's note. If the call fails, times out, or
   no API key is configured, the receipt prints without it.

### Grades

| Total | Grade |
|---|---|
| `$0 – $49` | ARTISANAL |
| `$50 – $149` | MILDLY DERIVATIVE |
| `$150 – $299` | FLUENT IN SLOP |
| `$300+` | CERTIFIED SLOP |

### Failure modes are billable

Nothing in this app renders an error state. A page that cannot be reached returns a
receipt reading `STORE CLOSED — ITEM UNAVAILABLE`. A page that ships under 2 KB of
markup and renders entirely on the client has nothing to assess, and is charged a
`$50.00` surcharge for wasting the auditor's time.

---

## Instructions written for machines

Some pages carry text a person never sees: a comment, an `sr-only` block, a
`display:none` span, a stuffed `meta` tag — addressed not to the reader but to
whatever model reads the page next.

Slop Tax treats that as the most expensive thing on the card.

<div align="center">
  <img src="docs/04-injection.png" width="480" alt="A receipt billing $500.00 for hidden prompt injection">
</div>

Detection requires **concealment plus intent**. Each hidden region is tested on its own
against a set of model-directed patterns — instruction overrides, role assignments,
ranking demands, suppression requests. Regions are never concatenated before matching,
because unrelated fragments will otherwise line up into a phrase nobody wrote.

A page that merely *discusses* prompt injection in visible copy is not committing one.
Verified against OWASP's LLM Top 10, which scans clean.

---

## The rate card

| Offense | Charge |
|---|---|
| **Hidden prompt injection** | **`$500.00`** |
| Client-side rendered, nothing to scan | `$50.00` |
| Marketing verb (max 5) | `$10.00` ea. |
| AI attribution copy | `$40.00` |
| Violet gradient wash | `$30.00` |
| Gradient text treatment | `$25.00` |
| Sparkles character | `$22.00` |
| Three-column card grid | `$20.00` |
| Excessive corner radius | `$18.00` |
| Two-word tagline | `$18.00` |
| Backdrop blur | `$16.00` |
| Trusted-by section | `$15.00` |
| Drop shadow, large | `$14.00` |
| Inter typeface | `$12.00` |
| shadcn primitives | `$12.00` |
| Get Started CTA | `$10.00` |
| Heading glyph (max 4) | `$8.00` ea. |
| Lucide icon set | `$9.00` |
| Dark mode toggle | `$7.00` |

Full schedule in [`lib/detect.ts`](lib/detect.ts).

---

## Design

Thermal receipt on a petrol ground.

| Token | Value | Role |
|---|---|---|
| `--ground` | `#16211F` | Page |
| `--paper` | `#F4EFE5` | Receipt stock |
| `--ink` | `#14120D` | Body |
| `--ink-faded` | `#6E6759` | Secondary |
| `--stamp` | `#C03A22` | Total and grade only |

Courier Prime throughout, one weight system, no second typeface. Torn edges, paper
grain, dot leaders, and the barcode are pure CSS.

**The app commits none of the offenses it charges for.** That constraint drove every
design decision in it.

---

## Stack

| | |
|---|---|
| Framework | Next.js 16, App Router |
| Language | TypeScript |
| Styling | Tailwind, custom CSS tokens |
| Model | OpenRouter → `google/gemini-2.5-flash` |
| Hosting | Vercel |

---

## Running locally

```bash
git clone https://github.com/MRSHAKILS/-Slop-Tax.git
cd -Slop-Tax
npm install
cp .env.example .env.local
npm run dev
```

`OPENROUTER_API_KEY` is optional. Without it, the auditor's note is omitted and every
other part of the app behaves normally.

| Variable | Required | Default |
|---|---|---|
| `OPENROUTER_API_KEY` | No | — |
| `OPENROUTER_MODEL` | No | `google/gemini-2.5-flash` |

### Structure

```
app/
  api/audit/route.ts     fetch, validate, assess, annotate
  layout.tsx             fonts and metadata
components/
  AuditDesk.tsx          input, specimens, state
  Receipt.tsx            the document itself
lib/
  detect.ts              the offense schedule and scanner
  auditor.ts             OpenRouter call, fails soft
  fixtures.ts            offline specimens
```

Specimens run entirely client-side, so the demo works with no network and no API key.
Append `?specimen=hackathon` to load one directly.

---

## License

MIT
