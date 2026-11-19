import { z } from "zod";

const envSchema = z.object({
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),

  // Stripe price IDs for subscription plans (see src/lib/stripe/plans.server.ts)
  STRIPE_PRICE_SUPPORTER: z.string().optional(),
  STRIPE_PRICE_SUPPORTER_ANNUAL: z.string().optional(),
  STRIPE_PRICE_PROFESSIONAL: z.string().optional(),
  STRIPE_PRICE_PROFESSIONAL_ANNUAL: z.string().optional(),
  STRIPE_PRICE_PARTNER: z.string().optional(),
  STRIPE_PRICE_PARTNER_ANNUAL: z.string().optional(),

  // Stripe price IDs for one-time purchases (see src/lib/stripe/products.ts)
  STRIPE_PRICE_LIFETIME: z.string().optional(),

  BETTER_AUTH_SECRET: z.string().optional(),

  GITHUB_CLIENT_ID: z.string().optional(),
  GITHUB_CLIENT_SECRET: z.string().optional(),

  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),

  // AI chat (src/lib/ai): "<provider>/<model>" from the pi-ai catalog, e.g. "deepseek/deepseek-flash".
  // With AI_BASE_URL it names a model on that OpenAI-compatible server instead, e.g. "ollama/qwen3:1.7b".
  AI_MODEL: z.string().optional(),
  AI_THINKING_LEVEL: z.enum(["off", "minimal", "low", "medium", "high"]).default("off"),
  AI_BASE_URL: z.string().optional(),
  AI_API_KEY: z.string().optional(),
});

export const env = envSchema.parse(process.env);
