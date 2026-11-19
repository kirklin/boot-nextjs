"use client";

import type {
  ComponentProps,
  HTMLAttributes,
  MouseEvent,
  ReactNode,
} from "react";
import { ChevronRightIcon, FileIcon, FolderIcon } from "lucide-react";
import {
  Children,
  createContext,
  isValidElement,
  use,
  useCallback,
  useMemo,
  useState,
} from "react";
import { Button } from "~/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import { cn } from "~/lib/utils/index";

interface FileTreeContextType {
  expandedPaths: Set<string>;
  togglePath: (path: string) => void;
  selectedPath?: string;
  onSelect?: (path: string) => void;
}

const FileTreeContext = createContext<FileTreeContextType | null>(null);

function useFileTree() {
  const context = use(FileTreeContext);
  if (!context) {
    throw new Error("FileTree components must be used within FileTree");
  }
  return context;
}

export type FileTreeProps = Omit<HTMLAttributes<HTMLDivElement>, "onSelect"> & {
  expanded?: Set<string>;
  defaultExpanded?: Set<string>;
  selectedPath?: string;
  onSelect?: (path: string) => void;
  onExpandedChange?: (expanded: Set<string>) => void;
};

export function FileTree({
  expanded: controlledExpanded,
  defaultExpanded = new Set(),
  selectedPath,
  onSelect,
  onExpandedChange,
  className,
  children,
  ...props
}: FileTreeProps) {
  const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);
  const expandedPaths = controlledExpanded ?? internalExpanded;

  const togglePath = useCallback(
    (path: string) => {
      const newExpanded = new Set(expandedPaths);
      if (newExpanded.has(path)) {
        newExpanded.delete(path);
      } else {
        newExpanded.add(path);
      }
      setInternalExpanded(newExpanded);
      onExpandedChange?.(newExpanded);
    },
    [expandedPaths, onExpandedChange],
  );

  const contextValue = useMemo(
    () => ({ expandedPaths, onSelect, selectedPath, togglePath }),
    [expandedPaths, onSelect, selectedPath, togglePath],
  );

  return (
    <FileTreeContext value={contextValue}>
      <div
        className={cn(
          "rounded-lg border bg-background font-mono text-sm",
          className,
        )}
        {...props}
      >
        <div className="flex flex-col p-2">{children}</div>
      </div>
    </FileTreeContext>
  );
}

export type FileTreeIconProps = HTMLAttributes<HTMLSpanElement>;

export function FileTreeIcon({
  className,
  children,
  ...props
}: FileTreeIconProps) {
  return (
    <span className={cn("shrink-0", className)} {...props}>
      {children}
    </span>
  );
}

export type FileTreeNameProps = HTMLAttributes<HTMLSpanElement>;

export function FileTreeName({
  className,
  children,
  ...props
}: FileTreeNameProps) {
  return (
    <span className={cn("truncate", className)} {...props}>
      {children}
    </span>
  );
}

export type FileTreeFolderProps = Omit<
  ComponentProps<typeof Collapsible>,
  "asChild" | "defaultOpen" | "onOpenChange" | "open"
> & {
  path: string;
  name: string;
};

export function FileTreeFolder({
  path,
  name,
  children,
  ...props
}: FileTreeFolderProps) {
  const { expandedPaths, togglePath, selectedPath, onSelect } = useFileTree();
  const isSelected = selectedPath === path;

  const handleOpenChange = useCallback(() => {
    togglePath(path);
  }, [togglePath, path]);

  const handleSelect = useCallback(() => {
    onSelect?.(path);
  }, [onSelect, path]);

  return (
    <Collapsible
      onOpenChange={handleOpenChange}
      open={expandedPaths.has(path)}
      {...props}
    >
      <CollapsibleTrigger asChild>
        <Button
          aria-current={isSelected ? "true" : undefined}
          className={cn(
            "w-full justify-start font-normal",
            isSelected
              ? "bg-accent text-accent-foreground aria-expanded:bg-accent aria-expanded:text-accent-foreground"
              : "aria-expanded:bg-transparent aria-expanded:hover:bg-muted dark:aria-expanded:hover:bg-muted/50",
          )}
          onClick={handleSelect}
          size="sm"
          variant="ghost"
        >
          <ChevronRightIcon className="transition-transform group-aria-expanded/button:rotate-90" />
          <FileTreeIcon>
            <FolderIcon />
          </FileTreeIcon>
          <FileTreeName>{name}</FileTreeName>
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="ml-4 flex flex-col">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}

export type FileTreeFileProps = ComponentProps<typeof Button> & {
  path: string;
  name: string;
  icon?: ReactNode;
};

function isFileTreeActions(child: ReactNode) {
  return isValidElement(child) && child.type === FileTreeActions;
}

export function FileTreeFile({
  path,
  name,
  icon,
  className,
  children,
  onClick,
  ...props
}: FileTreeFileProps) {
  const { selectedPath, onSelect } = useFileTree();
  const isSelected = selectedPath === path;
  // A button cannot sit inside the file button, so actions render next to it.
  // eslint-disable-next-line react/no-children-to-array
  const items = Children.toArray(children);
  const actions = items.filter(isFileTreeActions);
  const content = items.filter(child => !isFileTreeActions(child));

  const handleClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      onClick?.(event);
      onSelect?.(path);
    },
    [onClick, onSelect, path],
  );

  const button = (
    <Button
      aria-current={isSelected ? "true" : undefined}
      className={cn(
        "w-full justify-start font-normal",
        actions.length > 0 && "min-w-0 shrink",
        isSelected && "bg-accent text-accent-foreground",
        className,
      )}
      onClick={handleClick}
      size="sm"
      variant="ghost"
      {...props}
    >
      {content.length > 0
        ? content
        : (
            <>
              <FileTreeIcon>{icon ?? <FileIcon />}</FileTreeIcon>
              <FileTreeName>{name}</FileTreeName>
            </>
          )}
    </Button>
  );

  if (actions.length === 0) {
    return button;
  }

  return (
    <div className="flex items-center gap-1">
      {button}
      {actions}
    </div>
  );
}

export type FileTreeActionsProps = HTMLAttributes<HTMLDivElement>;

export function FileTreeActions({
  className,
  children,
  ...props
}: FileTreeActionsProps) {
  return (
    <div
      className={cn("ml-auto flex items-center gap-1", className)}
      role="group"
      {...props}
    >
      {children}
    </div>
  );
}
