"use client";

import type { ComponentProps, ReactNode } from "react";
import NextImage from "next/image";
import { useId } from "react";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandInput,
} from "~/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { cn } from "~/lib/utils/index";

export type ModelSelectorProps = ComponentProps<typeof DropdownMenu>;

export function ModelSelector(props: ModelSelectorProps) {
  return <DropdownMenu {...props} />;
}

export type ModelSelectorTriggerProps = ComponentProps<
  typeof DropdownMenuTrigger
>;

export function ModelSelectorTrigger(props: ModelSelectorTriggerProps) {
  return <DropdownMenuTrigger asChild {...props} />;
}

export type ModelSelectorContentProps = Omit<
  ComponentProps<typeof DropdownMenuContent>,
  "title"
> & {
  title?: ReactNode;
};

export function ModelSelectorContent({
  className,
  children,
  title = "Model Selector",
  ...props
}: ModelSelectorContentProps) {
  const titleId = useId();

  return (
    <DropdownMenuContent
      aria-labelledby={titleId}
      className={cn("w-48", className)}
      {...props}
    >
      <span className="sr-only" id={titleId}>
        {title}
      </span>
      {children}
    </DropdownMenuContent>
  );
}

export type ModelSelectorDialogProps = ComponentProps<typeof CommandDialog>;

export function ModelSelectorDialog({
  children,
  ...props
}: ModelSelectorDialogProps) {
  return (
    <CommandDialog {...props}>
      <Command>{children}</Command>
    </CommandDialog>
  );
}

export type ModelSelectorInputProps = ComponentProps<typeof CommandInput>;

export function ModelSelectorInput(props: ModelSelectorInputProps) {
  return <CommandInput {...props} />;
}

export type ModelSelectorListProps = ComponentProps<
  typeof DropdownMenuRadioGroup
>;

export function ModelSelectorList(props: ModelSelectorListProps) {
  return <DropdownMenuRadioGroup {...props} />;
}

export type ModelSelectorEmptyProps = ComponentProps<typeof CommandEmpty>;

export function ModelSelectorEmpty(props: ModelSelectorEmptyProps) {
  return <CommandEmpty {...props} />;
}

export type ModelSelectorGroupProps = ComponentProps<
  typeof DropdownMenuGroup
> & {
  heading?: ReactNode;
};

export function ModelSelectorGroup({
  heading,
  children,
  ...props
}: ModelSelectorGroupProps) {
  const headingId = useId();

  return (
    <DropdownMenuGroup
      aria-labelledby={heading ? headingId : undefined}
      {...props}
    >
      {heading && (
        <DropdownMenuLabel id={headingId}>{heading}</DropdownMenuLabel>
      )}
      {children}
    </DropdownMenuGroup>
  );
}

export type ModelSelectorItemProps = ComponentProps<
  typeof DropdownMenuRadioItem
>;

export function ModelSelectorItem(props: ModelSelectorItemProps) {
  return <DropdownMenuRadioItem {...props} />;
}

export type ModelSelectorShortcutProps = ComponentProps<
  typeof DropdownMenuShortcut
>;

export function ModelSelectorShortcut(props: ModelSelectorShortcutProps) {
  return <DropdownMenuShortcut {...props} />;
}

export type ModelSelectorSeparatorProps = ComponentProps<
  typeof DropdownMenuSeparator
>;

export function ModelSelectorSeparator(props: ModelSelectorSeparatorProps) {
  return <DropdownMenuSeparator {...props} />;
}

export type ModelSelectorLogoProps = Omit<
  ComponentProps<"img">,
  "src" | "alt"
> & {
  provider:
    | "moonshotai-cn"
    | "lucidquery"
    | "moonshotai"
    | "zai-coding-plan"
    | "alibaba"
    | "xai"
    | "vultr"
    | "nvidia"
    | "upstage"
    | "groq"
    | "github-copilot"
    | "mistral"
    | "vercel"
    | "nebius"
    | "deepseek"
    | "alibaba-cn"
    | "google-vertex-anthropic"
    | "venice"
    | "chutes"
    | "cortecs"
    | "github-models"
    | "togetherai"
    | "azure"
    | "baseten"
    | "huggingface"
    | "opencode"
    | "fastrouter"
    | "google"
    | "google-vertex"
    | "cloudflare-workers-ai"
    | "inception"
    | "wandb"
    | "openai"
    | "zhipuai-coding-plan"
    | "perplexity"
    | "openrouter"
    | "zenmux"
    | "v0"
    | "iflowcn"
    | "synthetic"
    | "deepinfra"
    | "zhipuai"
    | "submodel"
    | "zai"
    | "inference"
    | "requesty"
    | "morph"
    | "lmstudio"
    | "anthropic"
    | "aihubmix"
    | "fireworks-ai"
    | "modelscope"
    | "llama"
    | "scaleway"
    | "amazon-bedrock"
    | "cerebras"
    // oxlint-disable-next-line typescript-eslint(ban-types) -- intentional pattern for autocomplete-friendly string union
    | (string & {});
};

export function ModelSelectorLogo({
  provider,
  className,
  ...props
}: ModelSelectorLogoProps) {
  return (
    <NextImage
      {...props}
      alt={`${provider} logo`}
      className={cn("size-3 dark:invert", className)}
      height={12}
      src={`https://models.dev/logos/${provider}.svg`}
      unoptimized
      width={12}
    />
  );
}

export type ModelSelectorLogoGroupProps = ComponentProps<"div">;

export function ModelSelectorLogoGroup({
  className,
  ...props
}: ModelSelectorLogoGroupProps) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center -space-x-1 [&>img]:rounded-full [&>img]:bg-background [&>img]:p-px [&>img]:ring-1 dark:[&>img]:bg-foreground",
        className,
      )}
      {...props}
    />
  );
}

export type ModelSelectorNameProps = ComponentProps<"span">;

export function ModelSelectorName({
  className,
  ...props
}: ModelSelectorNameProps) {
  return <span className={cn("flex-1 truncate text-left", className)} {...props} />;
}
