"use client";

import type { Tool } from "ai";
import type { ComponentProps } from "react";
import { useControllableState } from "@radix-ui/react-use-controllable-state";
import { BotIcon, WrenchIcon } from "lucide-react";
import { memo, useCallback } from "react";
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

export type AgentProps = Omit<
  ComponentProps<typeof TraceCollapsible>,
  "open" | "defaultOpen" | "onOpenChange"
> & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export const Agent = memo(
  ({
    className,
    open,
    defaultOpen = true,
    onOpenChange,
    ...props
  }: AgentProps) => {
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
  },
);

export type AgentHeaderProps = ComponentProps<
  typeof TraceCollapsibleTrigger
> & {
  name: string;
  model?: string;
};

export const AgentHeader = memo(
  ({ name, model, children, ...props }: AgentHeaderProps) => (
    <TraceCollapsibleTrigger {...props}>
      {children ?? (
        <TraceLine>
          <TraceIcon>
            <BotIcon />
          </TraceIcon>
          <TraceTitle>{`Ran ${name}`}</TraceTitle>
          {model && <Badge variant="secondary">{model}</Badge>}
        </TraceLine>
      )}
    </TraceCollapsibleTrigger>
  ),
);

export type AgentContentProps = ComponentProps<typeof TraceCollapsibleContent>;

export const AgentContent = memo(
  ({ className, ...props }: AgentContentProps) => (
    <TraceCollapsibleContent
      className={cn("flex flex-col gap-3", className)}
      {...props}
    />
  ),
);

export type AgentInstructionsProps = ComponentProps<"div"> & {
  children: string;
};

export const AgentInstructions = memo(
  ({ className, children, ...props }: AgentInstructionsProps) => (
    <div className={cn("space-y-2", className)} {...props}>
      <span className="font-medium text-muted-foreground text-sm">
        Instructions
      </span>
      <div className="rounded-md bg-muted/50 p-3 text-muted-foreground text-sm">
        <p>{children}</p>
      </div>
    </div>
  ),
);

export type AgentToolsProps = ComponentProps<typeof Trace>;

export const AgentTools = memo((props: AgentToolsProps) => (
  <Trace {...props} />
));

export type AgentToolProps = ComponentProps<typeof TraceLine> & {
  tool: Tool;
};

export const AgentTool = memo(({ tool, ...props }: AgentToolProps) => (
  <TraceLine {...props}>
    <TraceIcon>
      <WrenchIcon />
    </TraceIcon>
    <TraceTitle>
      {typeof tool.description === "string"
        ? tool.description
        : "No description"}
    </TraceTitle>
  </TraceLine>
));

export type AgentOutputProps = ComponentProps<typeof CodeBlock> & {
  schema: string;
};

export const AgentOutput = memo(({ schema, ...props }: AgentOutputProps) => (
  <CodeBlock size="sm" {...props}>
    <CodeBlockHeader>
      <CodeBlockTitle>Output Schema</CodeBlockTitle>
    </CodeBlockHeader>
    <CodeBlockContent wrap className="max-h-64">
      {schema}
    </CodeBlockContent>
  </CodeBlock>
));

Agent.displayName = "Agent";
AgentHeader.displayName = "AgentHeader";
AgentContent.displayName = "AgentContent";
AgentInstructions.displayName = "AgentInstructions";
AgentTools.displayName = "AgentTools";
AgentTool.displayName = "AgentTool";
AgentOutput.displayName = "AgentOutput";
