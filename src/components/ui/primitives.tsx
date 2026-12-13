"use client";

import { useEffect, useId, useState, type ReactNode, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cx } from "@/lib/cn";
import type { PaymentStatus } from "@/lib/types";
import { STATUS_LABELS } from "@/lib/types";

/* ------------------------------------------------------------------ text */

export function MicroLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx("micro block", className)}>{children}</span>;
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
  flush,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  flush?: boolean;
}) {
  return (
    <section
      className={cx(
        "rounded-[12px] border border-line bg-paper",
        className,
      )}
    >
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div className="min-w-0">
            {title && <h2 className="text-[13.5px] font-semibold tracking-tight text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-[12.5px] text-muted">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cx(flush ? "" : "p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

/* ------------------------------------------------------------------ buttons */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "quiet";
type ButtonSize = "sm" | "md" | "lg";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-brand text-white border border-brand hover:bg-brand-dark hover:border-brand-dark active:translate-y-px shadow-[0_1px_2px_rgba(37,99,235,0.25)]",
  secondary: "bg-paper text-ink border border-line hover:bg-faint hover:border-[#d7dbe0] active:translate-y-px",
  ghost: "bg-transparent text-ink-soft border border-transparent hover:bg-faint active:translate-y-px",
  quiet: "bg-faint text-ink-soft border border-transparent hover:bg-line active:translate-y-px",
  danger: "bg-paper text-bad border border-[#f3c9c9] hover:bg-[#fef2f2] active:translate-y-px",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "h-8 px-2.5 text-[12.5px] gap-1.5",
  md: "h-9 px-3.5 text-[13px] gap-2",
  lg: "h-11 px-5 text-[14px] gap-2",
};

export function Button({
  variant = "secondary",
  size = "md",
  className,
  children,
  loading,
  ...rest
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      className={cx(
        "inline-flex items-center justify-center rounded-[7px] font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand/40",
        "disabled:pointer-events-none disabled:opacity-50",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
    >
      {loading && <Spinner className="h-3.5 w-3.5" />}
      {children}
    </button>
  );
}

export function IconButton({
  className,
  label,
  children,
  ...rest
}: { label: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex h-8 w-8 items-center justify-center rounded-[7px] text-muted transition-colors duration-150",
        "hover:bg-faint hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand/40",
        "disabled:pointer-events-none disabled:opacity-40",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cx("animate-spin", className)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------ form controls */

const CONTROL =
  "w-full rounded-[7px] border border-line bg-paper px-3 text-[13px] text-ink placeholder:text-[#9aa1ab] " +
  "transition-[border-color,box-shadow] duration-150 outline-none " +
  "focus:border-brand focus:ring-[3px] focus:ring-brand/12 " +
  "disabled:bg-faint disabled:text-muted";

export function Input({
  className,
  invalid,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <input
      {...rest}
      className={cx(
        CONTROL,
        "h-9",
        invalid && "border-bad focus:border-bad focus:ring-bad/15",
        className,
      )}
    />
  );
}

export function Textarea({
  className,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...rest} className={cx(CONTROL, "py-2 leading-relaxed", className)} />;
}

export function Select({
  className,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...rest} className={cx(CONTROL, "h-9 cursor-pointer appearance-none pr-8", className)}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'/></svg>\")",
        backgroundRepeat: "no-repeat",
        backgroundPosition: "right 8px center",
      }}
    >
      {children}
    </select>
  );
}

export function NumberInput({
  value,
  onChange,
  className,
  min,
  max,
  step = "any",
  precision = 2,
  ...rest
}: {
  value: number;
  onChange: (n: number) => void;
  precision?: number;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type">) {
  const [raw, setRaw] = useState(() => format(value, precision));

  useEffect(() => {
    // Never fight the user while the field is empty mid-edit.
    if (raw.trim() === "") return;
    const parsed = parseFloat(raw.replace(/,/g, ""));
    if (!Number.isFinite(parsed) || Math.abs(parsed - value) > 1e-9) {
      setRaw(format(value, precision));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <input
      {...rest}
      type="text"
      inputMode="decimal"
      value={raw}
      min={min}
      max={max}
      step={step}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => {
        const next = e.target.value;
        setRaw(next);
        const n = parseFloat(next.replace(/,/g, ""));
        onChange(Number.isFinite(n) ? n : 0);
      }}
      onBlur={() => setRaw(format(value, precision))}
      className={cx(CONTROL, "h-9 text-right font-mono tnum", className)}
    />
  );

  function format(v: number, p: number) {
    if (!Number.isFinite(v)) return "0";
    return p === 0 ? String(Math.round(v)) : String(Number(v.toFixed(p)));
  }
}

export function Field({
  label,
  hint,
  required,
  children,
  className,
  htmlFor,
}: {
  label: ReactNode;
  hint?: ReactNode;
  required?: boolean;
  children: ReactNode;
  className?: string;
  htmlFor?: string;
}) {
  return (
    <label className={cx("block", className)} htmlFor={htmlFor}>
      <span className="mb-1.5 flex items-baseline gap-1">
        <span className="text-[11.5px] font-medium tracking-[0.02em] text-ink-soft">{label}</span>
        {required && <span className="text-bad">*</span>}
        {hint && <span className="ml-auto text-[11px] text-muted">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <label htmlFor={id} className="cursor-pointer text-[13px] font-medium text-ink">
          {label}
        </label>
        {description && <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx(
          "relative mt-0.5 h-5 w-9 shrink-0 rounded-full border transition-colors duration-150",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand/40",
          checked ? "border-brand bg-brand" : "border-line bg-[#dfe3e8]",
        )}
      >
        <span
          className={cx(
            "absolute top-[2px] h-3.5 w-3.5 rounded-full bg-white shadow transition-transform duration-150",
            checked ? "translate-x-[18px]" : "translate-x-[2px]",
          )}
        />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ status */

const STATUS_TONE: Record<PaymentStatus, string> = {
  paid: "bg-[#eaf7ee] text-[#15803d] border-[#c9ecd4]",
  unpaid: "bg-[#fef6e7] text-[#b45309] border-[#f7e3bd]",
  partially_paid: "bg-[#eef4ff] text-[#1d4ed8] border-[#d7e3ff]",
  overdue: "bg-[#fdecec] text-[#b91c1c] border-[#f6d2d2]",
  draft: "bg-faint text-muted border-line",
  cancelled: "bg-faint text-muted border-line",
};

export function StatusPill({ status, className }: { status: PaymentStatus; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-[3px] text-[11px] font-medium",
        STATUS_TONE[status],
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "brand" | "ok" | "warn" | "bad" | "violet";
  className?: string;
}) {
  const tones = {
    neutral: "bg-faint text-ink-soft border-line",
    brand: "bg-brand-tint text-brand-dark border-[#d7e3ff]",
    ok: "bg-[#eaf7ee] text-[#15803d] border-[#c9ecd4]",
    warn: "bg-[#fef6e7] text-[#b45309] border-[#f7e3bd]",
    bad: "bg-[#fdecec] text-[#b91c1c] border-[#f6d2d2]",
    violet: "bg-[#f3efff] text-violet border-[#e2d9ff]",
  };
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-[5px] border px-1.5 py-[2px] font-mono text-[10px] uppercase tracking-[0.08em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-[10px] border border-line bg-faint text-muted">
        {icon ?? <span className="text-lg">·</span>}
      </div>
      <h3 className="text-[14px] font-semibold text-ink">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
  className?: string;
}) {
  return (
    <div className={cx("inline-flex rounded-[7px] border border-line bg-faint p-[3px]", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cx(
            "rounded-[5px] px-2.5 py-1 text-[12px] font-medium transition-colors duration-150",
            "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand/40",
            value === o.value ? "bg-paper text-ink shadow-[0_1px_2px_rgba(17,24,39,0.08)]" : "text-muted hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
