import { createUIMessageStreamResponse, safeValidateUIMessages } from "ai";
import { headers } from "next/headers";
import { z } from "zod";
import { streamChat } from "~/lib/ai/chat";
import { chatModel } from "~/lib/ai/models";
import { auth } from "~/lib/auth/server";

const bodySchema = z.object({
  messages: z.array(z.unknown()).min(1),
});

// Streams one assistant reply for the dashboard chat; useChat posts the whole conversation.
// Errors are plain text because useChat shows the response body as the error message.
export async function POST(req: Request) {
  if (!auth) {
    return new Response("Auth is not configured.", { status: 503 });
  }
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return new Response("Sign in to use the chat.", { status: 401 });
  }

  const model = await chatModel();
  if (!model) {
    return new Response("AI chat is not configured. Set AI_MODEL in .env.", { status: 503 });
  }

  const body = bodySchema.safeParse(await req.json());
  if (!body.success) {
    return new Response("Invalid request body.", { status: 400 });
  }
  const messages = await safeValidateUIMessages({ messages: body.data.messages });
  if (!messages.success || messages.data.at(-1)?.role !== "user") {
    return new Response("The conversation must end with a user message.", { status: 400 });
  }

  return createUIMessageStreamResponse({
    stream: streamChat({ model, messages: messages.data, signal: req.signal }),
  });
}
