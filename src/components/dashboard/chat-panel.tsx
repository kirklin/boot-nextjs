"use client";

import type { UIMessage } from "ai";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { MessageSquareIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "~/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "~/components/ai-elements/message";
import {
  PromptInput,
  PromptInputBody,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "~/components/ai-elements/prompt-input";
import { Reasoning, ReasoningContent, ReasoningTrigger } from "~/components/ai-elements/reasoning";
import { Shimmer } from "~/components/ai-elements/shimmer";
import { Tool, ToolContent, ToolHeader, ToolInput, ToolOutput } from "~/components/ai-elements/tool";
import { Button } from "~/components/ui/button";

const transport = new DefaultChatTransport({ api: "/api/chat" });

export function ChatPanel() {
  const t = useTranslations("Chat");
  const { messages, sendMessage, status, stop, error, regenerate } = useChat({ transport });

  return (
    <div className="mx-auto flex h-[calc(100dvh-7rem)] w-full max-w-3xl flex-col gap-4">
      <Conversation className="min-h-0 flex-1">
        <ConversationContent>
          {messages.length === 0 && (
            <ConversationEmptyState
              icon={<MessageSquareIcon className="size-8" />}
              title={t("emptyTitle")}
              description={t("emptyDescription")}
            />
          )}
          {messages.map(message => (
            <Message key={message.id} from={message.role}>
              <MessageContent>
                {message.parts.map((part, index) => (
                  // Parts have no ids of their own; their order within a message never changes.
                  // eslint-disable-next-line react/no-array-index-key
                  <ChatPart key={`${message.id}-${index}`} part={part} />
                ))}
              </MessageContent>
            </Message>
          ))}
          {status === "submitted" && <Shimmer>{t("thinking")}</Shimmer>}
          {error && (
            <div className="space-y-2 text-sm">
              <p className="text-destructive">{t("error")}</p>
              <p className="text-muted-foreground">{error.message}</p>
              <Button size="sm" variant="outline" onClick={() => regenerate()}>
                {t("retry")}
              </Button>
            </div>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <PromptInput
        onSubmit={({ text }) => {
          if (text.trim()) {
            sendMessage({ text });
          }
        }}
      >
        <PromptInputBody>
          <PromptInputTextarea placeholder={t("placeholder")} />
        </PromptInputBody>
        <PromptInputFooter>
          <PromptInputTools />
          <PromptInputSubmit status={status} onStop={stop} />
        </PromptInputFooter>
      </PromptInput>
    </div>
  );
}

function ChatPart({ part }: { part: UIMessage["parts"][number] }) {
  switch (part.type) {
    case "text":
      return <MessageResponse>{part.text}</MessageResponse>;
    case "reasoning":
      return (
        <Reasoning isStreaming={part.state === "streaming"}>
          <ReasoningTrigger />
          <ReasoningContent>{part.text}</ReasoningContent>
        </Reasoning>
      );
    case "dynamic-tool":
      return (
        <Tool>
          <ToolHeader type={part.type} state={part.state} toolName={part.toolName} />
          <ToolContent>
            <ToolInput input={part.input} />
            <ToolOutput output={part.output} errorText={part.errorText} />
          </ToolContent>
        </Tool>
      );
    default:
      return null;
  }
}
