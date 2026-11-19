"use client";

import type { ComponentProps } from "react";
import { useControllableState } from "@radix-ui/react-use-controllable-state";
import { useCallback } from "react";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceLine,
  TraceTitle,
} from "~/components/ui/trace";
import { cn } from "~/lib/utils/index";

export type TaskItemFileProps = ComponentProps<"div">;

export function TaskItemFile({
  children,
  className,
  ...props
}: TaskItemFileProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-md border bg-secondary px-1.5 py-0.5 text-foreground text-xs",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export type TaskItemProps = ComponentProps<typeof TraceLine>;

export function TaskItem({ children, ...props }: TaskItemProps) {
  return (
    <TraceLine {...props}>
      <TraceTitle>{children}</TraceTitle>
    </TraceLine>
  );
}

export type TaskProps = Omit<
  ComponentProps<typeof TraceCollapsible>,
  "open" | "defaultOpen" | "onOpenChange"
> & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function Task({
  className,
  open,
  defaultOpen = true,
  onOpenChange,
  ...props
}: TaskProps) {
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
    <Trace className={className}>
      <TraceCollapsible
        open={isOpen}
        onOpenChange={handleOpenChange}
        {...props}
      />
    </Trace>
  );
}

export type TaskTriggerProps = ComponentProps<typeof TraceCollapsibleTrigger> & {
  title: string;
};

export function TaskTrigger({ children, title, ...props }: TaskTriggerProps) {
  return (
    <TraceCollapsibleTrigger {...props}>
      {children ?? (
        <TraceLine>
          <TraceTitle>{title}</TraceTitle>
        </TraceLine>
      )}
    </TraceCollapsibleTrigger>
  );
}

export type TaskContentProps = ComponentProps<typeof TraceCollapsibleContent>;

export function TaskContent({ children, ...props }: TaskContentProps) {
  return (
    <TraceCollapsibleContent {...props}>
      <Trace>{children}</Trace>
    </TraceCollapsibleContent>
  );
}
