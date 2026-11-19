"use client";

import type { ComponentProps, ReactNode } from "react";
import { useControllableState } from "@radix-ui/react-use-controllable-state";
import {
  Children,
  createContext,
  isValidElement,
  use,
  useCallback,
  useMemo,
} from "react";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceLine,
  TraceTitle,
} from "~/components/ui/trace";
import { cn } from "~/lib/utils/index";

interface PlanContextValue {
  isStreaming: boolean;
}

const PlanContext = createContext<PlanContextValue | null>(null);

function usePlan() {
  const context = use(PlanContext);
  if (!context) {
    throw new Error("Plan components must be used within Plan");
  }
  return context;
}

export type PlanProps = Omit<
  ComponentProps<typeof TraceCollapsible>,
  "open" | "defaultOpen" | "onOpenChange"
> & {
  isStreaming?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function Plan({
  className,
  isStreaming = false,
  open,
  defaultOpen = false,
  onOpenChange,
  children,
  ...props
}: PlanProps) {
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

  const contextValue = useMemo(() => ({ isStreaming }), [isStreaming]);

  return (
    <PlanContext value={contextValue}>
      <Trace className={className}>
        <TraceCollapsible
          open={isOpen}
          onOpenChange={handleOpenChange}
          {...props}
        >
          {children}
        </TraceCollapsible>
      </Trace>
    </PlanContext>
  );
}

export type PlanActionProps = ComponentProps<"div">;

export function PlanAction({ className, ...props }: PlanActionProps) {
  return (
    <div
      className={cn("flex shrink-0 items-center gap-1", className)}
      {...props}
    />
  );
}

function isPlanAction(child: ReactNode) {
  return isValidElement(child) && child.type === PlanAction;
}

export type PlanHeaderProps = ComponentProps<typeof TraceCollapsibleTrigger>;

export function PlanHeader({ children, ...props }: PlanHeaderProps) {
  const { isStreaming } = usePlan();
  // A PlanAction holds buttons, which cannot sit inside the trigger button.
  // eslint-disable-next-line react/no-children-to-array
  const items = Children.toArray(children);
  const actions = items.filter(isPlanAction);

  const trigger = (
    <TraceCollapsibleTrigger {...props}>
      <TraceLine status={isStreaming ? "running" : undefined}>
        {items.filter(child => !isPlanAction(child))}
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

export type PlanTitleProps = Omit<
  ComponentProps<typeof TraceTitle>,
  "children"
> & {
  children: string;
};

export function PlanTitle(props: PlanTitleProps) {
  return <TraceTitle {...props} />;
}

export type PlanDescriptionProps = Omit<
  ComponentProps<typeof TraceDescription>,
  "children"
> & {
  children: string;
};

export function PlanDescription(props: PlanDescriptionProps) {
  return <TraceDescription {...props} />;
}

export type PlanContentProps = ComponentProps<typeof TraceCollapsibleContent>;

export function PlanContent({ children, ...props }: PlanContentProps) {
  return (
    <TraceCollapsibleContent {...props}>
      <Trace>{children}</Trace>
    </TraceCollapsibleContent>
  );
}

export type PlanFooterProps = ComponentProps<"div">;

export function PlanFooter({ className, ...props }: PlanFooterProps) {
  return (
    <div className={cn("flex items-center gap-2", className)} {...props} />
  );
}

export type PlanTriggerProps = ComponentProps<typeof TraceCollapsibleTrigger>;

export function PlanTrigger({ children }: PlanTriggerProps) {
  return children;
}
