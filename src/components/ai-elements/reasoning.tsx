"use client";

import type { ComponentProps, ReactNode } from "react";
import { useControllableState } from "@radix-ui/react-use-controllable-state";
import { cjk } from "@streamdown/cjk";
import { code } from "@streamdown/code";
import { math } from "@streamdown/math";
import { mermaid } from "@streamdown/mermaid";
import { BrainIcon } from "lucide-react";
import {
  createContext,
  memo,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { Streamdown } from "streamdown";
import { useMermaidOptions } from "~/components/ai-elements/use-mermaid-options";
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
import "katex/dist/katex.min.css";

interface ReasoningContextValue {
  isStreaming: boolean;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  duration: number | undefined;
}

const ReasoningContext = createContext<ReasoningContextValue | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export function useReasoning() {
  const context = use(ReasoningContext);
  if (!context) {
    throw new Error("Reasoning components must be used within Reasoning");
  }
  return context;
}

export type ReasoningProps = Omit<
  ComponentProps<typeof TraceCollapsible>,
  "open" | "defaultOpen" | "onOpenChange"
> & {
  isStreaming?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  duration?: number;
};

const MS_IN_S = 1000;

export const Reasoning = memo(
  ({
    className,
    isStreaming = false,
    open,
    defaultOpen,
    onOpenChange,
    duration: durationProp,
    children,
    ...props
  }: ReasoningProps) => {
    // Undefined until the person opens or closes it; until then the line
    // follows the stream: open while it streams, closed once it finishes.
    const [openState, setOpenState] = useControllableState<boolean | undefined>({
      prop: open,
      defaultProp: defaultOpen,
    });
    const isOpen = openState ?? isStreaming;

    const handleOpenChange = useCallback(
      (nextOpen: boolean) => {
        setOpenState(nextOpen);
        onOpenChange?.(nextOpen);
      },
      [setOpenState, onOpenChange],
    );

    const [duration, setDuration] = useControllableState<number | undefined>({
      prop: durationProp,
      defaultProp: undefined,
    });
    const startTimeRef = useRef<number | null>(null);

    useEffect(() => {
      if (isStreaming) {
        startTimeRef.current ??= Date.now();
      } else if (startTimeRef.current !== null) {
        setDuration(Math.ceil((Date.now() - startTimeRef.current) / MS_IN_S));
        startTimeRef.current = null;
      }
    }, [isStreaming, setDuration]);

    const contextValue = useMemo(
      () => ({ duration, isOpen, isStreaming, setIsOpen: handleOpenChange }),
      [duration, isOpen, isStreaming, handleOpenChange],
    );

    return (
      <ReasoningContext value={contextValue}>
        <Trace className={cn("not-prose", className)}>
          <TraceCollapsible
            open={isOpen}
            onOpenChange={handleOpenChange}
            {...props}
          >
            {children}
          </TraceCollapsible>
        </Trace>
      </ReasoningContext>
    );
  },
);

export type ReasoningTriggerProps = ComponentProps<
  typeof TraceCollapsibleTrigger
> & {
  getThinkingMessage?: (isStreaming: boolean, duration?: number) => ReactNode;
};

function defaultGetThinkingMessage(isStreaming: boolean, duration?: number) {
  if (isStreaming || duration === 0) {
    return "Thinking";
  }
  if (duration === undefined) {
    return "Thought for a few seconds";
  }
  return `Thought for ${duration}s`;
}

export const ReasoningTrigger = memo(
  ({
    children,
    getThinkingMessage = defaultGetThinkingMessage,
    ...props
  }: ReasoningTriggerProps) => {
    const { isStreaming, duration } = useReasoning();

    return (
      <TraceCollapsibleTrigger {...props}>
        {children ?? (
          <TraceLine status={isStreaming ? "running" : undefined}>
            <TraceIcon>
              <BrainIcon />
            </TraceIcon>
            <TraceTitle>{getThinkingMessage(isStreaming, duration)}</TraceTitle>
          </TraceLine>
        )}
      </TraceCollapsibleTrigger>
    );
  },
);

export type ReasoningContentProps = ComponentProps<
  typeof TraceCollapsibleContent
> & {
  children: string;
};

const streamdownPlugins = { cjk, code, math, mermaid };

export const ReasoningContent = memo(
  ({ children, ...props }: ReasoningContentProps) => {
    const mermaidOptions = useMermaidOptions();

    return (
      <TraceCollapsibleContent {...props}>
        <Streamdown mermaid={mermaidOptions} plugins={streamdownPlugins}>
          {children}
        </Streamdown>
      </TraceCollapsibleContent>
    );
  },
);

Reasoning.displayName = "Reasoning";
ReasoningTrigger.displayName = "ReasoningTrigger";
ReasoningContent.displayName = "ReasoningContent";
