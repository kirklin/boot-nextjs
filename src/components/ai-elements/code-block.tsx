"use client";

import type { ComponentProps, HTMLAttributes, ReactNode } from "react";
import type { BundledLanguage } from "shiki";
import { CheckIcon, CopyIcon } from "lucide-react";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "~/components/ui/button";
import {
  CodeBlockActions as CodeBlockActionsPrimitive,
  CodeBlockContent as CodeBlockContentPrimitive,
  CodeBlockHeader as CodeBlockHeaderPrimitive,
  CodeBlockLine,
  CodeBlock as CodeBlockPrimitive,
  CodeBlockTitle as CodeBlockTitlePrimitive,
} from "~/components/ui/code-block";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { useHighlightedCode } from "~/hooks/use-highlighted-code";
import { highlightCode as highlightLines } from "~/lib/highlighter";
import { cn } from "~/lib/utils/index";

interface CodeBlockContextType {
  code: string;
}

const CodeBlockContext = createContext<CodeBlockContextType>({
  code: "",
});

// Resolves to one React node per line, or null for a language that
// ~/lib/highlighter does not list.
// eslint-disable-next-line react-refresh/only-export-components
export async function highlightCode(
  code: string,
  language: BundledLanguage,
  callback?: (lines: ReactNode[]) => void,
) {
  const lines = await highlightLines(code, language);
  if (lines) {
    callback?.(lines);
  }
  return lines;
}

export function CodeBlockContainer({
  language,
  style,
  ...props
}: ComponentProps<typeof CodeBlockPrimitive> & { language: string }) {
  return (
    <CodeBlockPrimitive
      data-language={language}
      style={{
        containIntrinsicSize: "auto 200px",
        contentVisibility: "auto",
        ...style,
      }}
      {...props}
    />
  );
}

export function CodeBlockHeader(props: ComponentProps<typeof CodeBlockHeaderPrimitive>) {
  return <CodeBlockHeaderPrimitive {...props} />;
}

export function CodeBlockTitle(props: ComponentProps<typeof CodeBlockTitlePrimitive>) {
  return <CodeBlockTitlePrimitive {...props} />;
}

export function CodeBlockFilename({
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("font-mono", className)} {...props} />;
}

export function CodeBlockActions(props: ComponentProps<typeof CodeBlockActionsPrimitive>) {
  return <CodeBlockActionsPrimitive {...props} />;
}

export function CodeBlockContent({
  code,
  language,
  showLineNumbers = false,
  ...props
}: Omit<
  ComponentProps<typeof CodeBlockContentPrimitive>,
  "children" | "lineNumbers"
> & {
  code: string;
  language: BundledLanguage;
  showLineNumbers?: boolean;
}) {
  const lines = useHighlightedCode(code, language);

  return (
    <CodeBlockContentPrimitive lineNumbers={showLineNumbers} {...props}>
      {lines.map((line, index) => (
        // eslint-disable-next-line react/no-array-index-key
        <CodeBlockLine key={index}>{line}</CodeBlockLine>
      ))}
    </CodeBlockContentPrimitive>
  );
}

type CodeBlockProps = ComponentProps<typeof CodeBlockPrimitive> & {
  code: string;
  language: BundledLanguage;
  showLineNumbers?: boolean;
};

export function CodeBlock({
  code,
  language,
  showLineNumbers = false,
  children,
  ...props
}: CodeBlockProps) {
  const contextValue = useMemo(() => ({ code }), [code]);

  return (
    <CodeBlockContext value={contextValue}>
      <CodeBlockContainer language={language} {...props}>
        {children}
        <CodeBlockContent
          code={code}
          language={language}
          showLineNumbers={showLineNumbers}
        />
      </CodeBlockContainer>
    </CodeBlockContext>
  );
}

export type CodeBlockCopyButtonProps = ComponentProps<typeof Button> & {
  onCopy?: () => void;
  onError?: (error: Error) => void;
  timeout?: number;
};

export function CodeBlockCopyButton({
  onCopy,
  onError,
  timeout = 2000,
  children,
  ...props
}: CodeBlockCopyButtonProps) {
  const [isCopied, setIsCopied] = useState(false);
  const timeoutRef = useRef<number>(0);
  const { code } = use(CodeBlockContext);

  const copyToClipboard = useCallback(async () => {
    if (typeof window === "undefined" || !navigator?.clipboard?.writeText) {
      onError?.(new Error("Clipboard API not available"));
      return;
    }

    try {
      if (!isCopied) {
        await navigator.clipboard.writeText(code);
        setIsCopied(true);
        onCopy?.();
        timeoutRef.current = window.setTimeout(setIsCopied, timeout, false);
      }
    } catch (error) {
      onError?.(error as Error);
    }
  }, [code, onCopy, onError, timeout, isCopied]);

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
        aria-label={isCopied ? "Copied" : "Copy"}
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

export type CodeBlockLanguageSelectorProps = ComponentProps<typeof Select>;

export function CodeBlockLanguageSelector(props: CodeBlockLanguageSelectorProps) {
  return <Select {...props} />;
}

export type CodeBlockLanguageSelectorTriggerProps = ComponentProps<
  typeof SelectTrigger
>;

export function CodeBlockLanguageSelectorTrigger({
  className,
  ...props
}: CodeBlockLanguageSelectorTriggerProps) {
  return (
    <SelectTrigger
      className={cn(
        "h-7 border-none bg-transparent px-2 text-xs shadow-none",
        className,
      )}
      size="sm"
      {...props}
    />
  );
}

export type CodeBlockLanguageSelectorValueProps = ComponentProps<
  typeof SelectValue
>;

export function CodeBlockLanguageSelectorValue(props: CodeBlockLanguageSelectorValueProps) {
  return <SelectValue {...props} />;
}

export type CodeBlockLanguageSelectorContentProps = ComponentProps<
  typeof SelectContent
>;

export function CodeBlockLanguageSelectorContent({
  align = "end",
  ...props
}: CodeBlockLanguageSelectorContentProps) {
  return <SelectContent align={align} {...props} />;
}

export type CodeBlockLanguageSelectorItemProps = ComponentProps<
  typeof SelectItem
>;

export function CodeBlockLanguageSelectorItem(props: CodeBlockLanguageSelectorItemProps) {
  return <SelectItem {...props} />;
}
