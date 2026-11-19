import type { AgentEvent } from "@earendil-works/pi-agent-core";
import type { Api, AssistantMessageEvent, Model } from "@earendil-works/pi-ai";
import type { UIMessage, UIMessageStreamWriter } from "ai";
import { Agent } from "@earendil-works/pi-agent-core";
import { logger } from "@kirklin/logger";
import { createUIMessageStream } from "ai";
import { env } from "~/config/server";
import { messageText, toAgentMessages } from "~/lib/ai/messages";
import { models } from "~/lib/ai/models";
import { chatTools } from "~/lib/ai/tools";

const SYSTEM_PROMPT = "You are a helpful assistant. Reply in the language of the user's latest message.";

/**
 * Runs a Pi agent on the conversation and streams the run as an AI SDK UI message stream, the
 * format useChat and the AI Elements components read. The last message must be the user's prompt.
 */
export function streamChat({ model, messages, signal }: {
  model: Model<Api>;
  messages: UIMessage[];
  signal: AbortSignal;
}) {
  const history = toAgentMessages(messages.slice(0, -1), model);
  const prompt = messageText(messages.at(-1)!);

  return createUIMessageStream({
    execute: async ({ writer }) => {
      const agent = new Agent({
        initialState: {
          systemPrompt: SYSTEM_PROMPT,
          model,
          thinkingLevel: env.AI_THINKING_LEVEL,
          tools: chatTools,
          messages: history,
        },
        streamFn: models().streamSimple.bind(models()),
        identity: { attribution: null },
      });
      agent.subscribe(agentEventWriter(writer));

      // Stopping in the browser closes the request, which cancels the model call and any running tool.
      const abort = () => agent.abort();
      signal.addEventListener("abort", abort, { once: true });
      writer.write({ type: "start" });
      try {
        await agent.prompt(prompt);
      } finally {
        signal.removeEventListener("abort", abort);
      }
      if (signal.aborted) {
        return;
      }
      if (agent.state.errorMessage !== undefined) {
        // Provider errors can quote request details, so the browser only learns that the request failed.
        logger.error(`[ai] ${model.provider}/${model.id} failed: ${agent.state.errorMessage}`);
        writer.write({ type: "error", errorText: "The model request failed." });
      }
      writer.write({ type: "finish" });
    },
    onError: (error) => {
      logger.error("[ai] chat stream failed", error);
      return "The chat request failed.";
    },
  });
}

/** Translates agent events into UI message chunks. Each agent turn is one step of the assistant message. */
function agentEventWriter(writer: UIMessageStreamWriter) {
  let step = 0;
  // Tool call ids by content block. OpenAI-compatible servers may send a call's id after its first chunk.
  const toolCallIds = new Map<string, string>();

  const startToolCall = (key: string, toolCallId: string, toolName: string) => {
    toolCallIds.set(key, toolCallId);
    writer.write({ type: "tool-input-start", toolCallId, toolName, dynamic: true });
  };

  const writeAssistantEvent = (event: AssistantMessageEvent) => {
    if (event.type === "start" || event.type === "done" || event.type === "error") {
      return;
    }
    const key = `${step}-${event.contentIndex}`;
    switch (event.type) {
      case "text_start":
        writer.write({ type: "text-start", id: `text-${key}` });
        break;
      case "text_delta":
        writer.write({ type: "text-delta", id: `text-${key}`, delta: event.delta });
        break;
      case "text_end":
        writer.write({ type: "text-end", id: `text-${key}` });
        break;
      case "thinking_start":
        writer.write({ type: "reasoning-start", id: `reasoning-${key}` });
        break;
      case "thinking_delta":
        writer.write({ type: "reasoning-delta", id: `reasoning-${key}`, delta: event.delta });
        break;
      case "thinking_end":
        writer.write({ type: "reasoning-end", id: `reasoning-${key}` });
        break;
      case "toolcall_start":
      case "toolcall_delta": {
        const block = event.partial.content[event.contentIndex];
        if (block?.type === "toolCall" && block.id && !toolCallIds.has(key)) {
          startToolCall(key, block.id, block.name);
        }
        const toolCallId = toolCallIds.get(key);
        if (event.type === "toolcall_delta" && toolCallId !== undefined) {
          writer.write({ type: "tool-input-delta", toolCallId, inputTextDelta: event.delta });
        }
        break;
      }
      case "toolcall_end":
        if (!toolCallIds.has(key)) {
          startToolCall(key, event.toolCall.id, event.toolCall.name);
        }
        writer.write({
          type: "tool-input-available",
          toolCallId: event.toolCall.id,
          toolName: event.toolCall.name,
          input: event.toolCall.arguments,
          dynamic: true,
        });
        break;
    }
  };

  return (event: AgentEvent) => {
    switch (event.type) {
      case "turn_start":
        step += 1;
        writer.write({ type: "start-step" });
        break;
      case "turn_end":
        writer.write({ type: "finish-step" });
        break;
      case "message_update":
        writeAssistantEvent(event.assistantMessageEvent);
        break;
      case "tool_execution_end": {
        const text = resultText(event.result.content);
        writer.write(event.isError
          ? { type: "tool-output-error", toolCallId: event.toolCallId, errorText: text, dynamic: true }
          : { type: "tool-output-available", toolCallId: event.toolCallId, output: event.result.details ?? text, dynamic: true });
        break;
      }
    }
  };
}

function resultText(content: { type: string; text?: string }[]): string {
  return content.flatMap(block => (block.type === "text" && block.text !== undefined ? [block.text] : [])).join("\n");
}
