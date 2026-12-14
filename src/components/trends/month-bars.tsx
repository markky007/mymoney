"use client";
import { useId } from "react";

export type BarItem = {
  month: string;
  short: string;
  value: number | null;
  marker?: number | null;
  over?: boolean;
  caption: string;
};

/** Touch-friendly month columns: every column is a button, no horizontal scroll. */
export function MonthBars({
  title,
  items,
  selected,
  onSelect,
  markerLabel,
}: {
  title: string;
  items: BarItem[];
  selected: string | null;
  onSelect: (month: string) => void;
  markerLabel?: string;
}) {
  const id = useId();
  const gradient = `${id.replace(/[^a-zA-Z0-9_-]/g, "")}-fill`;
  const max =
    Math.max(...items.flatMap((i) => [i.value ?? 0, i.marker ?? 0])) || 1;
  const pct = (v: number) => `${Math.min(100, (v / max) * 100)}%`;
  const y = (v: number) => 100 - Math.min(100, (v / max) * 100);
  const x = (i: number) => ((i + 0.5) / items.length) * 100;
  // Consecutive known months form one area; a month without data breaks the line instead of drawing zero.
  const segments: { i: number; v: number }[][] = [];
  items.forEach((item, i) => {
    if (item.value === null) { segments.push([]); return; }
    if (!segments.length) segments.push([]);
    segments[segments.length - 1].push({ i, v: item.value });
  });
  const runs = segments.filter((run) => run.length >= 2);
  return (
    <div className="month-bars" role="group" aria-labelledby={id}>
      <p id={id} className="month-bars-title">{title}</p>
      {markerLabel && (
        <p className="month-bars-key" aria-hidden="true">
          <i className="key-bar" />ยอดจริง (พื้นที่)<i className="key-marker" />{markerLabel}
        </p>
      )}
      <div className="month-bars-plot" style={{ "--cols": items.length } as React.CSSProperties}>
        <svg className="month-area" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--primary)" stopOpacity="0.38" />
              <stop offset="1" stopColor="var(--chart-area-end)" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[0, 25, 50, 75, 100].map((line) => <line key={line} className="month-grid" x1="0" x2="100" y1={line} y2={line} />)}
          {runs.map((run) => {
            const line = run.map((p, n) => `${n ? "L" : "M"}${x(p.i)} ${y(p.v)}`).join(" ");
            return (
              <g key={run[0].i}>
                <path d={`${line} L${x(run[run.length - 1].i)} 100 L${x(run[0].i)} 100 Z`} fill={`url(#${gradient})`} />
                <path d={line} className="month-line" />
              </g>
            );
          })}
        </svg>
        {items.map((item) => (
          <button
            key={item.month}
            type="button"
            className="month-bar-col"
            aria-pressed={selected === item.month}
            aria-label={item.caption}
            onClick={() => onSelect(item.month)}
          >
            <span className="month-bar-track" aria-hidden="true">
              {item.marker != null && item.marker > 0 && (
                <span className="month-bar-marker" style={{ bottom: pct(item.marker) }} />
              )}
              {item.value === null ? (
                <span className="month-bar-na" />
              ) : (
                <span
                  className="month-bar-dot"
                  data-over={item.over ? "true" : undefined}
                  style={{ bottom: pct(item.value) }}
                />
              )}
            </span>
            <span className="month-bar-label" aria-hidden="true">{item.short}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
