"use client";

import type { FileIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { useControllableState } from "@radix-ui/react-use-controllable-state";
import {
  CheckIcon,
  CopyIcon,
  FileInputIcon,
  FileMinusIcon,
  FilePenIcon,
  FilePlusIcon,
  GitCommitHorizontalIcon,
} from "lucide-react";
import {
  Children,
  isValidElement,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Avatar, AvatarFallback } from "~/components/ui/avatar";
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

export type CommitProps = Omit<
  ComponentProps<typeof TraceCollapsible>,
  "open" | "defaultOpen" | "onOpenChange"
> & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function Commit({
  className,
  open,
  defaultOpen = false,
  onOpenChange,
  children,
  ...props
}: CommitProps) {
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
      >
        {children}
      </TraceCollapsible>
    </Trace>
  );
}

export type CommitHeaderProps = ComponentProps<typeof TraceCollapsibleTrigger>;

function isHeaderAction(child: ReactNode) {
  return (
    isValidElement(child)
    && (child.type === CommitActions || child.type === CommitCopyButton)
  );
}

export function CommitHeader({ children, ...props }: CommitHeaderProps) {
  // A button cannot sit inside the trigger, so actions render next to it.
  // eslint-disable-next-line react/no-children-to-array
  const items = Children.toArray(children);
  const actions = items.filter(isHeaderAction);

  const trigger = (
    <TraceCollapsibleTrigger {...props}>
      <TraceLine>
        <TraceIcon>
          <GitCommitHorizontalIcon />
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
}

export type CommitHashProps = ComponentProps<"span">;

export function CommitHash({ className, ...props }: CommitHashProps) {
  return <span className={cn("font-mono", className)} {...props} />;
}

export type CommitMessageProps = ComponentProps<typeof TraceTitle>;

export function CommitMessage(props: CommitMessageProps) {
  return <TraceTitle {...props} />;
}

export type CommitMetadataProps = ComponentProps<typeof TraceDescription>;

export function CommitMetadata({ className, ...props }: CommitMetadataProps) {
  return (
    <TraceDescription
      className={cn("flex items-center gap-1.5", className)}
      {...props}
    />
  );
}

export type CommitSeparatorProps = ComponentProps<"span">;

export function CommitSeparator({ children, ...props }: CommitSeparatorProps) {
  return (
    <span aria-hidden="true" {...props}>
      {children ?? "•"}
    </span>
  );
}

export type CommitInfoProps = ComponentProps<"span">;

export function CommitInfo({ className, ...props }: CommitInfoProps) {
  return (
    <span
      className={cn("flex min-w-0 items-center gap-2", className)}
      {...props}
    />
  );
}

export type CommitAuthorProps = ComponentProps<"span">;

export function CommitAuthor({ className, ...props }: CommitAuthorProps) {
  return (
    <span className={cn("flex shrink-0 items-center", className)} {...props} />
  );
}

export type CommitAuthorAvatarProps = ComponentProps<typeof Avatar> & {
  initials: string;
};

export function CommitAuthorAvatar({
  initials,
  ...props
}: CommitAuthorAvatarProps) {
  return (
    <Avatar size="sm" {...props}>
      <AvatarFallback>{initials}</AvatarFallback>
    </Avatar>
  );
}

export type CommitTimestampProps = ComponentProps<"time"> & {
  date: Date;
};

const relativeTimeFormat = new Intl.RelativeTimeFormat("en", {
  numeric: "auto",
});

function formatRelativeDate(date: Date) {
  const days = Math.round(
    (date.getTime() - Date.now()) / (1000 * 60 * 60 * 24),
  );
  return relativeTimeFormat.format(days, "day");
}

export function CommitTimestamp({
  date,
  children,
  ...props
}: CommitTimestampProps) {
  const [formatted, setFormatted] = useState("");

  const updateFormatted = useCallback(() => {
    setFormatted(formatRelativeDate(date));
  }, [date]);

  useEffect(() => {
    // eslint-disable-next-line react/set-state-in-effect
    updateFormatted();
  }, [updateFormatted]);

  return (
    <time dateTime={date.toISOString()} {...props}>
      {children ?? formatted}
    </time>
  );
}

export type CommitActionsProps = ComponentProps<"div">;

export function CommitActions({ className, ...props }: CommitActionsProps) {
  return (
    <div
      className={cn("flex shrink-0 items-center gap-1", className)}
      role="group"
      {...props}
    />
  );
}

export type CommitCopyButtonProps = ComponentProps<typeof Button> & {
  hash: string;
  onCopy?: () => void;
  onError?: (error: Error) => void;
  timeout?: number;
};

export function CommitCopyButton({
  hash,
  onCopy,
  onError,
  timeout = 2000,
  children,
  ...props
}: CommitCopyButtonProps) {
  const [isCopied, setIsCopied] = useState(false);
  const timeoutRef = useRef<number>(0);

  const copyToClipboard = useCallback(async () => {
    if (isCopied) {
      return;
    }

    try {
      await navigator.clipboard.writeText(hash);
    } catch (error) {
      if (!onError) {
        throw error;
      }
      onError(error as Error);
      return;
    }

    setIsCopied(true);
    onCopy?.();
    timeoutRef.current = window.setTimeout(setIsCopied, timeout, false);
  }, [hash, isCopied, onCopy, onError, timeout]);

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
        aria-label={isCopied ? "Copied" : "Copy commit hash"}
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

export type CommitContentProps = ComponentProps<typeof TraceCollapsibleContent>;

export function CommitContent(props: CommitContentProps) {
  return <TraceCollapsibleContent {...props} />;
}

export type CommitFilesProps = ComponentProps<typeof Trace>;

export function CommitFiles(props: CommitFilesProps) {
  return <Trace {...props} />;
}

export type CommitFileProps = ComponentProps<typeof TraceLine>;

export function CommitFile(props: CommitFileProps) {
  return <TraceLine {...props} />;
}

export type CommitFileInfoProps = ComponentProps<"span">;

export function CommitFileInfo({ className, ...props }: CommitFileInfoProps) {
  return (
    <span
      className={cn("flex min-w-0 items-center gap-2", className)}
      {...props}
    />
  );
}

const fileStatusIcons = {
  added: FilePlusIcon,
  deleted: FileMinusIcon,
  modified: FilePenIcon,
  renamed: FileInputIcon,
};

const fileStatusLabels = {
  added: "Added",
  deleted: "Deleted",
  modified: "Edited",
  renamed: "Renamed",
};

export type CommitFileStatusProps = ComponentProps<typeof TraceIcon> & {
  status: "added" | "modified" | "deleted" | "renamed";
};

export function CommitFileStatus({
  status,
  children,
  ...props
}: CommitFileStatusProps) {
  const Icon = fileStatusIcons[status];

  return (
    <>
      <TraceIcon {...props}>{children ?? <Icon />}</TraceIcon>
      <span className="sr-only">{fileStatusLabels[status]}</span>
    </>
  );
}

export type CommitFileIconProps = ComponentProps<typeof FileIcon>;

export function CommitFileIcon(_props: CommitFileIconProps) {
  return null;
}

export type CommitFilePathProps = ComponentProps<typeof TraceTitle>;

export function CommitFilePath(props: CommitFilePathProps) {
  return <TraceTitle {...props} />;
}

export type CommitFileChangesProps = ComponentProps<typeof TraceDescription>;

export function CommitFileChanges({
  className,
  ...props
}: CommitFileChangesProps) {
  return (
    <TraceDescription
      className={cn("flex items-center gap-1 font-mono", className)}
      {...props}
    />
  );
}

export type CommitFileAdditionsProps = ComponentProps<"span"> & {
  count: number;
};

export function CommitFileAdditions({
  count,
  children,
  ...props
}: CommitFileAdditionsProps) {
  if (count <= 0) {
    return null;
  }

  return <span {...props}>{children ?? `+${count}`}</span>;
}

export type CommitFileDeletionsProps = ComponentProps<"span"> & {
  count: number;
};

export function CommitFileDeletions({
  count,
  children,
  ...props
}: CommitFileDeletionsProps) {
  if (count <= 0) {
    return null;
  }

  return <span {...props}>{children ?? `−${count}`}</span>;
}
