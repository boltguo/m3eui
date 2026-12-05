"use client";

import * as React from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { Switch as BaseSwitch } from "@base-ui/react/switch";
import {
  SWITCH_TOKENS,
  resolveSwitchGeometry,
} from "../../tokens/topology.js";
import { useM3ERuntime } from "../../context/M3EContext.js";
import { useM3EScalarSpringEffect, usePressHoldState } from "../../hooks/useM3ESpring.js";
import { useFieldsetDisabled } from "../../internal/fieldOutline.js";
import { FormFieldScope, joinIds, useFormReset } from "../../internal/formField.js";
import { CheckIcon, CloseIcon } from "../../internal/icons.js";
import { mergeInteractionHandlers, useM3ERipple } from "../../internal/ripple.js";

export interface M3ESwitchProps
  extends Omit<
    React.HTMLAttributes<HTMLElement>,
    "children" | "defaultValue" | "defaultChecked" | "onChange"
  > {
  readonly checked?: boolean;
  readonly defaultChecked?: boolean;
  readonly onCheckedChange?: (checked: boolean) => void;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly required?: boolean;
  readonly name?: string;
  readonly id?: string;
  readonly label?: React.ReactNode;
  readonly description?: React.ReactNode;
  readonly showIcons?: boolean;
  readonly checkedIcon?: React.ReactNode;
  readonly uncheckedIcon?: React.ReactNode;
  readonly "aria-label"?: string;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}

export const Switch = React.forwardRef<HTMLElement, M3ESwitchProps>(
  function Switch(
    {
      checked: controlledChecked,
      defaultChecked = false,
      onCheckedChange,
      disabled,
      readOnly = false,
      required = false,
      name,
      id,
      label,
      description,
      showIcons = false,
      checkedIcon,
      uncheckedIcon,
      "aria-label": ariaLabel,
      "aria-describedby": ariaDescribedBy,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const { debugGeometry, direction } = useM3ERuntime();
    const isDisabled = useFieldsetDisabled(disabled);
    const descriptionId = React.useId();
    const [uncontrolledChecked, setUncontrolledChecked] =
      React.useState<boolean>(defaultChecked);
    const isChecked = controlledChecked ?? uncontrolledChecked;
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    useFormReset(inputRef, () => setUncontrolledChecked(defaultChecked), controlledChecked === undefined);

    const { isPressed, pressHandlers } = usePressHoldState(isDisabled || readOnly);
    const { rippleRef, rippleHandlers } = useM3ERipple(isDisabled || readOnly, {
      unbounded: true,
    });
    const mergedHandlers = mergeInteractionHandlers(pressHandlers, rippleHandlers);
    const pointerHandlers = {
      onPointerDown: mergedHandlers.onPointerDown,
      onPointerUp: mergedHandlers.onPointerUp,
      onPointerLeave: mergedHandlers.onPointerLeave,
      onPointerCancel: mergedHandlers.onPointerCancel,
      onLostPointerCapture: mergedHandlers.onLostPointerCapture,
    };
    const keyboardHandlers = {
      onKeyDown: mergedHandlers.onKeyDown,
      onKeyUp: mergedHandlers.onKeyUp,
      onBlur: mergedHandlers.onBlur,
    };

    const resolvedCheckedIcon =
      checkedIcon !== undefined
        ? checkedIcon
        : showIcons
          ? <CheckIcon size={SWITCH_TOKENS.thumbIconSize} strokeWidth={2.8} />
          : null;
    const resolvedUncheckedIcon =
      uncheckedIcon !== undefined
        ? uncheckedIcon
        : showIcons
          ? <CloseIcon size={SWITCH_TOKENS.thumbIconSize} strokeWidth={2.6} />
          : null;

    const geo = resolveSwitchGeometry({
      checked: isChecked,
      isPressed,
      hasUncheckedIcon: Boolean(resolvedUncheckedIcon),
    });

    const thumbRef = React.useRef<HTMLSpanElement | null>(null);
    const thumbStateRef = React.useRef({
      size: geo.thumbSize,
      offsetPx: geo.thumbOffsetPx,
    });
    const rtlSign = direction === "rtl" ? -1 : 1;
    const applyThumb = () => {
      const el = thumbRef.current;
      if (!el) return;
      const { size, offsetPx } = thumbStateRef.current;
      el.style.width = `${size.toFixed(2)}px`;
      el.style.height = `${size.toFixed(2)}px`;
      el.style.translate = `${(rtlSign * offsetPx).toFixed(2)}px -50%`;
    };
    useM3EScalarSpringEffect(geo.thumbSize, "fastSpatial", (val) => {
      thumbStateRef.current.size = Math.max(10, val);
      applyThumb();
    });
    useM3EScalarSpringEffect(geo.thumbOffsetPx, "fastSpatial", (val) => {
      thumbStateRef.current.offsetPx = val;
      applyThumb();
    });
    const switchNode = (
      <FormFieldScope name={name} disabled={isDisabled}>
      <BaseSwitch.Root
        ref={ref}
        id={id}
      name={name}
      inputRef={inputRef}
      checked={isChecked}
      disabled={isDisabled}
      readOnly={readOnly}
      required={required}
      aria-label={ariaLabel}
      aria-describedby={joinIds(ariaDescribedBy, label && description ? descriptionId : undefined)}
      onCheckedChange={(next) => {
        if (controlledChecked === undefined) {
          setUncontrolledChecked(next);
        }
        onCheckedChange?.(next);
      }}
      className={
        !label && className ? `m3e-switch ${className}` : "m3e-switch"
      }
      style={!label ? style : undefined}
      data-pressed={isPressed ? "" : undefined}
      {...mergeProps<"span">(
        (label ? keyboardHandlers : mergedHandlers) as React.ComponentProps<"span">,
        rest,
      )}
    >
      <BaseSwitch.Thumb
        ref={thumbRef}
        className="m3e-switch__thumb"
        style={{
          width: `${thumbStateRef.current.size.toFixed(2)}px`,
          height: `${thumbStateRef.current.size.toFixed(2)}px`,
          translate: `${(rtlSign * thumbStateRef.current.offsetPx).toFixed(2)}px -50%`,
        }}
      >
        <span ref={rippleRef} className="m3e-ripple m3e-switch__halo" aria-hidden="true" />
        {isChecked && resolvedCheckedIcon ? (
          <span
            className="m3e-switch__icon"
            style={{
              width: `${SWITCH_TOKENS.thumbIconSize}px`,
              height: `${SWITCH_TOKENS.thumbIconSize}px`,
            }}
            aria-hidden="true"
          >
            {resolvedCheckedIcon}
          </span>
        ) : !isChecked && resolvedUncheckedIcon ? (
          <span
            className="m3e-switch__icon"
            style={{
              width: `${SWITCH_TOKENS.thumbIconSize}px`,
              height: `${SWITCH_TOKENS.thumbIconSize}px`,
            }}
            aria-hidden="true"
          >
            {resolvedUncheckedIcon}
          </span>
        ) : null}
      </BaseSwitch.Thumb>
      {debugGeometry ? (
        <span className="m3e-debug-badge" aria-hidden="true">
          ⌀{Math.round(geo.thumbSize)}@{Math.round(geo.thumbOffsetPx)}
        </span>
      ) : null}
    </BaseSwitch.Root>
      </FormFieldScope>
  );

  if (!label) {
    return switchNode;
  }

  return (
    <label
      className={
        className
          ? `m3e-control-row m3e-switch-row ${className}`
          : "m3e-control-row m3e-switch-row"
      }
      data-disabled={isDisabled ? "" : undefined}
      {...(pointerHandlers as unknown as React.LabelHTMLAttributes<HTMLLabelElement>)}
      style={{
        minBlockSize: `${SWITCH_TOKENS.minTouchTarget}px`,
        ...style,
      }}
    >
      <span className="m3e-control-row__text">
        <span className="m3e-control-row__label">{label}</span>
        {description ? (
          <span id={descriptionId} className="m3e-control-row__description">{description}</span>
        ) : null}
      </span>
      {switchNode}
    </label>
  );
},
);
