"use client";

import * as React from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import {
  RADIO_TOKENS,
} from "../../tokens/topology.js";
import { usePressHoldState } from "../../hooks/useM3ESpring.js";
import { FieldsetDisabledContext, useFieldsetDisabled } from "../../internal/fieldOutline.js";
import { FormFieldScope, joinIds, useFormReset } from "../../internal/formField.js";
import { mergeInteractionHandlers, useM3ERipple } from "../../internal/ripple.js";

export interface M3ERadioGroupProps<Value extends string = string>
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "defaultValue" | "onChange"> {
  readonly children: React.ReactNode;
  readonly value?: Value;
  readonly defaultValue?: Value;
  readonly onValueChange?: (value: Value) => void;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly required?: boolean;
  readonly name?: string;
  readonly orientation?: "horizontal" | "vertical";
  readonly "aria-label"?: string;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}

export interface M3ERadioProps<Value extends string = string>
  extends Omit<React.HTMLAttributes<HTMLElement>, "children" | "defaultValue" | "defaultChecked" | "onChange"> {
  readonly value: Value;
  readonly label?: React.ReactNode;
  readonly description?: React.ReactNode;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly required?: boolean;
  readonly id?: string;
  readonly "aria-label"?: string;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}

function RadioGroupInner<Value extends string = string>(
  {
    children,
    value,
    defaultValue,
    onValueChange,
    disabled,
    readOnly = false,
    required = false,
    name,
    orientation = "vertical",
    "aria-label": ariaLabel,
    className,
    style,
    ...rest
  }: M3ERadioGroupProps<Value>,
  ref: React.ForwardedRef<HTMLDivElement>,
): React.JSX.Element {
  const isDisabled = useFieldsetDisabled(disabled);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [resetKey, setResetKey] = React.useState(0);
  useFormReset(inputRef, () => setResetKey((key) => key + 1), value === undefined);
  return (
    <FieldsetDisabledContext.Provider value={isDisabled}>
      <FormFieldScope name={name} disabled={isDisabled}>
      <BaseRadioGroup
        key={resetKey}
        inputRef={inputRef}
        {...rest}
        ref={ref}
        value={value}
        defaultValue={defaultValue}
        disabled={isDisabled || undefined}
        readOnly={readOnly}
        required={required}
        name={name}
        aria-label={ariaLabel}
        onValueChange={(next) => onValueChange?.(next as Value)}
        className={
          className ? `m3e-radio-group ${className}` : "m3e-radio-group"
        }
        data-orientation={orientation}
        style={style}
      >
        {children}
      </BaseRadioGroup>
      </FormFieldScope>
    </FieldsetDisabledContext.Provider>
  );
}

export const RadioGroup = React.forwardRef(RadioGroupInner) as <
  Value extends string = string,
>(
  props: M3ERadioGroupProps<Value> & React.RefAttributes<HTMLDivElement>,
) => React.JSX.Element;

function RadioInner<Value extends string = string>(
  {
    value,
    label,
    description,
    disabled,
    readOnly = false,
    required = false,
    id,
    "aria-label": ariaLabel,
    "aria-describedby": ariaDescribedBy,
    className,
    style,
    ...rest
  }: M3ERadioProps<Value>,
  ref: React.ForwardedRef<HTMLElement>,
): React.JSX.Element {
  const isDisabled = useFieldsetDisabled(disabled);
  const descriptionId = React.useId();
  const { isPressed, pressHandlers } = usePressHoldState(isDisabled || readOnly);
    const { rippleRef, rippleHandlers } = useM3ERipple(isDisabled || readOnly, {
      unbounded: true,
    });
    const mergedInteractionHandlers = mergeInteractionHandlers(
      pressHandlers,
      rippleHandlers,
    );

  const radioNode = (
    <BaseRadio.Root
      ref={!label ? (ref as React.Ref<HTMLButtonElement>) : undefined}
      id={id}
      value={value}
      disabled={isDisabled}
      readOnly={readOnly}
      required={required}
      aria-label={ariaLabel}
      aria-describedby={joinIds(ariaDescribedBy, label && description ? descriptionId : undefined)}
      className={
        !label && className
          ? `m3e-radio m3e-radio__control ${className}`
          : "m3e-radio m3e-radio__control"
      }
      data-pressed={isPressed ? "" : undefined}
      style={{
        width: `${RADIO_TOKENS.ringSize}px`,
        height: `${RADIO_TOKENS.ringSize}px`,
        ...(!label ? style : undefined),
      }}
      {...mergeProps<"span">(
        (!label ? mergedInteractionHandlers : undefined) as React.ComponentProps<"span">,
        rest,
      )}
    >
      <span ref={rippleRef} className="m3e-radio__halo m3e-ripple" aria-hidden="true" />
      <BaseRadio.Indicator
        keepMounted
        className="m3e-radio__dot"
        style={{
          width: `${RADIO_TOKENS.dotSize}px`,
          height: `${RADIO_TOKENS.dotSize}px`,
        }}
      />
    </BaseRadio.Root>
  );

  if (!label) {
    return radioNode;
  }

  return (
    <label
      ref={ref as React.Ref<HTMLLabelElement>}
      className={
        className
          ? `m3e-control-row m3e-radio-row ${className}`
          : "m3e-control-row m3e-radio-row"
      }
      data-disabled={isDisabled ? "" : undefined}
      style={{
        minBlockSize: `${RADIO_TOKENS.minTouchTarget}px`,
        ...style,
      }}
      {...(mergedInteractionHandlers as unknown as React.LabelHTMLAttributes<HTMLLabelElement>)}
    >
      {radioNode}
      <span className="m3e-control-row__text">
        <span className="m3e-control-row__label">{label}</span>
        {description ? (
          <span id={descriptionId} className="m3e-control-row__description">{description}</span>
        ) : null}
      </span>
    </label>
  );
}

export const Radio = React.forwardRef(RadioInner) as <
  Value extends string = string,
>(
  props: M3ERadioProps<Value> & React.RefAttributes<HTMLElement>,
) => React.JSX.Element;
