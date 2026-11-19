import type { Api, Model, Models, Provider } from "@earendil-works/pi-ai";
import { createProvider } from "@earendil-works/pi-ai";
import { openAICompletionsApi } from "@earendil-works/pi-ai/api/openai-completions.lazy";
import { builtinModels } from "@earendil-works/pi-ai/providers/all";
import { env } from "~/config/server";

// One collection per process and configuration.
let cached: { key: string; models: Models } | undefined;

/**
 * Every provider pi-ai ships, each reading its key from its usual variable such as DEEPSEEK_API_KEY,
 * plus the OpenAI-compatible server at AI_BASE_URL when one is set.
 */
export function models(): Models {
  const key = `${env.AI_MODEL}|${env.AI_BASE_URL}|${env.AI_API_KEY}`;
  if (cached?.key !== key) {
    const collection = builtinModels({ identity: { attribution: null } });
    if (env.AI_MODEL && env.AI_BASE_URL) {
      collection.setProvider(openAICompatibleProvider(env.AI_MODEL, env.AI_BASE_URL, env.AI_API_KEY));
    }
    cached = { key, models: collection };
  }
  return cached.models;
}

/**
 * The chat model named by AI_MODEL ("<provider>/<model>"), or null when AI_MODEL is not set.
 * A model the catalog does not have, or a provider without a key, is a configuration error and throws.
 */
export async function chatModel(): Promise<Model<Api> | null> {
  if (!env.AI_MODEL) {
    return null;
  }
  const [provider, ...rest] = env.AI_MODEL.split("/");
  const model = models().getModel(provider, rest.join("/"));
  if (!model) {
    throw new Error(`AI_MODEL is "${env.AI_MODEL}", which the pi-ai catalog does not have. Set AI_BASE_URL for a model on your own server.`);
  }
  if (await models().getAuth(model) === undefined) {
    throw new Error(`AI_MODEL is "${env.AI_MODEL}", but provider "${provider}" has no API key. Set its key variable, for example DEEPSEEK_API_KEY.`);
  }
  return model;
}

/**
 * A server that speaks the OpenAI chat completions API, such as Ollama, LM Studio or vLLM,
 * serving the single model AI_MODEL names. The OpenAI client always sends a key and local
 * servers ignore it, so a placeholder stands in when AI_API_KEY is not set.
 */
function openAICompatibleProvider(name: string, baseUrl: string, apiKey: string | undefined): Provider {
  const [id, ...rest] = name.split("/");
  const modelId = rest.join("/");
  return createProvider({
    id,
    name: id,
    baseUrl,
    auth: { apiKey: { name: `${id} API key`, resolve: async () => ({ auth: { apiKey: apiKey || "local" } }) } },
    models: [{
      id: modelId,
      name: modelId,
      api: "openai-completions",
      provider: id,
      baseUrl,
      reasoning: false,
      input: ["text"],
      cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
      contextWindow: 32768,
      maxTokens: 8192,
      // The defaults target OpenAI; these servers take system prompts, max_tokens and no `store` field.
      compat: {
        supportsStore: false,
        supportsDeveloperRole: false,
        supportsReasoningEffort: false,
        maxTokensField: "max_tokens",
      },
    }],
    api: openAICompletionsApi(),
  });
}
