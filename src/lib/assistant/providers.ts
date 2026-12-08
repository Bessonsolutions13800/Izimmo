import "server-only";
/**
 * Abstraction des fournisseurs d'IA générative (étapes 8-9 du routeur).
 * Désactivée par défaut : aucun appel n'a lieu sans clé API ET feature flag actif.
 * Le modèle ne reçoit que les faits validés du bien et ne peut rien inventer d'autre.
 */
export type LlmTier = "light" | "advanced";
export type LlmResult = { text: string; provider: string; model: string; tokensIn: number; tokensOut: number; costMicroEur: number };

export interface ChatProvider {
  name: string;
  complete(input: { system: string; user: string; tier: LlmTier }): Promise<LlmResult | null>;
}

const MODELS: Record<LlmTier, string> = {
  light: process.env.AI_MODEL_LIGHT ?? "claude-haiku-5-5",
  advanced: process.env.AI_MODEL_ADVANCED ?? "claude-sonnet-5-5",
};

class AnthropicProvider implements ChatProvider {
  name = "anthropic";
  constructor(private apiKey: string) {}
  async complete({ system, user, tier }: { system: string; user: string; tier: LlmTier }) {
    const model = MODELS[tier];
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": this.apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model, max_tokens: 300, system, messages: [{ role: "user", content: user }] }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { content: { type: string; text?: string }[]; usage: { input_tokens: number; output_tokens: number } };
    const text = json.content.map((c) => c.text ?? "").join("").trim();
    return { text, provider: this.name, model, tokensIn: json.usage.input_tokens, tokensOut: json.usage.output_tokens, costMicroEur: 0 };
  }
}

export function getChatProvider(): ChatProvider | null {
  const key = process.env.ANTHROPIC_API_KEY;
  return key ? new AnthropicProvider(key) : null;
}
