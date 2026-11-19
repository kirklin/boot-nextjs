"use client";

import type { ComponentProps, ReactNode } from "react";
import { useControllableState } from "@radix-ui/react-use-controllable-state";
import { CircleCheckIcon, CircleIcon, PaperclipIcon } from "lucide-react";
import { useCallback } from "react";
import { Button } from "~/components/ui/button";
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

export interface QueueMessagePart {
  type: string;
  text?: string;
  url?: string;
  filename?: string;
  mediaType?: string;
}

export interface QueueMessage {
  id: string;
  parts: QueueMessagePart[];
}

export interface QueueTodo {
  id: string;
  title: string;
  description?: string;
  status?: "pending" | "completed";
}

export type QueueItemProps = ComponentProps<typeof TraceLine>;

export function QueueItem({ className, ...props }: QueueItemProps) {
  return <TraceLine className={cn("group", className)} {...props} />;
}

export type QueueItemIndicatorProps = ComponentProps<typeof TraceIcon> & {
  completed?: boolean;
};

export function QueueItemIndicator({
  completed = false,
  children,
  ...props
}: QueueItemIndicatorProps) {
  return (
    <TraceIcon {...props}>
      {children ?? (completed ? <CircleCheckIcon /> : <CircleIcon />)}
    </TraceIcon>
  );
}

export type QueueItemContentProps = ComponentProps<typeof TraceTitle> & {
  completed?: boolean;
};

export function QueueItemContent({
  completed = false,
  className,
  ...props
}: QueueItemContentProps) {
  return (
    <TraceTitle
      className={cn(completed && "line-through", className)}
      {...props}
    />
  );
}

export type QueueItemDescriptionProps = ComponentProps<
  typeof TraceDescription
> & {
  completed?: boolean;
};

export function QueueItemDescription({
  completed = false,
  className,
  ...props
}: QueueItemDescriptionProps) {
  return (
    <TraceDescription
      className={cn(completed && "line-through", className)}
      {...props}
    />
  );
}

export type QueueItemActionsProps = ComponentProps<"div">;

export function QueueItemActions({
  className,
  ...props
}: QueueItemActionsProps) {
  return <div className={cn("flex gap-1", className)} {...props} />;
}

export type QueueItemActionProps = Omit<
  ComponentProps<typeof Button>,
  "variant" | "size"
>;

export function QueueItemAction({
  className,
  ...props
}: QueueItemActionProps) {
  return (
    <Button
      className={cn(
        "size-auto rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-muted-foreground/10 hover:text-foreground group-hover:opacity-100",
        className,
      )}
      size="icon"
      type="button"
      variant="ghost"
      {...props}
    />
  );
}

export type QueueItemAttachmentProps = ComponentProps<"div">;

export function QueueItemAttachment({
  className,
  ...props
}: QueueItemAttachmentProps) {
  return <div className={cn("mt-1 flex flex-wrap gap-2", className)} {...props} />;
}

export type QueueItemImageProps = ComponentProps<"img">;

export function QueueItemImage({
  className,
  ...props
}: QueueItemImageProps) {
  return (
    // eslint-disable-next-line next/no-img-element
    <img
      alt=""
      className={cn("h-8 w-8 rounded border object-cover", className)}
      height={32}
      width={32}
      {...props}
    />
  );
}

export type QueueItemFileProps = ComponentProps<"span">;

export function QueueItemFile({
  children,
  className,
  ...props
}: QueueItemFileProps) {
  return (
    <span
      className={cn(
        "flex items-center gap-1 rounded border bg-muted px-2 py-1 text-xs",
        className,
      )}
      {...props}
    >
      <PaperclipIcon size={12} />
      <span className="max-w-[100px] truncate">{children}</span>
    </span>
  );
}

export type QueueListProps = ComponentProps<typeof Trace>;

export function QueueList(props: QueueListProps) {
  return <Trace {...props} />;
}

export type QueueSectionProps = Omit<
  ComponentProps<typeof TraceCollapsible>,
  "open" | "defaultOpen" | "onOpenChange"
> & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function QueueSection({
  open,
  defaultOpen = true,
  onOpenChange,
  ...props
}: QueueSectionProps) {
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
    <TraceCollapsible
      open={isOpen}
      onOpenChange={handleOpenChange}
      {...props}
    />
  );
}

export type QueueSectionTriggerProps = ComponentProps<
  typeof TraceCollapsibleTrigger
>;

export function QueueSectionTrigger(props: QueueSectionTriggerProps) {
  return <TraceCollapsibleTrigger {...props} />;
}

export type QueueSectionLabelProps = ComponentProps<typeof TraceLine> & {
  count?: number;
  label: string;
  icon?: ReactNode;
};

export function QueueSectionLabel({
  count,
  label,
  icon,
  ...props
}: QueueSectionLabelProps) {
  return (
    <TraceLine {...props}>
      {icon && <TraceIcon>{icon}</TraceIcon>}
      <TraceTitle>
        {count === undefined ? label : `${count} ${label}`}
      </TraceTitle>
    </TraceLine>
  );
}

export type QueueSectionContentProps = ComponentProps<
  typeof TraceCollapsibleContent
>;

export function QueueSectionContent(props: QueueSectionContentProps) {
  return <TraceCollapsibleContent {...props} />;
}

export type QueueProps = ComponentProps<typeof Trace>;

export function Queue(props: QueueProps) {
  return <Trace {...props} />;
}
