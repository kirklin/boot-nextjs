"use client";

import type { ComponentProps, ReactNode } from "react";
import { useControllableState } from "@radix-ui/react-use-controllable-state";
import { CheckIcon, CircleXIcon, CopyIcon } from "lucide-react";
import {
  Children,
  createContext,
  isValidElement,
  memo,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "~/components/ui/button";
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

// Regex patterns for parsing stack traces
// eslint-disable-next-line regexp/no-super-linear-backtracking
const STACK_FRAME_WITH_PARENS_REGEX = /^at\s+(.+?)\s+\((.+):(\d+):(\d+)\)$/;
// eslint-disable-next-line regexp/no-super-linear-backtracking
const STACK_FRAME_WITHOUT_FN_REGEX = /^at\s+(.+):(\d+):(\d+)$/;
// eslint-disable-next-line regexp/no-super-linear-backtracking
const ERROR_TYPE_REGEX = /^(\w+Error|Error):\s*(.*)$/;
const AT_PREFIX_REGEX = /^at\s+/;

interface StackFrame {
  raw: string;
  functionName: string | null;
  filePath: string | null;
  lineNumber: number | null;
  columnNumber: number | null;
  isInternal: boolean;
}

interface ParsedStackTrace {
  errorType: string | null;
  errorMessage: string;
  frames: StackFrame[];
  raw: string;
}

interface StackTraceContextValue {
  trace: ParsedStackTrace;
  raw: string;
  onFilePathClick?: (filePath: string, line?: number, column?: number) => void;
}

const StackTraceContext = createContext<StackTraceContextValue | null>(null);

function useStackTrace() {
  const context = use(StackTraceContext);
  if (!context) {
    throw new Error("StackTrace components must be used within StackTrace");
  }
  return context;
}

function parseStackFrame(line: string): StackFrame {
  const trimmed = line.trim();

  // Pattern: at functionName (filePath:line:column)
  const withParensMatch = trimmed.match(STACK_FRAME_WITH_PARENS_REGEX);
  if (withParensMatch) {
    const [, functionName, filePath, lineNum, colNum] = withParensMatch;
    const isInternal
      = filePath.includes("node_modules")
        || filePath.startsWith("node:")
        || filePath.includes("internal/");
    return {
      columnNumber: colNum ? Number.parseInt(colNum, 10) : null,
      filePath: filePath ?? null,
      functionName: functionName ?? null,
      isInternal,
      lineNumber: lineNum ? Number.parseInt(lineNum, 10) : null,
      raw: trimmed,
    };
  }

  // Pattern: at filePath:line:column (no function name)
  const withoutFnMatch = trimmed.match(STACK_FRAME_WITHOUT_FN_REGEX);
  if (withoutFnMatch) {
    const [, filePath, lineNum, colNum] = withoutFnMatch;
    const isInternal
      = (filePath?.includes("node_modules") ?? false)
        || (filePath?.startsWith("node:") ?? false)
        || (filePath?.includes("internal/") ?? false);
    return {
      columnNumber: colNum ? Number.parseInt(colNum, 10) : null,
      filePath: filePath ?? null,
      functionName: null,
      isInternal,
      lineNumber: lineNum ? Number.parseInt(lineNum, 10) : null,
      raw: trimmed,
    };
  }

  // Fallback: unparseable line
  return {
    columnNumber: null,
    filePath: null,
    functionName: null,
    isInternal: trimmed.includes("node_modules") || trimmed.includes("node:"),
    lineNumber: null,
    raw: trimmed,
  };
}

function parseStackTrace(trace: string): ParsedStackTrace {
  const lines = trace.split("\n").filter(line => line.trim());

  if (lines.length === 0) {
    return {
      errorMessage: trace,
      errorType: null,
      frames: [],
      raw: trace,
    };
  }

  const firstLine = lines[0].trim();
  let errorType: string | null = null;
  let errorMessage = firstLine;

  // Try to extract error type from "ErrorType: message" format
  const errorMatch = firstLine.match(ERROR_TYPE_REGEX);
  if (errorMatch) {
    const [, type, msg] = errorMatch;
    errorType = type;
    errorMessage = msg || "";
  }

  // Parse stack frames (lines starting with "at")
  const frames = lines
    .slice(1)
    .filter(line => line.trim().startsWith("at "))
    .map(parseStackFrame);

  return {
    errorMessage,
    errorType,
    frames,
    raw: trace,
  };
}

export type StackTraceProps = Omit<
  ComponentProps<typeof TraceCollapsible>,
  "open" | "defaultOpen" | "onOpenChange"
> & {
  trace: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onFilePathClick?: (filePath: string, line?: number, column?: number) => void;
};

export const StackTrace = memo(
  ({
    trace,
    className,
    open,
    defaultOpen = false,
    onOpenChange,
    onFilePathClick,
    children,
    ...props
  }: StackTraceProps) => {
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

    const parsedTrace = useMemo(() => parseStackTrace(trace), [trace]);

    const contextValue = useMemo(
      () => ({
        onFilePathClick,
        raw: trace,
        trace: parsedTrace,
      }),
      [parsedTrace, trace, onFilePathClick],
    );

    return (
      <StackTraceContext value={contextValue}>
        <Trace className={cn("not-prose", className)}>
          <TraceCollapsible
            open={isOpen}
            onOpenChange={handleOpenChange}
            {...props}
          >
            {children}
          </TraceCollapsible>
        </Trace>
      </StackTraceContext>
    );
  },
);

export type StackTraceActionsProps = ComponentProps<"div">;

export const StackTraceActions = memo(
  ({ className, ...props }: StackTraceActionsProps) => (
    <div
      className={cn("flex shrink-0 items-center gap-1", className)}
      {...props}
    />
  ),
);

export type StackTraceCopyButtonProps = ComponentProps<typeof Button> & {
  onCopy?: () => void;
  onError?: (error: Error) => void;
  timeout?: number;
};

export const StackTraceCopyButton = memo(
  ({
    onCopy,
    onError,
    timeout = 2000,
    className,
    children,
    ...props
  }: StackTraceCopyButtonProps) => {
    const [isCopied, setIsCopied] = useState(false);
    const timeoutRef = useRef<number>(0);
    const { raw } = useStackTrace();

    const copyToClipboard = useCallback(async () => {
      if (typeof window === "undefined" || !navigator?.clipboard?.writeText) {
        onError?.(new Error("Clipboard API not available"));
        return;
      }

      try {
        await navigator.clipboard.writeText(raw);
        setIsCopied(true);
        onCopy?.();
        timeoutRef.current = window.setTimeout(setIsCopied, timeout, false);
      } catch (error) {
        onError?.(error as Error);
      }
    }, [raw, onCopy, onError, timeout]);

    useEffect(
      () => () => {
        window.clearTimeout(timeoutRef.current);
      },
      [],
    );

    const Icon = isCopied ? CheckIcon : CopyIcon;

    return (
      <Button
        aria-label="Copy stack trace"
        className={cn("size-7", className)}
        onClick={copyToClipboard}
        size="icon"
        variant="ghost"
        {...props}
      >
        {children ?? <Icon size={14} />}
      </Button>
    );
  },
);

function isHeaderAction(child: ReactNode) {
  return (
    isValidElement(child)
    && (child.type === StackTraceActions || child.type === StackTraceCopyButton)
  );
}

export type StackTraceHeaderProps = ComponentProps<
  typeof TraceCollapsibleTrigger
>;

export const StackTraceHeader = memo(
  ({ children, ...props }: StackTraceHeaderProps) => {
    // Actions hold buttons, which cannot sit inside the trigger button.
    // eslint-disable-next-line react/no-children-to-array
    const items = Children.toArray(children);
    const actions = items.filter(isHeaderAction);

    const trigger = (
      <TraceCollapsibleTrigger {...props}>
        <TraceLine status="error">
          <TraceIcon>
            <CircleXIcon />
          </TraceIcon>
          {items.filter(child => !isHeaderAction(child))}
        </TraceLine>
      </TraceCollapsibleTrigger>
    );

    if (actions.length === 0) {
      return trigger;
    }

    return (
      <div className="flex min-w-0 items-center gap-1">
        {trigger}
        {actions}
      </div>
    );
  },
);

export type StackTraceErrorProps = ComponentProps<typeof TraceTitle>;

export const StackTraceError = memo(
  ({ children, ...props }: StackTraceErrorProps) => (
    <TraceTitle {...props}>
      {"Failed: "}
      {children}
    </TraceTitle>
  ),
);

export type StackTraceErrorTypeProps = ComponentProps<"span">;

export const StackTraceErrorType = memo(
  ({ children, ...props }: StackTraceErrorTypeProps) => {
    const { trace } = useStackTrace();
    const errorType = children ?? trace.errorType;

    if (errorType === null) {
      return null;
    }

    return (
      <>
        <span {...props}>{errorType}</span>
        {": "}
      </>
    );
  },
);

export type StackTraceErrorMessageProps = ComponentProps<"span">;

export const StackTraceErrorMessage = memo(
  ({ children, ...props }: StackTraceErrorMessageProps) => {
    const { trace } = useStackTrace();

    return <span {...props}>{children ?? trace.errorMessage}</span>;
  },
);

export type StackTraceExpandButtonProps = ComponentProps<"div">;

export const StackTraceExpandButton = memo<StackTraceExpandButtonProps>(
  () => null,
);

export type StackTraceContentProps = ComponentProps<
  typeof TraceCollapsibleContent
> & {
  maxHeight?: number;
};

export const StackTraceContent = memo(
  ({ maxHeight = 400, children, ...props }: StackTraceContentProps) => (
    <TraceCollapsibleContent {...props}>
      <div className="overflow-auto" style={{ maxHeight }}>
        {children}
      </div>
    </TraceCollapsibleContent>
  ),
);

export type StackTraceFramesProps = ComponentProps<"div"> & {
  showInternalFrames?: boolean;
};

interface FilePathButtonProps {
  frame: StackFrame;
  onFilePathClick?: (
    filePath: string,
    lineNumber?: number,
    columnNumber?: number,
  ) => void;
}

const FilePathButton = memo(
  ({ frame, onFilePathClick }: FilePathButtonProps) => {
    const handleClick = useCallback(() => {
      if (frame.filePath) {
        onFilePathClick?.(
          frame.filePath,
          frame.lineNumber ?? undefined,
          frame.columnNumber ?? undefined,
        );
      }
    }, [frame, onFilePathClick]);

    return (
      <button
        className={cn(
          "underline decoration-dotted hover:text-primary",
          onFilePathClick && "cursor-pointer",
        )}
        disabled={!onFilePathClick}
        onClick={handleClick}
        type="button"
      >
        {frame.filePath}
        {frame.lineNumber !== null && `:${frame.lineNumber}`}
        {frame.columnNumber !== null && `:${frame.columnNumber}`}
      </button>
    );
  },
);

FilePathButton.displayName = "FilePathButton";

export const StackTraceFrames = memo(
  ({
    className,
    showInternalFrames = true,
    ...props
  }: StackTraceFramesProps) => {
    const { trace, onFilePathClick } = useStackTrace();

    const framesToShow = showInternalFrames
      ? trace.frames
      : trace.frames.filter(f => !f.isInternal);

    return (
      <div
        className={cn(
          "flex flex-col gap-2 rounded-md bg-muted p-3 font-mono text-xs",
          className,
        )}
        {...props}
      >
        <p className="text-destructive">
          {trace.errorType === null
            ? trace.errorMessage
            : `${trace.errorType}: ${trace.errorMessage}`}
        </p>
        {framesToShow.length === 0
          ? <p>No stack frames</p>
          : (
              <ol>
                {framesToShow.map((frame, index) => (
                  <li
                    className={cn(!frame.isInternal && "text-foreground")}
                    // Repeated frames, as in recursion, have the same text.
                    // eslint-disable-next-line react/no-array-index-key
                    key={index}
                  >
                    {"at "}
                    {frame.filePath === null
                      ? frame.raw.replace(AT_PREFIX_REGEX, "")
                      : (
                          <>
                            {frame.functionName && `${frame.functionName} `}
                            (
                            <FilePathButton
                              frame={frame}
                              onFilePathClick={onFilePathClick}
                            />
                            )
                          </>
                        )}
                  </li>
                ))}
              </ol>
            )}
      </div>
    );
  },
);

StackTrace.displayName = "StackTrace";
StackTraceHeader.displayName = "StackTraceHeader";
StackTraceError.displayName = "StackTraceError";
StackTraceErrorType.displayName = "StackTraceErrorType";
StackTraceErrorMessage.displayName = "StackTraceErrorMessage";
StackTraceActions.displayName = "StackTraceActions";
StackTraceCopyButton.displayName = "StackTraceCopyButton";
StackTraceExpandButton.displayName = "StackTraceExpandButton";
StackTraceContent.displayName = "StackTraceContent";
StackTraceFrames.displayName = "StackTraceFrames";
