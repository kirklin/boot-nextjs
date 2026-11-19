"use client";

import type { LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { useControllableState } from "@radix-ui/react-use-controllable-state";
import { BrainIcon, DotIcon } from "lucide-react";
import { memo, useCallback } from "react";
import { Badge } from "~/components/ui/badge";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "~/components/ui/trace";
import { cn } from "~/lib/utils/index";

export type ChainOfThoughtProps = Omit<
  ComponentProps<typeof TraceCollapsible>,
  "open" | "defaultOpen" | "onOpenChange"
> & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export const ChainOfThought = memo(
  ({
    className,
    open,
    defaultOpen = false,
    onOpenChange,
    children,
    ...props
  }: ChainOfThoughtProps) => {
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
        >
          {children}
        </TraceCollapsible>
      </Trace>
    );
  },
);

export type ChainOfThoughtHeaderProps = ComponentProps<
  typeof TraceCollapsibleTrigger
>;

export const ChainOfThoughtHeader = memo(
  ({ children, ...props }: ChainOfThoughtHeaderProps) => (
    <TraceCollapsibleTrigger {...props}>
      <TraceLine>
        <TraceIcon>
          <BrainIcon />
        </TraceIcon>
        <TraceTitle>{children ?? "Chain of Thought"}</TraceTitle>
      </TraceLine>
    </TraceCollapsibleTrigger>
  ),
);

export type ChainOfThoughtStepProps = Omit<
  ComponentProps<typeof TraceLine>,
  "status"
> & {
  icon?: LucideIcon;
  label: ReactNode;
  description?: ReactNode;
  status?: "complete" | "active" | "pending";
};

const stepLineStatus = {
  active: "running",
  complete: undefined,
  pending: "pending",
} as const;

export const ChainOfThoughtStep = memo(
  ({
    icon: Icon = DotIcon,
    label,
    description,
    status = "complete",
    children,
    ...props
  }: ChainOfThoughtStepProps) => {
    const line = (
      <TraceLine status={stepLineStatus[status]} {...props}>
        <TraceIcon>
          <Icon />
        </TraceIcon>
        <TraceTitle>{label}</TraceTitle>
        {description && <TraceDescription>{description}</TraceDescription>}
      </TraceLine>
    );

    if (!children) {
      return line;
    }

    return (
      <TraceCollapsible defaultOpen>
        <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
        <TraceCollapsibleContent>{children}</TraceCollapsibleContent>
      </TraceCollapsible>
    );
  },
);

export type ChainOfThoughtSearchResultsProps = ComponentProps<"div">;

export const ChainOfThoughtSearchResults = memo(
  ({ className, ...props }: ChainOfThoughtSearchResultsProps) => (
    <div className={cn("flex flex-wrap gap-1.5", className)} {...props} />
  ),
);

export type ChainOfThoughtSearchResultProps = ComponentProps<typeof Badge>;

export const ChainOfThoughtSearchResult = memo(
  (props: ChainOfThoughtSearchResultProps) => (
    <Badge variant="secondary" {...props} />
  ),
);

export type ChainOfThoughtContentProps = ComponentProps<
  typeof TraceCollapsibleContent
>;

export const ChainOfThoughtContent = memo(
  ({ children, ...props }: ChainOfThoughtContentProps) => (
    <TraceCollapsibleContent {...props}>
      <Trace>{children}</Trace>
    </TraceCollapsibleContent>
  ),
);

export type ChainOfThoughtImageProps = ComponentProps<"div"> & {
  caption?: string;
};

export const ChainOfThoughtImage = memo(
  ({ className, children, caption, ...props }: ChainOfThoughtImageProps) => (
    <div className={cn("mt-2 space-y-2", className)} {...props}>
      <div className="relative flex max-h-[22rem] items-center justify-center overflow-hidden rounded-lg bg-muted p-3">
        {children}
      </div>
      {caption && <p className="text-muted-foreground text-xs">{caption}</p>}
    </div>
  ),
);

ChainOfThought.displayName = "ChainOfThought";
ChainOfThoughtHeader.displayName = "ChainOfThoughtHeader";
ChainOfThoughtStep.displayName = "ChainOfThoughtStep";
ChainOfThoughtSearchResults.displayName = "ChainOfThoughtSearchResults";
ChainOfThoughtSearchResult.displayName = "ChainOfThoughtSearchResult";
ChainOfThoughtContent.displayName = "ChainOfThoughtContent";
ChainOfThoughtImage.displayName = "ChainOfThoughtImage";
