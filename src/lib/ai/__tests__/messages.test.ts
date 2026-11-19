import type { UIMessage } from "ai";
import { getBuiltinModel } from "@earendil-works/pi-ai/providers/all";
import { describe, expect, it } from "vitest";
import { messageText, toAgentMessages } from "../messages";

const model = getBuiltinModel("deepseek", "deepseek-flash");

describe("messageText", () => {
  it("joins the text parts of a message", () => {
    const message: UIMessage = {
      id: "u1",
      role: "user",
      parts: [{ type: "text", text: "Hello" }, { type: "text", text: "there" }],
    };
    expect(messageText(message)).toBe("Hello\nthere");
  });
});

describe("toAgentMessages", () => {
  it("replays each assistant step as one response followed by its tool results", () => {
    const messages: UIMessage[] = [
      { id: "u1", role: "user", parts: [{ type: "text", text: "What time is it in Shanghai?" }] },
      {
        id: "a1",
        role: "assistant",
        parts: [
          { type: "step-start" },
          { type: "reasoning", text: "The user wants the time.", state: "done" },
          { type: "text", text: "Let me check." },
          {
            type: "dynamic-tool",
            toolName: "get_current_time",
            toolCallId: "call_1",
            state: "output-available",
            input: { timeZone: "Asia/Shanghai" },
            output: { timeZone: "Asia/Shanghai", time: "Friday, November 20, 2026 at 1:00:00 AM GMT+8" },
          },
          { type: "step-start" },
          { type: "text", text: "It is 1:00 AM." },
        ],
      },
    ];

    const transcript = toAgentMessages(messages, model);

    expect(transcript.map(message => message.role)).toEqual(["user", "assistant", "toolResult", "assistant"]);
    expect(transcript[0]).toMatchObject({ role: "user", content: "What time is it in Shanghai?" });
    expect(transcript[1]).toMatchObject({
      role: "assistant",
      provider: "deepseek",
      model: "deepseek-flash",
      stopReason: "toolUse",
      content: [
        { type: "text", text: "Let me check." },
        { type: "toolCall", id: "call_1", name: "get_current_time", arguments: { timeZone: "Asia/Shanghai" } },
      ],
    });
    expect(transcript[2]).toMatchObject({
      role: "toolResult",
      toolCallId: "call_1",
      toolName: "get_current_time",
      isError: false,
      content: [{ type: "text", text: JSON.stringify({ timeZone: "Asia/Shanghai", time: "Friday, November 20, 2026 at 1:00:00 AM GMT+8" }) }],
    });
    expect(transcript[3]).toMatchObject({ role: "assistant", stopReason: "stop", content: [{ type: "text", text: "It is 1:00 AM." }] });
  });

  it("replays a failed tool call as an error result and drops unfinished ones", () => {
    const messages: UIMessage[] = [
      {
        id: "a1",
        role: "assistant",
        parts: [
          { type: "step-start" },
          {
            type: "dynamic-tool",
            toolName: "get_current_time",
            toolCallId: "call_1",
            state: "output-error",
            input: { timeZone: "Mars/Olympus" },
            errorText: "Invalid time zone specified: Mars/Olympus",
          },
          {
            type: "dynamic-tool",
            toolName: "get_current_time",
            toolCallId: "call_2",
            state: "input-streaming",
            input: undefined,
          },
        ],
      },
    ];

    const transcript = toAgentMessages(messages, model);

    expect(transcript).toHaveLength(2);
    expect(transcript[0]).toMatchObject({ role: "assistant", content: [{ type: "toolCall", id: "call_1" }] });
    expect(transcript[1]).toMatchObject({
      role: "toolResult",
      toolCallId: "call_1",
      isError: true,
      content: [{ type: "text", text: "Invalid time zone specified: Mars/Olympus" }],
    });
  });

  it("rejects tool arguments that are not an object", () => {
    const messages: UIMessage[] = [
      {
        id: "a1",
        role: "assistant",
        parts: [{
          type: "dynamic-tool",
          toolName: "get_current_time",
          toolCallId: "call_1",
          state: "output-available",
          input: "Asia/Shanghai",
          output: "",
        }],
      },
    ];

    expect(() => toAgentMessages(messages, model)).toThrow(TypeError);
  });
});
