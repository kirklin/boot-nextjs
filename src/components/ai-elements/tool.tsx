"use client";

import type { DynamicToolUIPart, ToolUIPart } from "ai";
import type { ComponentProps, ReactNode } from "react";
import { useControllableState } from "@radix-ui/react-use-controllable-state";
import {
  CheckCircleIcon,
  CircleIcon,
  ClockIcon,
  WrenchIcon,
  XCircleIcon,
} from "lucide-react";
import { isValidElement, useCallback } from "react";
import { Badge } from "~/components/ui/badge";
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockHeader,
  CodeBlockTitle,
} from "~/components/ui/code-block";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "~/components/ui/trace";
import { cn } from "~/lib/utils/index";

export type ToolProps = Omit<
  ComponentProps<typeof TraceCollapsible>,
  "open" | "defaultOpen" | "onOpenChange"
> & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function Tool({
  className,
  open,
  defaultOpen = false,
  onOpenChange,
  ...props
}: ToolProps) {
  const [isOpen, setIsOpen] = useControllableState({
    prop: open,
    defaultProp: defaultOpen,
  });

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      setIsOpen(nextOpen);
      onOpenChange?.(nextOpen);
    },
    [setIsOpen, onOpenChange],
  );

  return (
    <Trace className={cn("not-prose", className)}>
      <TraceCollapsible
        open={isOpen}
        onOpenChange={handleOpenChange}
        {...props}
      />
    </Trace>
  );
}

export type ToolPart = ToolUIPart | DynamicToolUIPart;

export type ToolHeaderProps = Omit<
  ComponentProps<typeof TraceCollapsibleTrigger>,
  "type"
> & {
  title?: string;
} & (
  | { type: ToolUIPart["type"]; state: ToolUIPart["state"]; toolName?: never }
  | {
    type: DynamicToolUIPart["type"];
    state: DynamicToolUIPart["state"];
    toolName: string;
  }
);

const statusLabels: Record<ToolPart["state"], string> = {
  "approval-requested": "Awaiting Approval",
  "approval-responded": "Responded",
  "input-available": "Running",
  "input-streaming": "Pending",
  "output-available": "Completed",
  "output-denied": "Denied",
  "output-error": "Error",
};

const statusIcons: Record<ToolPart["state"], ReactNode> = {
  "approval-requested": <ClockIcon className="size-4 text-yellow-600" />,
  "approval-responded": <CheckCircleIcon className="size-4 text-blue-600" />,
  "input-available": <ClockIcon className="size-4 animate-pulse" />,
  "input-streaming": <CircleIcon className="size-4" />,
  "output-available": <CheckCircleIcon className="size-4 text-green-600" />,
  "output-denied": <XCircleIcon className="size-4 text-orange-600" />,
  "output-error": <XCircleIcon className="size-4 text-red-600" />,
};

// eslint-disable-next-line react-refresh/only-export-components
export function getStatusBadge(status: ToolPart["state"]) {
  return (
    <Badge className="gap-1.5 rounded-full text-xs" variant="secondary">
      {statusIcons[status]}
      {statusLabels[status]}
    </Badge>
  );
}

const toolLines: Record<
  ToolPart["state"],
  { label: string; status?: ComponentProps<typeof TraceLine>["status"] }
> = {
  "approval-requested": {
    label: "Waiting for approval to run",
    status: "pending",
  },
  "approval-responded": { label: "Running", status: "running" },
  "input-available": { label: "Running", status: "running" },
  "input-streaming": { label: "Running", status: "running" },
  "output-available": { label: "Ran" },
  "output-denied": { label: "Denied" },
  "output-error": { label: "Failed to run", status: "error" },
};

export function ToolHeader({
  title,
  type,
  state,
  toolName,
  children,
  ...props
}: ToolHeaderProps) {
  const derivedName
    = type === "dynamic-tool" ? toolName : type.split("-").slice(1).join("-");
  const { label, status } = toolLines[state];

  return (
    <TraceCollapsibleTrigger {...props}>
      {children ?? (
        <TraceLine status={status}>
          <TraceIcon>
            <WrenchIcon />
          </TraceIcon>
          <TraceTitle>{`${label} ${title ?? derivedName}`}</TraceTitle>
        </TraceLine>
      )}
    </TraceCollapsibleTrigger>
  );
}

export type ToolContentProps = ComponentProps<typeof TraceCollapsibleContent>;

export function ToolContent({ className, ...props }: ToolContentProps) {
  return (
    <TraceCollapsibleContent
      className={cn("flex flex-col gap-3", className)}
      {...props}
    />
  );
}

export type ToolInputProps = ComponentProps<typeof CodeBlock> & {
  input: ToolPart["input"];
};

export function ToolInput({ input, ...props }: ToolInputProps) {
  return (
    <CodeBlock size="sm" {...props}>
      <CodeBlockHeader>
        <CodeBlockTitle>Parameters</CodeBlockTitle>
      </CodeBlockHeader>
      <CodeBlockContent wrap className="max-h-64">
        {JSON.stringify(input, null, 2)}
      </CodeBlockContent>
    </CodeBlock>
  );
}

export type ToolOutputProps = ComponentProps<typeof CodeBlock> & {
  output: ToolPart["output"];
  errorText: ToolPart["errorText"];
};

function formatOutput(output: ToolPart["output"]): ReactNode {
  if (typeof output === "string" || isValidElement(output)) {
    return output;
  }
  return JSON.stringify(output, null, 2);
}

export function ToolOutput({ output, errorText, ...props }: ToolOutputProps) {
  if (!(output || errorText)) {
    return null;
  }

  return (
    <CodeBlock
      size="sm"
      variant={errorText ? "destructive" : "default"}
      {...props}
    >
      <CodeBlockHeader>
        <CodeBlockTitle>{errorText ? "Error" : "Result"}</CodeBlockTitle>
      </CodeBlockHeader>
      <CodeBlockContent wrap className="max-h-64">
        {errorText || formatOutput(output)}
      </CodeBlockContent>
    </CodeBlock>
  );
}
