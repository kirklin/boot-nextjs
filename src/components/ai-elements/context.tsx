"use client";

import type { LanguageModelUsage } from "ai";
import type { ComponentProps } from "react";
import { createContext, use, useMemo } from "react";
import { getUsage } from "tokenlens";
import { Button } from "~/components/ui/button";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "~/components/ui/hover-card";
import { Progress } from "~/components/ui/progress";
import { cn } from "~/lib/utils/index";

const PERCENT_MAX = 100;

type ModelId = string;

interface ContextSchema {
  usedTokens: number;
  maxTokens: number;
  usage?: LanguageModelUsage;
  modelId?: ModelId;
}

const ContextContext = createContext<ContextSchema | null>(null);

function useContextValue() {
  const context = use(ContextContext);

  if (!context) {
    throw new Error("Context components must be used within Context");
  }

  return context;
}

function getUsedPercent(usedTokens: number, maxTokens: number) {
  return Math.round((usedTokens / maxTokens) * PERCENT_MAX);
}

export type ContextProps = ComponentProps<typeof HoverCard> & ContextSchema;

export function Context({
  usedTokens,
  maxTokens,
  usage,
  modelId,
  ...props
}: ContextProps) {
  const contextValue = useMemo(
    () => ({ maxTokens, modelId, usage, usedTokens }),
    [maxTokens, modelId, usage, usedTokens],
  );

  return (
    <ContextContext value={contextValue}>
      <HoverCard closeDelay={100} openDelay={10} {...props} />
    </ContextContext>
  );
}

export type ContextTriggerProps = ComponentProps<typeof Button>;

export function ContextTrigger({ children, ...props }: ContextTriggerProps) {
  const { usedTokens, maxTokens } = useContextValue();

  return (
    <HoverCardTrigger asChild>
      {children ?? (
        <Button size="sm" type="button" variant="outline" {...props}>
          {`${getUsedPercent(usedTokens, maxTokens)}% context`}
        </Button>
      )}
    </HoverCardTrigger>
  );
}

export type ContextContentProps = ComponentProps<typeof HoverCardContent>;

export function ContextContent({
  className,
  ...props
}: ContextContentProps) {
  return (
    <HoverCardContent
      className={cn("min-w-60 divide-y overflow-hidden p-0", className)}
      {...props}
    />
  );
}

export type ContextContentHeaderProps = ComponentProps<"div">;

export function ContextContentHeader({
  children,
  className,
  ...props
}: ContextContentHeaderProps) {
  const { usedTokens, maxTokens } = useContextValue();
  const compact = new Intl.NumberFormat("en-US", { notation: "compact" });

  return (
    <div className={cn("flex w-full flex-col gap-3 p-3", className)} {...props}>
      {children ?? (
        <>
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium">Context</span>
            <span className="text-muted-foreground">
              {`${compact.format(usedTokens)} / ${compact.format(maxTokens)}`}
            </span>
          </div>
          <Progress
            aria-label="Context used"
            value={getUsedPercent(usedTokens, maxTokens)}
          />
        </>
      )}
    </div>
  );
}

export type ContextContentBodyProps = ComponentProps<"div">;

export function ContextContentBody({
  children,
  className,
  ...props
}: ContextContentBodyProps) {
  return (
    <div className={cn("w-full p-3", className)} {...props}>
      {children}
    </div>
  );
}

export type ContextContentFooterProps = ComponentProps<"div">;

export function ContextContentFooter({
  children,
  className,
  ...props
}: ContextContentFooterProps) {
  const { modelId, usage } = useContextValue();
  const costUSD = modelId
    ? getUsage({
      modelId,
      usage: {
        input: usage?.inputTokens ?? 0,
        output: usage?.outputTokens ?? 0,
      },
    }).costUSD?.totalUSD
    : undefined;
  const totalCost = new Intl.NumberFormat("en-US", {
    currency: "USD",
    style: "currency",
  }).format(costUSD ?? 0);

  return (
    <div
      className={cn(
        "flex w-full items-center justify-between gap-3 bg-secondary p-3 text-xs",
        className,
      )}
      {...props}
    >
      {children ?? (
        <>
          <span className="text-muted-foreground">Total cost</span>
          <span>{totalCost}</span>
        </>
      )}
    </div>
  );
}

function TokensWithCost({
  tokens,
  costText,
}: {
  tokens?: number;
  costText?: string;
}) {
  return (
    <span>
      {tokens === undefined
        ? "—"
        : new Intl.NumberFormat("en-US", {
            notation: "compact",
          }).format(tokens)}
      {costText
        ? (
            <span className="ml-2 text-muted-foreground">{`• ${costText}`}</span>
          )
        : null}
    </span>
  );
}

export type ContextInputUsageProps = ComponentProps<"div">;

export function ContextInputUsage({
  className,
  children,
  ...props
}: ContextInputUsageProps) {
  const { usage, modelId } = useContextValue();
  const inputTokens = usage?.inputTokens ?? 0;

  if (children) {
    return children;
  }

  if (!inputTokens) {
    return null;
  }

  const inputCost = modelId
    ? getUsage({
      modelId,
      usage: { input: inputTokens, output: 0 },
    }).costUSD?.totalUSD
    : undefined;
  const inputCostText = new Intl.NumberFormat("en-US", {
    currency: "USD",
    style: "currency",
  }).format(inputCost ?? 0);

  return (
    <div
      className={cn("flex items-center justify-between text-xs", className)}
      {...props}
    >
      <span className="text-muted-foreground">Input</span>
      <TokensWithCost costText={inputCostText} tokens={inputTokens} />
    </div>
  );
}

export type ContextOutputUsageProps = ComponentProps<"div">;

export function ContextOutputUsage({
  className,
  children,
  ...props
}: ContextOutputUsageProps) {
  const { usage, modelId } = useContextValue();
  const outputTokens = usage?.outputTokens ?? 0;

  if (children) {
    return children;
  }

  if (!outputTokens) {
    return null;
  }

  const outputCost = modelId
    ? getUsage({
      modelId,
      usage: { input: 0, output: outputTokens },
    }).costUSD?.totalUSD
    : undefined;
  const outputCostText = new Intl.NumberFormat("en-US", {
    currency: "USD",
    style: "currency",
  }).format(outputCost ?? 0);

  return (
    <div
      className={cn("flex items-center justify-between text-xs", className)}
      {...props}
    >
      <span className="text-muted-foreground">Output</span>
      <TokensWithCost costText={outputCostText} tokens={outputTokens} />
    </div>
  );
}

export type ContextReasoningUsageProps = ComponentProps<"div">;

export function ContextReasoningUsage({
  className,
  children,
  ...props
}: ContextReasoningUsageProps) {
  const { usage, modelId } = useContextValue();
  const reasoningTokens = usage?.outputTokenDetails?.reasoningTokens ?? 0;

  if (children) {
    return children;
  }

  if (!reasoningTokens) {
    return null;
  }

  const reasoningCost = modelId
    ? getUsage({
      modelId,
      usage: { reasoningTokens },
    }).costUSD?.totalUSD
    : undefined;
  const reasoningCostText = new Intl.NumberFormat("en-US", {
    currency: "USD",
    style: "currency",
  }).format(reasoningCost ?? 0);

  return (
    <div
      className={cn("flex items-center justify-between text-xs", className)}
      {...props}
    >
      <span className="text-muted-foreground">Reasoning</span>
      <TokensWithCost costText={reasoningCostText} tokens={reasoningTokens} />
    </div>
  );
}

export type ContextCacheUsageProps = ComponentProps<"div">;

export function ContextCacheUsage({
  className,
  children,
  ...props
}: ContextCacheUsageProps) {
  const { usage, modelId } = useContextValue();
  const cacheTokens = usage?.inputTokenDetails?.cacheReadTokens ?? 0;

  if (children) {
    return children;
  }

  if (!cacheTokens) {
    return null;
  }

  const cacheCost = modelId
    ? getUsage({
      modelId,
      usage: { cacheReads: cacheTokens, input: 0, output: 0 },
    }).costUSD?.totalUSD
    : undefined;
  const cacheCostText = new Intl.NumberFormat("en-US", {
    currency: "USD",
    style: "currency",
  }).format(cacheCost ?? 0);

  return (
    <div
      className={cn("flex items-center justify-between text-xs", className)}
      {...props}
    >
      <span className="text-muted-foreground">Cache</span>
      <TokensWithCost costText={cacheCostText} tokens={cacheTokens} />
    </div>
  );
}
