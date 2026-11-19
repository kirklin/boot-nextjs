"use client";

import type { FileUIPart, SourceDocumentUIPart } from "ai";
import type {
  ComponentProps,
  HTMLAttributes,
  MouseEvent,
  ReactNode,
} from "react";
import {
  FileTextIcon,
  GlobeIcon,
  ImageIcon,
  Music2Icon,
  PaperclipIcon,
  VideoIcon,
  XIcon,
} from "lucide-react";
import NextImage from "next/image";
import { createContext, use, useCallback, useMemo } from "react";
import {
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  Attachment as AttachmentRoot,
  AttachmentTitle,
} from "~/components/ui/attachment";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "~/components/ui/hover-card";
import { cn } from "~/lib/utils/index";

// ============================================================================
// Types
// ============================================================================

export type AttachmentData
  = | (FileUIPart & { id: string })
    | (SourceDocumentUIPart & { id: string });

export type AttachmentMediaCategory
  = | "image"
    | "video"
    | "audio"
    | "document"
    | "source"
    | "unknown";

export type AttachmentVariant = "grid" | "inline" | "list";

const mediaCategoryIcons: Record<AttachmentMediaCategory, typeof ImageIcon> = {
  audio: Music2Icon,
  document: FileTextIcon,
  image: ImageIcon,
  source: GlobeIcon,
  unknown: PaperclipIcon,
  video: VideoIcon,
};

// ============================================================================
// Utility Functions
// ============================================================================

// eslint-disable-next-line react-refresh/only-export-components
export function getMediaCategory(data: AttachmentData): AttachmentMediaCategory {
  if (data.type === "source-document") {
    return "source";
  }

  const mediaType = data.mediaType ?? "";

  if (mediaType.startsWith("image/")) {
    return "image";
  }
  if (mediaType.startsWith("video/")) {
    return "video";
  }
  if (mediaType.startsWith("audio/")) {
    return "audio";
  }
  if (mediaType.startsWith("application/") || mediaType.startsWith("text/")) {
    return "document";
  }

  return "unknown";
}

// eslint-disable-next-line react-refresh/only-export-components
export function getAttachmentLabel(data: AttachmentData): string {
  if (data.type === "source-document") {
    return data.title || data.filename || "Source";
  }

  const category = getMediaCategory(data);
  return data.filename || (category === "image" ? "Image" : "Attachment");
}

// ============================================================================
// Contexts
// ============================================================================

interface AttachmentsContextValue {
  variant: AttachmentVariant;
}

const AttachmentsContext = createContext<AttachmentsContextValue | null>(null);

interface AttachmentContextValue {
  data: AttachmentData;
  mediaCategory: AttachmentMediaCategory;
  onRemove?: () => void;
  variant: AttachmentVariant;
}

const AttachmentContext = createContext<AttachmentContextValue | null>(null);

// ============================================================================
// Hooks
// ============================================================================

// eslint-disable-next-line react-refresh/only-export-components
export function useAttachmentsContext() {
  return use(AttachmentsContext) ?? { variant: "grid" as const };
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAttachmentContext() {
  const ctx = use(AttachmentContext);
  if (!ctx) {
    throw new Error("Attachment components must be used within <Attachment>");
  }
  return ctx;
}

// ============================================================================
// Attachments - Container
// ============================================================================

export type AttachmentsProps = ComponentProps<"div"> & {
  variant?: AttachmentVariant;
};

export function Attachments({
  variant = "grid",
  className,
  ...props
}: AttachmentsProps) {
  const contextValue = useMemo(() => ({ variant }), [variant]);

  return (
    <AttachmentsContext value={contextValue}>
      {variant === "grid"
        ? <AttachmentGroup className={className} {...props} />
        : (
            <div
              className={cn(
                "flex gap-2",
                variant === "list" ? "flex-col" : "flex-wrap",
                className,
              )}
              {...props}
            />
          )}
    </AttachmentsContext>
  );
}

// ============================================================================
// Attachment - Item
// ============================================================================

export type AttachmentProps = ComponentProps<typeof AttachmentRoot> & {
  data: AttachmentData;
  onRemove?: () => void;
};

export function Attachment({
  data,
  onRemove,
  className,
  state = "done",
  ...props
}: AttachmentProps) {
  const { variant } = useAttachmentsContext();
  const mediaCategory = getMediaCategory(data);

  const contextValue = useMemo<AttachmentContextValue>(
    () => ({ data, mediaCategory, onRemove, variant }),
    [data, mediaCategory, onRemove, variant],
  );

  return (
    <AttachmentContext value={contextValue}>
      <AttachmentRoot
        className={cn(variant === "list" && "w-full", className)}
        orientation={variant === "grid" ? "vertical" : "horizontal"}
        size={variant === "inline" ? "sm" : "default"}
        state={state}
        {...props}
        // Wins over the open state that AttachmentHoverCardTrigger with asChild passes in.
        data-state={state}
      />
    </AttachmentContext>
  );
}

// ============================================================================
// AttachmentPreview - Media preview
// ============================================================================

export type AttachmentPreviewProps = ComponentProps<typeof AttachmentMedia> & {
  fallbackIcon?: ReactNode;
};

export function AttachmentPreview({
  fallbackIcon,
  ...props
}: AttachmentPreviewProps) {
  const { data, mediaCategory, variant } = useAttachmentContext();

  if (mediaCategory === "image" && data.type === "file" && data.url) {
    const imageSize = variant === "grid" ? 120 : 40;

    return (
      <AttachmentMedia variant="image" {...props}>
        <NextImage
          alt={data.filename || "Image"}
          height={imageSize}
          src={data.url}
          unoptimized
          width={imageSize}
        />
      </AttachmentMedia>
    );
  }

  if (mediaCategory === "video" && data.type === "file" && data.url) {
    return (
      <AttachmentMedia variant="image" {...props}>
        <video className="size-full object-cover" muted src={data.url} />
      </AttachmentMedia>
    );
  }

  const Icon = mediaCategoryIcons[mediaCategory];

  return (
    <AttachmentMedia {...props}>{fallbackIcon ?? <Icon />}</AttachmentMedia>
  );
}

// ============================================================================
// AttachmentInfo - Name and type display
// ============================================================================

export type AttachmentInfoProps = ComponentProps<typeof AttachmentContent> & {
  showMediaType?: boolean;
};

export function AttachmentInfo({
  showMediaType = false,
  ...props
}: AttachmentInfoProps) {
  const { data } = useAttachmentContext();

  return (
    <AttachmentContent {...props}>
      <AttachmentTitle>{getAttachmentLabel(data)}</AttachmentTitle>
      {showMediaType && data.mediaType && (
        <AttachmentDescription>{data.mediaType}</AttachmentDescription>
      )}
    </AttachmentContent>
  );
}

// ============================================================================
// AttachmentRemove - Remove button
// ============================================================================

export type AttachmentRemoveProps = ComponentProps<typeof AttachmentAction> & {
  label?: string;
};

export function AttachmentRemove({
  label,
  children,
  ...props
}: AttachmentRemoveProps) {
  const { data, onRemove } = useAttachmentContext();

  const handleClick = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      onRemove?.();
    },
    [onRemove],
  );

  if (!onRemove) {
    return null;
  }

  return (
    <AttachmentActions>
      <AttachmentAction
        aria-label={label ?? `Remove ${getAttachmentLabel(data)}`}
        onClick={handleClick}
        type="button"
        {...props}
      >
        {children ?? <XIcon />}
      </AttachmentAction>
    </AttachmentActions>
  );
}

// ============================================================================
// AttachmentHoverCard - Hover preview
// ============================================================================

export type AttachmentHoverCardProps = ComponentProps<typeof HoverCard>;

export function AttachmentHoverCard({
  openDelay = 0,
  closeDelay = 0,
  ...props
}: AttachmentHoverCardProps) {
  return <HoverCard closeDelay={closeDelay} openDelay={openDelay} {...props} />;
}

export type AttachmentHoverCardTriggerProps = ComponentProps<
  typeof HoverCardTrigger
>;

export function AttachmentHoverCardTrigger(props: AttachmentHoverCardTriggerProps) {
  return <HoverCardTrigger {...props} />;
}

export type AttachmentHoverCardContentProps = ComponentProps<
  typeof HoverCardContent
>;

export function AttachmentHoverCardContent({
  align = "start",
  className,
  ...props
}: AttachmentHoverCardContentProps) {
  return (
    <HoverCardContent
      align={align}
      className={cn("w-auto p-2", className)}
      {...props}
    />
  );
}

// ============================================================================
// AttachmentEmpty - Empty state
// ============================================================================

export type AttachmentEmptyProps = HTMLAttributes<HTMLDivElement>;

export function AttachmentEmpty({
  className,
  children,
  ...props
}: AttachmentEmptyProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-center p-4 text-muted-foreground text-sm",
        className,
      )}
      {...props}
    >
      {children ?? "No attachments"}
    </div>
  );
}
