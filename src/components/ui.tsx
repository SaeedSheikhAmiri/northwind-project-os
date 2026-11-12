import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { X, type LucideIcon } from "lucide-react";
import type { Member } from "../lib/types";
import { initials } from "../lib/metrics";
import { useI18n } from "../lib/i18n";

export type Tone = "brand" | "good" | "warn" | "bad" | "info" | "violet" | "muted";

export const cx = (...parts: Array<string | false | null | undefined>) =>
  parts.filter(Boolean).join(" ");

export const tonePill: Record<Tone, string> = {
  brand: "bg-brand-50 text-brand-700 border-brand-100",
  good: "bg-good-soft text-good border-[#c9ebdf]",
  warn: "bg-warn-soft text-warn border-[#f0e2bf]",
  bad: "bg-bad-soft text-bad border-[#f4d4da]",
  info: "bg-info-soft text-info border-[#d2dff7]",
  violet: "bg-violet-soft text-violet border-[#e2d9f8]",
  muted: "bg-canvas-deep text-muted border-line",
};

export const toneDot: Record<Tone, string> = {
  brand: "bg-brand-500",
  good: "bg-good",
  warn: "bg-warn",
  bad: "bg-bad",
  info: "bg-info",
  violet: "bg-violet",
  muted: "bg-faint",
};

export function Badge({
  tone = "muted",
  children,
  dot = false,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span className={cx("pill", tonePill[tone], className)}>
      {dot && <span className={cx("h-1.5 w-1.5 rounded-full", toneDot[tone])} />}
      {children}
    </span>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "soft";
  size?: "sm" | "md";
  icon?: LucideIcon;
  iconEnd?: LucideIcon;
};

export function Button({
  variant = "secondary",
  size = "md",
  icon: Icon,
  iconEnd: IconEnd,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  const variants = {
    primary: "btn-primary",
    secondary: "btn-secondary",
    ghost: "btn-ghost",
    danger: "btn-danger",
    soft: "bg-brand-50 text-brand-700 hover:bg-brand-100",
  };
  return (
    <button
      type={type}
      className={cx("btn", size === "sm" && "btn-sm", variants[variant], className)}
      {...rest}
    >
      {Icon && <Icon size={size === "sm" ? 14 : 15} strokeWidth={2} aria-hidden />}
      {children}
      {IconEnd && <IconEnd size={14} strokeWidth={2} aria-hidden />}
    </button>
  );
}

export function IconButton({
  icon: Icon,
  label,
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx("icon-btn", className)}
      {...rest}
    >
      <Icon size={16} strokeWidth={1.9} aria-hidden />
    </button>
  );
}

export function Card({
  children,
  className,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "article";
}) {
  return <Tag className={cx("card", className)}>{children}</Tag>;
}

export function Panel({
  title,
  icon: Icon,
  action,
  children,
  className,
  bodyClassName,
  headerClassName,
}: {
  title: ReactNode;
  icon?: LucideIcon;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
  bodyClassName?: string;
  headerClassName?: string;
}) {
  return (
    <Card className={cx("flex flex-col", className)}>
      <header
        className={cx(
          "flex min-h-[52px] flex-wrap items-center justify-between gap-2 px-5 pt-4 pb-3",
          headerClassName
        )}
      >
        <h2 className="flex items-center gap-2 text-md font-semibold text-ink">
          {Icon && <Icon size={16} strokeWidth={1.9} className="text-muted" aria-hidden />}
          {title}
        </h2>
        {action && <div className="flex items-center gap-2">{action}</div>}
      </header>
      <div className={cx("min-h-0 flex-1", bodyClassName ?? "px-5 pb-5")}>{children}</div>
    </Card>
  );
}

export function Avatar({
  member,
  size = "md",
  className,
  title,
}: {
  member?: Pick<Member, "name" | "color">;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
  title?: string;
}) {
  const sizes = {
    xs: "h-5 w-5 text-[8px]",
    sm: "h-6 w-6 text-[9px]",
    md: "h-7 w-7 text-[10px]",
    lg: "h-9 w-9 text-xs",
    xl: "h-12 w-12 text-base",
  } as const;
  const color = member?.color ?? "#4a51c2";
  return (
    <span
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-full font-bold ring-2 ring-white",
        sizes[size],
        className
      )}
      style={{ backgroundColor: `${color}1f`, color }}
      title={title ?? member?.name}
      aria-hidden={!title}
    >
      {member ? initials(member.name) : "?"}
    </span>
  );
}

export function AvatarGroup({
  members,
  size = "sm",
  max = 3,
}: {
  members: Array<Pick<Member, "id" | "name" | "color">>;
  size?: "xs" | "sm" | "md";
  max?: number;
}) {
  const shown = members.slice(0, max);
  const rest = members.length - shown.length;
  return (
    <span className="inline-flex items-center">
      {shown.map((m, i) => (
        <Avatar key={m.id} member={m} size={size} className={cx(i > 0 && "-ms-1.5")} title={m.name} />
      ))}
      {rest > 0 && (
        <span
          className={cx(
            "inline-flex items-center justify-center rounded-full bg-canvas-deep font-semibold text-muted ring-2 ring-white -ms-1.5",
            size === "xs" ? "h-5 w-5 text-[8px]" : "h-6 w-6 text-[9px]"
          )}
        >
          +{rest}
        </span>
      )}
    </span>
  );
}

export function Progress({
  value,
  tone = "brand",
  className,
  trackClassName,
}: {
  value: number;
  tone?: "brand" | "good" | "warn" | "bad" | "info";
  className?: string;
  trackClassName?: string;
}) {
  const fills = {
    brand: "bg-brand-500",
    good: "bg-good",
    warn: "bg-warn",
    bad: "bg-bad",
    info: "bg-info",
  };
  return (
    <div
      className={cx("h-1.5 w-full overflow-hidden rounded-full bg-canvas-deep", trackClassName)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
    >
      <div
        className={cx("progress-fill h-full rounded-full transition-[width] duration-500 ease-out", fills[tone], className)}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("min-w-0", className)}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-2xs font-bold uppercase tracking-[0.08em] text-faint">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  id,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  id?: string;
}) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <button
      type="button"
      role="switch"
      id={inputId}
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx(
        "relative inline-flex h-[22px] w-[40px] shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200",
        checked ? "border-brand-600 bg-brand-600" : "border-line-strong bg-canvas-deep"
      )}
    >
      <span
        className={cx(
          "absolute h-4 w-4 rounded-full bg-white shadow-sm transition-[inset-inline-start] duration-200",
          checked ? "start-[20px]" : "start-[3px]"
        )}
      />
    </button>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
  back,
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  back?: ReactNode;
}) {
  return (
    <div className="border-b border-line bg-canvas/80 px-5 py-5 backdrop-blur-sm sm:px-7 lg:px-8">
      <div className="mx-auto flex w-full max-w-[1240px] flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {eyebrow && <div className="label mb-1.5">{eyebrow}</div>}
          {back}
          <h1 className="text-2xl font-bold tracking-[-0.01em] text-ink">{title}</h1>
          {subtitle && <p className="mt-0.5 max-w-3xl text-sm text-muted">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function PageBody({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx("mx-auto w-full max-w-[1240px] px-5 py-5 sm:px-7 sm:py-6 lg:px-8", className)}>
      {children}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  hint,
  action,
  className,
  compact,
}: {
  icon?: LucideIcon;
  title: string;
  hint?: string;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cx(
        "flex flex-col items-center justify-center rounded-card border border-dashed border-line-strong bg-canvas/40 text-center",
        compact ? "gap-2 px-4 py-8" : "gap-2.5 px-6 py-14",
        className
      )}
    >
      {Icon && (
        <div className="mb-1 inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface text-faint shadow-card">
          <Icon size={19} strokeWidth={1.7} aria-hidden />
        </div>
      )}
      <p className="text-md font-semibold text-ink-soft">{title}</p>
      {hint && <p className="max-w-sm text-sm text-muted">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  icon: Icon,
  iconTone = "brand",
  hint,
}: {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  iconTone?: "brand" | "good" | "warn" | "bad" | "info" | "violet";
  hint?: string;
}) {
  const tones = {
    brand: "bg-brand-50 text-brand-600",
    good: "bg-good-soft text-good",
    warn: "bg-warn-soft text-warn",
    bad: "bg-bad-soft text-bad",
    info: "bg-info-soft text-info",
    violet: "bg-violet-soft text-violet",
  };
  return (
    <Card className="flex items-center justify-between gap-3 px-5 py-4">
      <div className="min-w-0">
        <div className="label truncate">{label}</div>
        <div className="mt-1 text-[26px] font-bold leading-8 tracking-[-0.02em]">{value}</div>
        {hint && <div className="mt-0.5 text-xs text-muted">{hint}</div>}
      </div>
      <span className={cx("inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]", tones[iconTone])}>
        <Icon size={17} strokeWidth={1.8} aria-hidden />
      </span>
    </Card>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusable = panelRef.current?.querySelector<HTMLElement>(
      "input, select, textarea, button"
    );
    focusable?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-5">
      <div
        className="absolute inset-0 bg-ink/30 backdrop-blur-[2px] animate-fade-in"
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx(
          "relative z-10 max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-line bg-surface shadow-pop animate-modal-in sm:rounded-card",
          width
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-lg font-bold">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          <IconButton icon={X} label={t("action.close")} onClick={onClose} className="-me-1 -mt-1" />
        </div>
        <div className="px-5 py-5">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-canvas/50 px-5 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div
      className={cx("inline-flex items-center gap-0.5 rounded-full border border-line bg-canvas p-0.5", className)}
      role="tablist"
    >
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          className={cx("tab", value === o.value && "tab-active")}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Divider({ className }: { className?: string }) {
  return <div className={cx("h-px w-full bg-line", className)} />;
}

export function Meta({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx("text-xs text-muted", className)}>{children}</span>;
}

export function useToast() {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<number>();

  const show = useCallback((msg: string) => {
    window.clearTimeout(timer.current);
    setMessage(msg);
    timer.current = window.setTimeout(() => setMessage(null), 2400);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const node = message ? (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[130] flex justify-center px-4">
      <div className="flex items-center gap-2 rounded-full border border-line bg-ink px-4 py-2 text-sm font-medium text-white shadow-pop animate-fade-up">
        {message}
      </div>
    </div>
  ) : null;

  return { show, node };
}
