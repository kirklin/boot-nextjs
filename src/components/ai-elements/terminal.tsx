"use client";

import type { ComponentProps, HTMLAttributes, ReactNode } from "react";
import { useControllableState } from "@radix-ui/react-use-controllable-state";
import { CheckIcon, CopyIcon, TerminalIcon, Trash2Icon } from "lucide-react";
import {
  Children,
  createContext,
  isValidElement,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "~/components/ui/button";
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockLine,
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
import { useHighlightedCode } from "~/hooks/use-highlighted-code";
import { cn } from "~/lib/utils/index";

interface TerminalContextType {
  output: string;
  isStreaming: boolean;
  autoScroll: boolean;
  isOpen: boolean;
  onClear?: () => void;
}

const TerminalContext = createContext<TerminalContextType>({
  autoScroll: true,
  isOpen: false,
  isStreaming: false,
  output: "",
});

// The status and action parts hold buttons, which cannot sit inside the
// trigger button, so the header renders them, and plain elements that wrap
// them, next to it.
function isHeaderAction(node: ReactNode): boolean {
  if (!isValidElement<{ children?: ReactNode }>(node)) {
    return false;
  }

  if (
    node.type === TerminalStatus
    || node.type === TerminalActions
    || node.type === TerminalCopyButton
    || node.type === TerminalClearButton
  ) {
    return true;
  }

  return (
    typeof node.type === "string"
    // eslint-disable-next-line react/no-children-to-array
    && Children.toArray(node.props.children).some(isHeaderAction)
  );
}

export type TerminalHeaderProps = ComponentProps<
  typeof TraceCollapsibleTrigger
>;

export function TerminalHeader({ children, ...props }: TerminalHeaderProps) {
  const { isStreaming } = use(TerminalContext);
  // eslint-disable-next-line react/no-children-to-array
  const items = Children.toArray(children);
  const actions = items.filter(isHeaderAction);

  const trigger = (
    <TraceCollapsibleTrigger {...props}>
      <TraceLine status={isStreaming ? "running" : undefined}>
        {items.filter(item => !isHeaderAction(item))}
      </TraceLine>
    </TraceCollapsibleTrigger>
  );

  if (actions.length === 0) {
    return trigger;
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      {trigger}
      {actions}
    </div>
  );
}

export type TerminalTitleProps = ComponentProps<typeof TraceTitle>;

export function TerminalTitle({ children, ...props }: TerminalTitleProps) {
  return (
    <>
      <TraceIcon>
        <TerminalIcon />
      </TraceIcon>
      <TraceTitle {...props}>{children ?? "Terminal"}</TraceTitle>
    </>
  );
}

export type TerminalStatusProps = HTMLAttributes<HTMLDivElement>;

export function TerminalStatus({
  className,
  children,
  ...props
}: TerminalStatusProps) {
  const { isStreaming } = use(TerminalContext);

  if (!isStreaming) {
    return null;
  }

  return (
    <div
      className={cn(
        "flex items-center gap-2 text-xs text-muted-foreground",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export type TerminalActionsProps = HTMLAttributes<HTMLDivElement>;

export function TerminalActions({
  className,
  children,
  ...props
}: TerminalActionsProps) {
  return (
    <div className={cn("flex items-center gap-1", className)} {...props}>
      {children}
    </div>
  );
}

export type TerminalCopyButtonProps = ComponentProps<typeof Button> & {
  onCopy?: () => void;
  onError?: (error: Error) => void;
  timeout?: number;
};

export function TerminalCopyButton({
  onCopy,
  onError,
  timeout = 2000,
  children,
  className,
  ...props
}: TerminalCopyButtonProps) {
  const [isCopied, setIsCopied] = useState(false);
  const timeoutRef = useRef<number>(0);
  const { output } = use(TerminalContext);

  const copyToClipboard = useCallback(async () => {
    if (typeof window === "undefined" || !navigator?.clipboard?.writeText) {
      onError?.(new Error("Clipboard API not available"));
      return;
    }

    try {
      await navigator.clipboard.writeText(output);
      setIsCopied(true);
      onCopy?.();
      timeoutRef.current = window.setTimeout(setIsCopied, timeout, false);
    } catch (error) {
      onError?.(error as Error);
    }
  }, [output, onCopy, onError, timeout]);

  useEffect(
    () => () => {
      window.clearTimeout(timeoutRef.current);
    },
    [],
  );

  const Icon = isCopied ? CheckIcon : CopyIcon;

  return (
    <>
      <Button
        aria-label={isCopied ? "Copied" : "Copy output"}
        className={cn("text-muted-foreground", className)}
        onClick={copyToClipboard}
        size="icon-xs"
        variant="ghost"
        {...props}
      >
        {children ?? <Icon />}
      </Button>
      <span aria-live="polite" className="sr-only">
        {isCopied ? "Copied" : ""}
      </span>
    </>
  );
}

export type TerminalClearButtonProps = ComponentProps<typeof Button>;

export function TerminalClearButton({
  children,
  className,
  ...props
}: TerminalClearButtonProps) {
  const { onClear } = use(TerminalContext);

  if (!onClear) {
    return null;
  }

  return (
    <Button
      aria-label="Clear output"
      className={cn("text-muted-foreground", className)}
      onClick={onClear}
      size="icon-xs"
      variant="ghost"
      {...props}
    >
      {children ?? <Trash2Icon />}
    </Button>
  );
}

export type TerminalContentProps = ComponentProps<
  typeof TraceCollapsibleContent
>;

export function TerminalContent({ children, ...props }: TerminalContentProps) {
  const { output, autoScroll, isOpen } = use(TerminalContext);
  const lines = useHighlightedCode(output, "ansi");
  const contentRef = useRef<HTMLPreElement>(null);

  // The output only mounts while the line is open, so scroll again on open.
  useEffect(() => {
    if (autoScroll && contentRef.current) {
      contentRef.current.scrollTop = contentRef.current.scrollHeight;
    }
  }, [output, autoScroll, isOpen]);

  return (
    <TraceCollapsibleContent {...props}>
      {children ?? (
        <CodeBlock size="sm">
          <CodeBlockContent ref={contentRef} wrap className="max-h-64">
            {lines.map((line, index) => (
              // eslint-disable-next-line react/no-array-index-key
              <CodeBlockLine key={index}>{line}</CodeBlockLine>
            ))}
          </CodeBlockContent>
        </CodeBlock>
      )}
    </TraceCollapsibleContent>
  );
}

export type TerminalProps = Omit<
  ComponentProps<typeof TraceCollapsible>,
  "open" | "defaultOpen" | "onOpenChange"
> & {
  output: string;
  isStreaming?: boolean;
  autoScroll?: boolean;
  onClear?: () => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function Terminal({
  output,
  isStreaming = false,
  autoScroll = true,
  onClear,
  open,
  defaultOpen,
  onOpenChange,
  className,
  children,
  ...props
}: TerminalProps) {
  // Undefined until the person opens or closes it; until then the line
  // opens once output arrives while the command runs.
  const [openState, setOpenState] = useControllableState<boolean | undefined>({
    prop: open,
    defaultProp: defaultOpen,
  });
  const isOpen = openState ?? (isStreaming && output.length > 0);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      setOpenState(nextOpen);
      onOpenChange?.(nextOpen);
    },
    [setOpenState, onOpenChange],
  );

  const contextValue = useMemo(
    () => ({ autoScroll, isOpen, isStreaming, onClear, output }),
    [autoScroll, isOpen, isStreaming, onClear, output],
  );

  return (
    <TerminalContext value={contextValue}>
      <Trace className={cn("not-prose", className)}>
        <TraceCollapsible
          open={isOpen}
          onOpenChange={handleOpenChange}
          {...props}
        >
          {children ?? (
            <>
              <TerminalHeader>
                <TerminalTitle />
                <TerminalStatus />
                <TerminalActions>
                  <TerminalCopyButton />
                  {onClear && <TerminalClearButton />}
                </TerminalActions>
              </TerminalHeader>
              <TerminalContent />
            </>
          )}
        </TraceCollapsible>
      </Trace>
    </TerminalContext>
  );
}
