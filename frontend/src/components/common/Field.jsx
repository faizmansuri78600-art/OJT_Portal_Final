import { forwardRef, useId } from "react";
import { cn } from "../../utils/cn.js";

// Wrapper: label above, error / hint below. Works with Input, Select, Textarea or anything else.
export function Field({ label, error, hint, required, htmlFor, className, children }) {
  return (
    <div className={cn("mb-4", className)}>
      {label && (
        <label htmlFor={htmlFor} className="label">
          {label}
          {required && <span className="text-danger-text" aria-hidden="true"> *</span>}
        </label>
      )}
      {children}
      {error ? <p className="error-text" role="alert">{error}</p> : hint ? <p className="hint-text">{hint}</p> : null}
    </div>
  );
}

// <Input label="Email" error={errors.email} {...register} />  (controlled: value + onChange)
export const Input = forwardRef(function Input({ label, error, hint, required, className, fieldClassName, id, ...rest }, ref) {
  const auto = useId();
  const inputId = id || auto;
  return (
    <Field label={label} error={error} hint={hint} required={required} htmlFor={inputId} className={fieldClassName}>
      <input ref={ref} id={inputId} aria-invalid={Boolean(error)} className={cn("input", error && "input-error", className)} {...rest} />
    </Field>
  );
});

export const Select = forwardRef(function Select({ label, error, hint, required, className, fieldClassName, id, options = [], placeholder, children, ...rest }, ref) {
  const auto = useId();
  const selectId = id || auto;
  return (
    <Field label={label} error={error} hint={hint} required={required} htmlFor={selectId} className={fieldClassName}>
      <select ref={ref} id={selectId} aria-invalid={Boolean(error)} className={cn("select", error && "input-error", className)} {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (typeof o === "string" ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
        {children}
      </select>
    </Field>
  );
});

export const Textarea = forwardRef(function Textarea({ label, error, hint, required, className, fieldClassName, id, ...rest }, ref) {
  const auto = useId();
  const areaId = id || auto;
  return (
    <Field label={label} error={error} hint={hint} required={required} htmlFor={areaId} className={fieldClassName}>
      <textarea ref={ref} id={areaId} aria-invalid={Boolean(error)} className={cn("textarea", error && "input-error", className)} {...rest} />
    </Field>
  );
});

export function Checkbox({ label, className, ...rest }) {
  return (
    <label className={cn("mb-4 flex cursor-pointer items-start gap-2.5 text-sm text-body", className)}>
      <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-500" {...rest} />
      <span>{label}</span>
    </label>
  );
}
