"use client";

import type {
  ChangeEvent,
  ComponentProps,
  FormEvent,
  ReactNode,
} from "react";
import { useControllableState } from "@radix-ui/react-use-controllable-state";
import {
  createContext,
  use,
  useCallback,
  useMemo,
} from "react";
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "~/components/ui/questionnaire";

export interface QuestionValue {
  selectedValues: readonly string[];
  text: string;
}

export interface QuestionResponse {
  selectedValues: readonly string[];
  text?: string;
}

type SelectionMode = "multiple" | "single";

interface QuestionContextValue {
  disabled: boolean;
  selectedValues: readonly string[];
  setOptionSelected: (optionValue: string, selected: boolean) => void;
  setText: (text: string) => void;
  text: string;
}

const QuestionContext = createContext<QuestionContextValue | null>(null);

function useQuestion() {
  const context = use(QuestionContext);

  if (!context) {
    throw new Error("Question components must be used within Question");
  }

  return context;
}

export type QuestionProps = Omit<
  ComponentProps<typeof Questionnaire>,
  "defaultItem" | "item" | "items" | "onItemChange" | "onSubmit" | "shortcuts"
> & {
  defaultValue?: QuestionValue;
  disabled?: boolean;
  onSubmit?: (
    response: QuestionResponse,
    event: FormEvent<HTMLFormElement>,
  ) => void | Promise<void>;
  onValueChange?: (value: QuestionValue) => void;
  selectionMode?: SelectionMode;
  value?: QuestionValue;
};

const EMPTY_VALUE: QuestionValue = { selectedValues: [], text: "" };

const ITEM_NAME = "answer";

const ITEMS = [{ name: ITEM_NAME, required: true }] as const;

// A single-selection item holds one answer, so the option and the freeform
// answer replace each other.
function selectOption(current: QuestionValue, optionValue: string, selected: boolean, selectionMode: SelectionMode): QuestionValue {
  if (selectionMode === "single") {
    return { selectedValues: [optionValue], text: "" };
  }

  return {
    ...current,
    selectedValues: selected
      ? [...current.selectedValues, optionValue]
      : current.selectedValues.filter(item => item !== optionValue),
  };
}

function enterText(current: QuestionValue, text: string, selectionMode: SelectionMode): QuestionValue {
  return {
    selectedValues:
      selectionMode === "single" && text.trim().length > 0
        ? []
        : current.selectedValues,
    text,
  };
}

export function Question({
  children,
  defaultValue = EMPTY_VALUE,
  disabled = false,
  onSubmit,
  onValueChange,
  selectionMode = "single",
  value: valueProp,
  ...props
}: QuestionProps) {
  const [value, setValue] = useControllableState({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: onValueChange,
  });

  const setOptionSelected = useCallback(
    (optionValue: string, selected: boolean) => {
      setValue(current =>
        selectOption(current, optionValue, selected, selectionMode),
      );
    },
    [selectionMode, setValue],
  );

  const setText = useCallback(
    (text: string) => {
      setValue(current => enterText(current, text, selectionMode));
    },
    [selectionMode, setValue],
  );

  const contextValue = useMemo(
    () => ({
      disabled,
      selectedValues: value.selectedValues,
      setOptionSelected,
      setText,
      text: value.text,
    }),
    [disabled, setOptionSelected, setText, value],
  );

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (disabled) {
        return;
      }

      const text = value.text.trim();

      await onSubmit?.(
        {
          selectedValues: value.selectedValues,
          text: text.length > 0 ? text : undefined,
        },
        event,
      );
    },
    [disabled, onSubmit, value],
  );

  return (
    <QuestionContext value={contextValue}>
      <Questionnaire items={ITEMS} onSubmit={handleSubmit} {...props}>
        <QuestionnaireItem
          multiple={selectionMode === "multiple"}
          name={ITEM_NAME}
          required
        >
          {children}
        </QuestionnaireItem>
      </Questionnaire>
    </QuestionContext>
  );
}

export type QuestionPromptProps = ComponentProps<typeof QuestionnaireTitle>;

export function QuestionPrompt(props: QuestionPromptProps) {
  return <QuestionnaireTitle {...props} />;
}

export type QuestionDescriptionProps = ComponentProps<
  typeof QuestionnaireDescription
>;

export function QuestionDescription(props: QuestionDescriptionProps) {
  return <QuestionnaireDescription {...props} />;
}

export type QuestionOptionsProps = ComponentProps<typeof QuestionnaireChoices>;

export function QuestionOptions(props: QuestionOptionsProps) {
  return <QuestionnaireChoices {...props} />;
}

export type QuestionOptionProps = Omit<
  ComponentProps<typeof QuestionnaireChoice>,
  "checked" | "defaultChecked" | "value"
> & {
  value: string;
};

export function QuestionOption({
  children,
  disabled,
  onChange,
  value,
  ...props
}: QuestionOptionProps) {
  const question = useQuestion();
  const handleChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      question.setOptionSelected(value, event.currentTarget.checked);
      onChange?.(event);
    },
    [onChange, question, value],
  );

  return (
    <QuestionnaireChoice
      checked={question.selectedValues.includes(value)}
      disabled={question.disabled || disabled}
      onChange={handleChange}
      value={value}
      {...props}
    >
      {children ?? value}
    </QuestionnaireChoice>
  );
}

export type QuestionInputProps = Omit<
  ComponentProps<typeof QuestionnaireInput>,
  "defaultValue" | "value"
>;

export function QuestionInput({
  disabled,
  onChange,
  ...props
}: QuestionInputProps) {
  const question = useQuestion();
  const handleChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      question.setText(event.currentTarget.value);
      onChange?.(event);
    },
    [onChange, question],
  );

  return (
    <QuestionnaireInput
      aria-label="Your answer"
      disabled={question.disabled || disabled}
      onChange={handleChange}
      value={question.text}
      {...props}
    />
  );
}

export type QuestionActionsProps = ComponentProps<typeof QuestionnaireActions>;

export function QuestionActions(props: QuestionActionsProps) {
  return <QuestionnaireActions {...props} />;
}

export type QuestionSubmitProps = ComponentProps<typeof QuestionnaireSubmit> & {
  children?: ReactNode;
};

export function QuestionSubmit({ disabled, ...props }: QuestionSubmitProps) {
  const question = useQuestion();
  const hasResponse
    = question.selectedValues.length > 0 || question.text.trim().length > 0;

  return (
    <QuestionnaireSubmit
      disabled={question.disabled || disabled || !hasResponse}
      {...props}
    />
  );
}
