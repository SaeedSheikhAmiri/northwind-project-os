import type { ReactNode } from "react";

export type Slice = { label: string; value: number; color: string };

export function Donut({
  data,
  size = 148,
  thickness = 15,
  centerLabel,
  centerValue,
  ariaLabel,
}: {
  data: Slice[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: ReactNode;
  ariaLabel?: string;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={ariaLabel ?? data.map((d) => `${d.label}: ${d.value}`).join(", ")}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#eceef6"
          strokeWidth={thickness}
        />
        {total > 0 &&
          data.map((d) => {
            if (d.value <= 0) return null;
            const length = (d.value / total) * circumference;
            const circle = (
              <circle
                key={d.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={d.color}
                strokeWidth={thickness}
                strokeDasharray={`${Math.max(length - 2, 0)} ${circumference}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            );
            offset += length;
            return circle;
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {centerValue !== undefined && (
          <span className="text-2xl font-bold leading-7 tracking-[-0.02em]">{centerValue}</span>
        )}
        {centerLabel && <span className="text-2xs font-semibold uppercase tracking-[0.08em] text-faint">{centerLabel}</span>}
      </div>
    </div>
  );
}

export function BarList({
  items,
  formatValue,
  className,
}: {
  items: { label: ReactNode; value: number; color?: string }[];
  formatValue?: (v: number) => string;
  className?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className={className}>
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-3 py-2">
          <div className="w-24 shrink-0 truncate text-sm text-ink-soft">{item.label}</div>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-canvas-deep">
            <div
              className="progress-fill h-full rounded-full"
              style={{
                width: `${(item.value / max) * 100}%`,
                backgroundColor: item.color ?? "#4a51c2",
              }}
            />
          </div>
          <div className="w-7 shrink-0 text-end text-sm font-semibold text-ink-soft">
            {formatValue ? formatValue(item.value) : item.value}
          </div>
        </div>
      ))}
    </div>
  );
}
