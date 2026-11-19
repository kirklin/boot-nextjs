"use client";

import type { ComponentProps, HTMLAttributes, ReactNode } from "react";
import { useControllableState } from "@radix-ui/react-use-controllable-state";
import {
  CheckCircle2Icon,
  CircleDotIcon,
  CircleIcon,
  XCircleIcon,
} from "lucide-react";
import {
  Children,
  createContext,
  isValidElement,
  use,
  useCallback,
  useMemo,
} from "react";
import { CodeBlock, CodeBlockContent } from "~/components/ui/code-block";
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

type TestStatusType = "passed" | "failed" | "skipped" | "running";

interface TestResultsSummaryType {
  passed: number;
  failed: number;
  skipped: number;
  total: number;
  duration?: number;
}

interface TestResultsContextType {
  summary?: TestResultsSummaryType;
}

const TestResultsContext = createContext<TestResultsContextType>({});

function formatDuration(ms: number) {
  if (ms < 1000) {
    return `${ms}ms`;
  }
  return `${(ms / 1000).toFixed(2)}s`;
}

function formatSummary({ total, failed, skipped }: TestResultsSummaryType) {
  return [
    `Ran ${total} ${total === 1 ? "test" : "tests"}`,
    failed > 0 && `${failed} failed`,
    skipped > 0 && `${skipped} skipped`,
  ]
    .filter(Boolean)
    .join(", ");
}

const lineStatus: Record<
  TestStatusType,
  ComponentProps<typeof TraceLine>["status"]
> = {
  failed: "error",
  passed: undefined,
  running: "running",
  skipped: undefined,
};

export type TestResultsHeaderProps = ComponentProps<
  typeof TraceCollapsibleTrigger
>;

export function TestResultsHeader({
  children,
  ...props
}: TestResultsHeaderProps) {
  const { summary } = use(TestResultsContext);

  return (
    <TraceCollapsibleTrigger {...props}>
      <TraceLine status={summary && summary.failed > 0 ? "error" : undefined}>
        {children}
      </TraceLine>
    </TraceCollapsibleTrigger>
  );
}

export type TestResultsDurationProps = HTMLAttributes<HTMLSpanElement>;

export function TestResultsDuration({
  className,
  children,
  ...props
}: TestResultsDurationProps) {
  const { summary } = use(TestResultsContext);

  if (!summary?.duration) {
    return null;
  }

  return (
    <span className={cn("text-muted-foreground text-sm", className)} {...props}>
      {children ?? formatDuration(summary.duration)}
    </span>
  );
}

export type TestResultsSummaryProps = ComponentProps<typeof TraceTitle>;

export function TestResultsSummary({
  children,
  ...props
}: TestResultsSummaryProps) {
  const { summary } = use(TestResultsContext);

  if (!summary) {
    return null;
  }

  return (
    <TraceTitle {...props}>{children ?? formatSummary(summary)}</TraceTitle>
  );
}

export type TestResultsProps = Omit<
  ComponentProps<typeof TraceCollapsible>,
  "open" | "defaultOpen" | "onOpenChange"
> & {
  summary?: TestResultsSummaryType;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function TestResults({
  summary,
  open,
  defaultOpen,
  onOpenChange,
  className,
  children,
  ...props
}: TestResultsProps) {
  // Undefined until the person opens or closes it; until then the results
  // are open when a test failed.
  const [openState, setOpenState] = useControllableState<boolean | undefined>({
    prop: open,
    defaultProp: defaultOpen,
  });
  const isOpen = openState ?? (summary !== undefined && summary.failed > 0);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      setOpenState(nextOpen);
      onOpenChange?.(nextOpen);
    },
    [setOpenState, onOpenChange],
  );

  const contextValue = useMemo(() => ({ summary }), [summary]);

  return (
    <TestResultsContext value={contextValue}>
      <Trace className={cn("not-prose", className)}>
        <TraceCollapsible
          open={isOpen}
          onOpenChange={handleOpenChange}
          {...props}
        >
          {children
            ?? (summary && (
              <TestResultsHeader>
                <TestResultsSummary />
                <TestResultsDuration />
              </TestResultsHeader>
            ))}
        </TraceCollapsible>
      </Trace>
    </TestResultsContext>
  );
}

export type TestResultsProgressProps = HTMLAttributes<HTMLDivElement>;

export function TestResultsProgress({
  className,
  children,
  ...props
}: TestResultsProgressProps) {
  const { summary } = use(TestResultsContext);

  if (!summary) {
    return null;
  }

  const passedPercent = (summary.passed / summary.total) * 100;
  const failedPercent = (summary.failed / summary.total) * 100;

  return (
    <div className={cn("space-y-2", className)} {...props}>
      {children ?? (
        <>
          <div className="flex h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="bg-green-500 transition-all"
              style={{ width: `${passedPercent}%` }}
            />
            <div
              className="bg-red-500 transition-all"
              style={{ width: `${failedPercent}%` }}
            />
          </div>
          <div className="flex justify-between text-muted-foreground text-xs">
            <span>
              {summary.passed}
              /
              {summary.total}
              {" "}
              tests passed
            </span>
            <span>
              {passedPercent.toFixed(0)}
              %
            </span>
          </div>
        </>
      )}
    </div>
  );
}

export type TestResultsContentProps = ComponentProps<
  typeof TraceCollapsibleContent
>;

export function TestResultsContent({
  children,
  ...props
}: TestResultsContentProps) {
  return (
    <TraceCollapsibleContent {...props}>
      <Trace>{children}</Trace>
    </TraceCollapsibleContent>
  );
}

interface TestSuiteContextType {
  name: string;
  status: TestStatusType;
}

const TestSuiteContext = createContext<TestSuiteContextType>({
  name: "",
  status: "passed",
});

const statusStyles: Record<TestStatusType, string> = {
  failed: "text-red-600 dark:text-red-400",
  passed: "text-green-600 dark:text-green-400",
  running: "text-blue-600 dark:text-blue-400",
  skipped: "text-yellow-600 dark:text-yellow-400",
};

const statusIcons: Record<TestStatusType, React.ReactNode> = {
  failed: <XCircleIcon className="size-4" />,
  passed: <CheckCircle2Icon className="size-4" />,
  running: <CircleDotIcon className="size-4 animate-pulse" />,
  skipped: <CircleIcon className="size-4" />,
};

export type TestSuiteProps = Omit<
  ComponentProps<typeof TraceCollapsible>,
  "open" | "defaultOpen" | "onOpenChange"
> & {
  name: string;
  status: TestStatusType;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function TestSuite({
  name,
  status,
  open,
  defaultOpen,
  onOpenChange,
  ...props
}: TestSuiteProps) {
  // Undefined until the person opens or closes it; until then the suite is
  // open when it has a failure.
  const [openState, setOpenState] = useControllableState<boolean | undefined>({
    prop: open,
    defaultProp: defaultOpen,
  });
  const isOpen = openState ?? status === "failed";

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      setOpenState(nextOpen);
      onOpenChange?.(nextOpen);
    },
    [setOpenState, onOpenChange],
  );

  const contextValue = useMemo(() => ({ name, status }), [name, status]);

  return (
    <TestSuiteContext value={contextValue}>
      <TraceCollapsible
        open={isOpen}
        onOpenChange={handleOpenChange}
        {...props}
      />
    </TestSuiteContext>
  );
}

export type TestSuiteNameProps = ComponentProps<typeof TraceCollapsibleTrigger>;

export function TestSuiteName({ children, ...props }: TestSuiteNameProps) {
  const { name, status } = use(TestSuiteContext);

  return (
    <TraceCollapsibleTrigger {...props}>
      <TraceLine status={lineStatus[status]}>
        <TraceIcon className={statusStyles[status]}>
          {statusIcons[status]}
        </TraceIcon>
        <TraceTitle>{children ?? name}</TraceTitle>
      </TraceLine>
    </TraceCollapsibleTrigger>
  );
}

export type TestSuiteStatsProps = HTMLAttributes<HTMLDivElement> & {
  passed?: number;
  failed?: number;
  skipped?: number;
};

export function TestSuiteStats({
  passed = 0,
  failed = 0,
  skipped = 0,
  className,
  children,
  ...props
}: TestSuiteStatsProps) {
  return (
    <div
      className={cn("ml-auto flex items-center gap-2 text-xs", className)}
      {...props}
    >
      {children ?? (
        <>
          {passed > 0 && (
            <span className="text-green-600 dark:text-green-400">
              {passed}
              {" "}
              passed
            </span>
          )}
          {failed > 0 && (
            <span className="text-red-600 dark:text-red-400">
              {failed}
              {" "}
              failed
            </span>
          )}
          {skipped > 0 && (
            <span className="text-yellow-600 dark:text-yellow-400">
              {skipped}
              {" "}
              skipped
            </span>
          )}
        </>
      )}
    </div>
  );
}

export type TestSuiteContentProps = ComponentProps<
  typeof TraceCollapsibleContent
>;

export function TestSuiteContent({ children, ...props }: TestSuiteContentProps) {
  return (
    <TraceCollapsibleContent {...props}>
      <Trace>{children}</Trace>
    </TraceCollapsibleContent>
  );
}

interface TestContextType {
  name: string;
  status: TestStatusType;
  duration?: number;
}

const TestContext = createContext<TestContextType>({
  name: "",
  status: "passed",
});

export type TestNameProps = HTMLAttributes<HTMLSpanElement>;

export function TestName({ className, children, ...props }: TestNameProps) {
  const { name } = use(TestContext);

  return (
    <span className={cn("flex-1", className)} {...props}>
      {children ?? name}
    </span>
  );
}

export type TestDurationProps = HTMLAttributes<HTMLSpanElement>;

export function TestDuration({
  className,
  children,
  ...props
}: TestDurationProps) {
  const { duration } = use(TestContext);

  if (duration === undefined) {
    return null;
  }

  return (
    <span
      className={cn("ml-auto text-muted-foreground text-xs", className)}
      {...props}
    >
      {children ?? `${duration}ms`}
    </span>
  );
}

export type TestStatusProps = HTMLAttributes<HTMLSpanElement>;

export function TestStatus({
  className,
  children,
  ...props
}: TestStatusProps) {
  const { status } = use(TestContext);

  return (
    <span
      className={cn("shrink-0", statusStyles[status], className)}
      {...props}
    >
      {children ?? statusIcons[status]}
    </span>
  );
}

export type TestProps = Omit<ComponentProps<typeof TraceLine>, "status"> & {
  name: string;
  status: TestStatusType;
  duration?: number;
};

function isTestError(node: ReactNode) {
  return isValidElement(node) && node.type === TestError;
}

export function Test({
  name,
  status,
  duration,
  children,
  ...props
}: TestProps) {
  const contextValue = useMemo(
    () => ({ duration, name, status }),
    [duration, name, status],
  );
  // A TestError child opens under the line instead of replacing its content.
  // eslint-disable-next-line react/no-children-to-array
  const items = Children.toArray(children);
  const errors = items.filter(isTestError);
  const content = items.filter(item => !isTestError(item));

  const line = (
    <TraceLine status={lineStatus[status]} {...props}>
      {content.length > 0
        ? content
        : (
            <>
              <TestStatus />
              <TraceTitle>{name}</TraceTitle>
              {duration !== undefined && <TestDuration />}
            </>
          )}
    </TraceLine>
  );

  return (
    <TestContext value={contextValue}>
      {errors.length > 0
        ? (
            <TraceCollapsible defaultOpen>
              <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
              <TraceCollapsibleContent>{errors}</TraceCollapsibleContent>
            </TraceCollapsible>
          )
        : line}
    </TestContext>
  );
}

export type TestErrorProps = ComponentProps<typeof CodeBlock>;

export function TestError({ children, ...props }: TestErrorProps) {
  return (
    <CodeBlock size="sm" variant="destructive" {...props}>
      <CodeBlockContent wrap className="max-h-64">
        {children}
      </CodeBlockContent>
    </CodeBlock>
  );
}

export type TestErrorMessageProps = HTMLAttributes<HTMLSpanElement>;

export function TestErrorMessage({
  className,
  children,
  ...props
}: TestErrorMessageProps) {
  return (
    <span className={cn("block font-medium", className)} {...props}>
      {children}
    </span>
  );
}

export type TestErrorStackProps = HTMLAttributes<HTMLSpanElement>;

export function TestErrorStack({
  className,
  children,
  ...props
}: TestErrorStackProps) {
  return (
    <span className={cn("mt-2 block", className)} {...props}>
      {children}
    </span>
  );
}
