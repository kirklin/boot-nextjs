"use client";

import type { UIMessage } from "ai";
import type { ComponentProps } from "react";
import { DownloadIcon } from "lucide-react";
import { useCallback } from "react";
import { Button } from "~/components/ui/button";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "~/components/ui/message-scroller";
import { cn } from "~/lib/utils/index";

export type ConversationProps = ComponentProps<typeof MessageScroller>;

export function Conversation(props: ConversationProps) {
  return (
    <MessageScrollerProvider autoScroll>
      <MessageScroller {...props} />
    </MessageScrollerProvider>
  );
}

export type ConversationContentProps = ComponentProps<
  typeof MessageScrollerContent
>;

export function ConversationContent({
  className,
  ...props
}: ConversationContentProps) {
  return (
    <MessageScrollerViewport>
      <MessageScrollerContent className={cn("p-4", className)} {...props} />
    </MessageScrollerViewport>
  );
}

export type ConversationEmptyStateProps = ComponentProps<"div"> & {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
};

export function ConversationEmptyState({
  className,
  title = "No messages yet",
  description = "Start a conversation to see messages here",
  icon,
  children,
  ...props
}: ConversationEmptyStateProps) {
  return (
    <div
      className={cn(
        "flex size-full flex-col items-center justify-center gap-3 p-8 text-center",
        className,
      )}
      {...props}
    >
      {children ?? (
        <>
          {icon && <div className="text-muted-foreground">{icon}</div>}
          <div className="space-y-1">
            <h3 className="font-medium text-sm">{title}</h3>
            {description && (
              <p className="text-muted-foreground text-sm">{description}</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export type ConversationScrollButtonProps = ComponentProps<
  typeof MessageScrollerButton
>;

export function ConversationScrollButton(props: ConversationScrollButtonProps) {
  return <MessageScrollerButton {...props} />;
}

function getMessageText(message: UIMessage): string {
  return message.parts
    .filter(part => part.type === "text")
    .map(part => part.text)
    .join("");
}

export type ConversationDownloadProps = Omit<
  ComponentProps<typeof Button>,
  "onClick"
> & {
  messages: UIMessage[];
  filename?: string;
  formatMessage?: (message: UIMessage, index: number) => string;
};

function defaultFormatMessage(message: UIMessage): string {
  const roleLabel
    = message.role.charAt(0).toUpperCase() + message.role.slice(1);
  return `**${roleLabel}:** ${getMessageText(message)}`;
}

// eslint-disable-next-line react-refresh/only-export-components
export function messagesToMarkdown(messages: UIMessage[], formatMessage: (
  message: UIMessage,
  index: number,
) => string = defaultFormatMessage): string {
  return messages.map((msg, i) => formatMessage(msg, i)).join("\n\n");
}

export function ConversationDownload({
  messages,
  filename = "conversation.md",
  formatMessage = defaultFormatMessage,
  className,
  children,
  ...props
}: ConversationDownloadProps) {
  const handleDownload = useCallback(() => {
    const markdown = messagesToMarkdown(messages, formatMessage);
    const blob = new Blob([markdown], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [messages, filename, formatMessage]);

  return (
    <Button
      className={cn(
        "absolute top-4 right-4 rounded-full dark:bg-background dark:hover:bg-muted",
        className,
      )}
      onClick={handleDownload}
      size="icon"
      type="button"
      variant="outline"
      {...props}
    >
      {children ?? <DownloadIcon className="size-4" />}
    </Button>
  );
}
