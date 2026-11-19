import type { AgentMessage } from "@earendil-works/pi-agent-core";
import type { Api, AssistantMessage, JsonObject, Model, ToolResultMessage, Usage } from "@earendil-works/pi-ai";
import type { UIMessage } from "ai";

// Replayed responses were already paid for, so they carry no usage.
const NO_USAGE: Usage = {
  input: 0,
  output: 0,
  cacheRead: 0,
  cacheWrite: 0,
  totalTokens: 0,
  cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
};

/** The text of a UI message, its text parts joined by newlines. */
export function messageText(message: UIMessage): string {
  return message.parts.flatMap(part => (part.type === "text" ? [part.text] : [])).join("\n");
}

/**
 * Converts the conversation the browser sends into the agent's transcript. Each step of an
 * assistant UI message was one model response, followed by the results of the tools it called.
 */
export function toAgentMessages(messages: UIMessage[], model: Model<Api>): AgentMessage[] {
  return messages.flatMap((message): AgentMessage[] => {
    if (message.role === "user") {
      return [{ role: "user", content: messageText(message), timestamp: Date.now() }];
    }
    if (message.role === "assistant") {
      return assistantSteps(message, model);
    }
    return [];
  });
}

function assistantSteps(message: UIMessage, model: Model<Api>): AgentMessage[] {
  const transcript: AgentMessage[] = [];
  let content: AssistantMessage["content"] = [];
  let results: ToolResultMessage[] = [];

  const endStep = () => {
    if (content.length === 0) {
      return;
    }
    transcript.push({
      role: "assistant",
      content,
      api: model.api,
      provider: model.provider,
      model: model.id,
      usage: NO_USAGE,
      stopReason: results.length > 0 ? "toolUse" : "stop",
      timestamp: Date.now(),
    }, ...results);
    content = [];
    results = [];
  };

  for (const part of message.parts) {
    if (part.type === "step-start") {
      endStep();
    } else if (part.type === "text" && part.text) {
      content.push({ type: "text", text: part.text });
    } else if (part.type === "dynamic-tool" && (part.state === "output-available" || part.state === "output-error")) {
      content.push({ type: "toolCall", id: part.toolCallId, name: part.toolName, arguments: toolArguments(part.input) });
      results.push({
        role: "toolResult",
        toolCallId: part.toolCallId,
        toolName: part.toolName,
        content: [{ type: "text", text: part.state === "output-error" ? part.errorText : JSON.stringify(part.output) }],
        isError: part.state === "output-error",
        timestamp: Date.now(),
      });
    }
  }
  endStep();
  return transcript;
}

function toolArguments(input: unknown): JsonObject {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new TypeError("A tool call in the conversation has arguments that are not an object.");
  }
  return input as JsonObject;
}
