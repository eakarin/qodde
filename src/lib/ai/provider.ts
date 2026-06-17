/**
 * Pluggable AI provider.
 *
 * Default: deterministic template generation (works with zero config).
 * If OPENAI_API_KEY or ANTHROPIC_API_KEY is set, completeJSON() routes to a
 * real LLM. This keeps the app fully runnable out of the box while remaining
 * production-upgradeable per the PRD (OpenAI / Anthropic).
 */

export function aiMode(): "anthropic" | "openai" | "template" {
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.OPENAI_API_KEY) return "openai";
  return "template";
}

export const isLiveAI = () => aiMode() !== "template";

/**
 * Ask the configured LLM to return JSON matching the described shape.
 * Returns null when running in template mode so callers fall back to templates.
 */
export async function completeJSON<T>(
  system: string,
  user: string
): Promise<T | null> {
  const mode = aiMode();
  try {
    if (mode === "anthropic") {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": process.env.ANTHROPIC_API_KEY!,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-opus-4-8",
          max_tokens: 2000,
          system: system + "\nRespond ONLY with valid JSON, no markdown.",
          messages: [{ role: "user", content: user }],
        }),
      });
      const data = await res.json();
      const text = data?.content?.[0]?.text ?? "";
      return JSON.parse(stripFences(text)) as T;
    }
    if (mode === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
      });
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content ?? "";
      return JSON.parse(stripFences(text)) as T;
    }
  } catch (e) {
    console.error("AI provider error, falling back to template:", e);
    return null;
  }
  return null;
}

function stripFences(s: string) {
  return s.replace(/```json\s*/g, "").replace(/```/g, "").trim();
}
