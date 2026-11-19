"use client";

import type { ToolUIPart } from "ai";
import type { ComponentProps, ReactNode } from "react";
import { createContext, use } from "react";
import { Button } from "~/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemTitle,
} from "~/components/ui/item";

type ToolUIPartApproval
  = | {
    id: string;
    approved?: never;
    reason?: never;
  }
  | {
    id: string;
    approved: boolean;
    reason?: string;
  }
  | {
    id: string;
    approved: true;
    reason?: string;
  }
  | {
    id: string;
    approved: true;
    reason?: string;
  }
  | {
    id: string;
    approved: false;
    reason?: string;
  }
  | undefined;

interface ConfirmationContextValue {
  approval: ToolUIPartApproval;
  state: ToolUIPart["state"];
}

const ConfirmationContext = createContext<ConfirmationContextValue | null>(
  null,
);

function useConfirmation() {
  const context = use(ConfirmationContext);

  if (!context) {
    throw new Error("Confirmation components must be used within Confirmation");
  }

  return context;
}

export type ConfirmationProps = ComponentProps<typeof Item> & {
  approval?: ToolUIPartApproval;
  state: ToolUIPart["state"];
};

export function Confirmation({
  approval,
  state,
  ...props
}: ConfirmationProps) {
  if (!approval || state === "input-streaming" || state === "input-available") {
    return null;
  }

  return (
    <ConfirmationContext value={{ approval, state }}>
      <Item size="sm" variant="outline" {...props} />
    </ConfirmationContext>
  );
}

export type ConfirmationTitleProps = ComponentProps<typeof ItemContent>;

export function ConfirmationTitle({
  children,
  ...props
}: ConfirmationTitleProps) {
  return (
    <ItemContent {...props}>
      <ItemTitle>{children}</ItemTitle>
    </ItemContent>
  );
}

export interface ConfirmationRequestProps {
  children?: ReactNode;
}

export function ConfirmationRequest({ children }: ConfirmationRequestProps) {
  const { state } = useConfirmation();

  // Only show when approval is requested
  if (state !== "approval-requested") {
    return null;
  }

  return children;
}

export interface ConfirmationAcceptedProps {
  children?: ReactNode;
}

export function ConfirmationAccepted({
  children,
}: ConfirmationAcceptedProps) {
  const { approval, state } = useConfirmation();

  // Only show when approved and in response states
  if (
    !approval?.approved
    || (state !== "approval-responded"
      && state !== "output-denied"
      && state !== "output-available")
  ) {
    return null;
  }

  return children;
}

export interface ConfirmationRejectedProps {
  children?: ReactNode;
}

export function ConfirmationRejected({
  children,
}: ConfirmationRejectedProps) {
  const { approval, state } = useConfirmation();

  // Only show when rejected and in response states
  if (
    approval?.approved !== false
    || (state !== "approval-responded"
      && state !== "output-denied"
      && state !== "output-available")
  ) {
    return null;
  }

  return children;
}

export type ConfirmationActionsProps = ComponentProps<typeof ItemActions>;

export function ConfirmationActions(props: ConfirmationActionsProps) {
  const { state } = useConfirmation();

  // Only show when approval is requested
  if (state !== "approval-requested") {
    return null;
  }

  return <ItemActions {...props} />;
}

export type ConfirmationActionProps = ComponentProps<typeof Button>;

export function ConfirmationAction(props: ConfirmationActionProps) {
  return <Button size="sm" type="button" {...props} />;
}
