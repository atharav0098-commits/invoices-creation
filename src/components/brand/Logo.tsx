import { cx } from "@/lib/cn";

/** INVOICELY mark: a folded document with a ledger rule. Drawn, not generated. */
export function Mark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
      role="presentation"
    >
      <path
        d="M5.5 3.5h13.2L26.5 11v17.5a1.5 1.5 0 0 1-1.5 1.5H7a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 7 3.5Z"
        fill="#111827"
      />
      <path d="M18.7 3.5 26.5 11h-6.3a1.5 1.5 0 0 1-1.5-1.5V3.5Z" fill="#374151" />
      <path d="M9 15.5h13.5M9 19.5h13.5M9 23.5h8" stroke="#2563EB" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M9 8.5h5.5" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark({
  className,
  size = "md",
}: {
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const dims = { sm: "text-[14px]", md: "text-[15.5px]", lg: "text-[19px]" }[size];
  return (
    <span className={cx("inline-flex items-center gap-2", className)}>
      <Mark size={size === "lg" ? 30 : size === "md" ? 24 : 20} />
      <span
        className={cx(
          "font-semibold tracking-[-0.02em] text-ink",
          dims,
        )}
      >
        INVOICELY
      </span>
    </span>
  );
}
