import type { AuditResult } from "./types";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const NOTE_TIMEOUT_MS = 3500;

function defaultModel(): string {
  return process.env.OPENROUTER_MODEL ?? "google/gemini-2.5-flash";
}

export async function auditorNote(result: AuditResult): Promise<string | null> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return null;
  if (result.closed) return null;

  const lines = result.items
    .map((item) => `${item.description}  $${item.amount.toFixed(2)}`)
    .join("\n");

  const prompt = `You are a clerk at a municipal assessment window. Write one or two sentences of official commentary for this itemized bill.

Charges:
${lines || "(none)"}

Total: $${result.total.toFixed(2)}
Grade: ${result.grade ?? "n/a"}

Rules:
- Deadpan bureaucratic register only.
- No exclamation marks.
- No emoji.
- Do not acknowledge humor, satire, or that this is a joke.
- Do not mention language models, prompts, or being an assistant.
- Do not use the words seamless, effortless, supercharge, unleash, revolutionize, elevate.
- Maximum 40 words.`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NOTE_TIMEOUT_MS);

  try {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://sloptax.local",
        "X-Title": "Slop Tax",
      },
      body: JSON.stringify({
        model: defaultModel(),
        max_tokens: 120,
        temperature: 0.4,
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
      }),
    });

    if (!response.ok) return null;
    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) return null;
    return text.replace(/!/g, ".").slice(0, 400);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
