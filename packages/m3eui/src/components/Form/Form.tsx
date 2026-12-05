"use client";

import * as React from "react";
import { Fieldset as BaseFieldset } from "@base-ui/react/fieldset";
import { Form as BaseForm } from "@base-ui/react/form";
import { useM3EI18n } from "../../context/M3EContext.js";
import { FieldsetDisabledContext, useFieldsetDisabled } from "../../internal/fieldOutline.js";
import { joinIds } from "../../internal/formField.js";

export interface M3EFormProps
  extends Omit<React.FormHTMLAttributes<HTMLFormElement>, "onSubmit"> {
  readonly errors?: Record<string, string | string[]>;
  readonly validationMode?: "onSubmit" | "onBlur" | "onChange";
  readonly onFormSubmit?: (
    formValues: Record<string, unknown>,
    eventDetails: { readonly event: SubmitEvent },
  ) => void;
  readonly onSubmit?: React.FormEventHandler<HTMLFormElement>;
  readonly showErrorSummary?: boolean;
  readonly children: React.ReactNode;
}

export const Form = React.forwardRef<HTMLFormElement, M3EFormProps>(function Form(
  {
    errors,
    validationMode = "onSubmit",
    onFormSubmit,
    onSubmit,
    showErrorSummary = false,
    className,
    children,
    ...rest
  },
  ref,
): React.JSX.Element {
  const { t } = useM3EI18n();
  const errorList = React.useMemo(() => {
    if (!errors) return [];
    return Object.entries(errors).flatMap(([field, msg]) => {
      if (Array.isArray(msg)) {
        return msg.filter(Boolean).map((m) => ({ field, message: m }));
      }
      return msg ? [{ field, message: msg }] : [];
    });
  }, [errors]);

  return (
    <BaseForm
      ref={ref}
      errors={errors}
      validationMode={validationMode}
      onFormSubmit={
        onFormSubmit
          ? (values, details) =>
              onFormSubmit(values, { event: details.event as SubmitEvent })
          : undefined
      }
      onSubmit={onSubmit}
      className={className ? `m3e-form ${className}` : "m3e-form"}
      {...rest}
    >
      {showErrorSummary && errorList.length > 0 ? (
        <div role="alert" className="m3e-form__error-summary">
          <strong className="m3e-form__error-title">
            {t("form.errorSummaryHeading", { count: errorList.length })}
          </strong>
          <ul className="m3e-form__error-list">
            {errorList.map((item, idx) => (
              <li key={`${item.field}-${idx}`}>{item.message}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {children}
    </BaseForm>
  );
});

export interface M3EFieldsetProps
  extends Omit<React.FieldsetHTMLAttributes<HTMLFieldSetElement>, "children"> {
  readonly legend: React.ReactNode;
  readonly description?: React.ReactNode;
  readonly disabled?: boolean;
  readonly variant?: "outlined" | "tonal" | "plain";
  readonly children: React.ReactNode;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}

export const Fieldset = React.forwardRef<HTMLFieldSetElement, M3EFieldsetProps>(
  function Fieldset(
    {
      legend,
      description,
      disabled = false,
      variant = "tonal",
      children,
      className,
      style,
      "aria-describedby": ariaDescribedBy,
      ...rest
    },
    ref,
  ): React.JSX.Element {
    const descId = React.useId();
    const isDisabled = useFieldsetDisabled(disabled);

    return (
      <FieldsetDisabledContext.Provider value={isDisabled}>
        <BaseFieldset.Root
          {...rest}
          ref={ref}
          disabled={isDisabled}
          aria-describedby={joinIds(ariaDescribedBy, description ? descId : undefined)}
          className={className ? `m3e-fieldset ${className}` : "m3e-fieldset"}
          data-variant={variant}
          style={style}
        >
          <BaseFieldset.Legend render={<legend />} className="m3e-fieldset__legend">
            {legend}
          </BaseFieldset.Legend>
          {description ? (
            <p id={descId} className="m3e-fieldset__description">
              {description}
            </p>
          ) : null}
          <div className="m3e-fieldset__body">{children}</div>
        </BaseFieldset.Root>
      </FieldsetDisabledContext.Provider>
    );
  },
);
