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
  const max =
    Math.max(...items.flatMap((i) => [i.value ?? 0, i.marker ?? 0])) || 1;
  const pct = (v: number) => `${Math.min(100, (v / max) * 100)}%`;
  return (
    <div className="month-bars" role="group" aria-labelledby={id}>
      <p id={id} className="month-bars-title">{title}</p>
      {markerLabel && (
        <p className="month-bars-key" aria-hidden="true">
          <i className="key-bar" />ยอดจริง<i className="key-marker" />{markerLabel}
        </p>
      )}
      <div className="month-bars-plot" style={{ "--cols": items.length } as React.CSSProperties}>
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
                  className="month-bar-fill"
                  data-over={item.over ? "true" : undefined}
                  style={{ height: item.value > 0 ? `max(4px, ${pct(item.value)})` : "2px" }}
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
