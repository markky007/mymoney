import type { CSSProperties, ReactNode } from "react";

export function SectionHead({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="section-head">
      <div>
        <h2>{title}</h2>
        {description && <p className="muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  detail,
  progress,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  progress?: { percent: number | null; label: string };
  tone?: "default" | "featured" | "positive" | "over";
}) {
  return (
    <div
      className={`metric-card metric-${tone}`}
      data-mobile-wide={typeof value === "string" && value.length >= 11 ? "true" : undefined}
      data-very-wide={typeof value === "string" && value.length >= 12 ? "true" : undefined}
      data-wide={typeof value === "string" && value.length >= 10 ? "true" : undefined}
    >
      <span>{label}</span>
      <strong>{value}</strong>
      {progress && (
        <div className={`progress${tone === "over" ? " over" : ""}`} role="img" aria-label={progress.label}>
          <i style={{ "--p": Math.min(100, Math.max(0, progress.percent ?? 0)) / 100 } as CSSProperties} />
        </div>
      )}
      {detail && <small>{detail}</small>}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <header className="page-head">
      <div className="page-title">
        <h1>{title}</h1>
        <p className="muted">{description}</p>
      </div>
      {children}
    </header>
  );
}

export function Toolbar({ label, children }: { label: string; children: ReactNode }) {
  return <section className="filters" aria-label={label}>{children}</section>;
}
