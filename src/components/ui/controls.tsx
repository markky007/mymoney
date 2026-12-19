"use client";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import { api } from "@/lib/client/api";
import type { Category } from "@/lib/domain/models";
import { bangkokToday } from "@/lib/domain/calendar";
import { useSheetDrag } from "./use-sheet-drag";
import { ExpenseCategoryIcon } from "../budget/expense-category-icon";

const FieldErrors = createContext<Record<string, string>>({});
export class FieldError extends Error {
  constructor(
    public field: string,
    message: string,
  ) {
    super(message);
  }
}
export function FieldMessage({ name, id }: { name: string; id?: string }) {
  const errors = useContext(FieldErrors);
  return errors[name] ? (
    <small className="field-message" id={id ?? `field-error-${name}`}>
      {errors[name]}
    </small>
  ) : null;
}

export function Notice({
  children,
  error = false,
}: {
  children: ReactNode;
  error?: boolean;
}) {
  return (
    <div
      className={`notice${error ? " error" : ""}`}
      role={error ? "alert" : "status"}
    >
      {children}
      {error &&
        typeof children === "string" &&
        children.includes("เข้าสู่ระบบ") && (
          <p>
            <a href="/login" target="_blank" rel="noreferrer">
              เข้าสู่ระบบอีกครั้งในแท็บใหม่
            </a>{" "}
            แล้วกลับมาลองบันทึกต่อ
          </p>
        )}
    </div>
  );
}
export function EmptyState({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <svg className="empty-icon" aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 4h16v16H4zM4 14h5l2 2h2l2-2h5" />
      </svg>
      <h2>{title}</h2>
      {children && <div className="empty-content">{children}</div>}
    </div>
  );
}
export function Loading({ layout = "summary", label = "กำลังโหลดข้อมูล" }: { layout?: "summary" | "month" | "transactions" | "shell" | "form" | "analytics" | "charts" | "settings" | "categories" | "recurring"; label?: string }) {
  if (layout === "month") return (
    <div className="loading month-loading month-overview" data-layout="month" role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      <div className="metrics hero-summary" aria-hidden="true">
        {[0, 1, 2].map(index => <div className="metric-card" key={index}><i /><i className="skeleton-money" /><i /></div>)}
      </div>
      <div className="hero-detail-grid" aria-hidden="true">
        <div className="surface alerts-panel">
          <div className="section-head"><i /></div>
          <i /><i />
        </div>
        <div className="hero-main">
        <div className="surface">
          <div className="section-head"><i /></div>
          <div className="income-strip">{[0, 1, 2].map(index => <div key={index}><i /><i className="skeleton-money" /></div>)}</div>
          <i className="skeleton-flow" />
          <div className="hero-stats">{[0, 1, 2].map(index => <div key={index}><i /><i className="skeleton-money" /><i /></div>)}</div>
          <i />
        </div>
        <div className="surface">
          <div className="section-head"><i /></div>
          {[0, 1, 2, 3, 4].map(index => <div className="skeleton-category-row" key={index}><i className="skeleton-icon" /><i /><i /></div>)}
        </div>
        </div>
      </div>
      <div className="skeleton-budget-heading" aria-hidden="true"><i /><i /></div>
      <div className="budget-grid" aria-hidden="true">
        {[4, 2].map((count, index) => <div className="surface budget-panel" key={index}>
          <div className="section-head"><i /></div>
          {Array.from({ length: count }, (_, row) => <div className="budget-row skeleton-budget-row" key={row}>
            <div className="skeleton-category"><i className="skeleton-icon" /><i /></div>
            <div className="budget-amount"><i className="skeleton-money" /><i /><i className="progress" /></div>
            <span><i /><i /></span>
          </div>)}
        </div>)}
      </div>
      <div className="surface recent-card" aria-hidden="true">
        <div className="section-head"><i /></div>
        {[0, 1, 2, 3, 4].map(index => <div className="entry" key={index}>
          <div className="entry-info"><i /><i /></div>
          <div className="entry-meta"><i /></div>
          <i className="amount skeleton-money" />
          <div className="entry-actions"><i /></div>
        </div>)}
      </div>
    </div>
  );
  if (layout === "transactions") return (
    <div className="loading transactions-loading" data-layout="transactions" role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      <section className="filters" aria-hidden="true">
        {[0, 1].map(index => <div className="skeleton-filter-field" key={index}><i /><i className="skeleton-filter-control" /></div>)}
        <i className="skeleton-filter-control" />
      </section>
      <section className="list-totals" aria-hidden="true">
        {[0, 1, 2].map(index => <span key={index}><i /><i className="skeleton-money" /></span>)}
      </section>
      <div className="surface transactions-panel" aria-hidden="true">
        <div className="section-head"><i /></div>
        {[0, 1, 2, 3, 4].map(index => <div className="entry" key={index}>
          <div className="entry-info"><i /></div>
          <div className="entry-meta"><i /></div>
          <i className="amount skeleton-money" />
          <div className="entry-actions"><i /></div>
          {index === 0 && <i className="entry-note" />}
        </div>)}
      </div>
    </div>
  );
  if (layout === "analytics" || layout === "charts") return (
    <div className="loading analytics-loading" data-layout={layout} role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      {layout === "analytics" && <div className="skeleton-controls" aria-hidden="true"><i /><i /><i /></div>}
      <div className="metrics" aria-hidden="true">{[0, 1, 2].map(index => <div className="metric-card" key={index}><i /><i className="skeleton-money" /><i /></div>)}</div>
      <div className="chart-grid" aria-hidden="true">{[0, 1, 2, 3].map(index => <section className="surface chart-section" key={index}><div className="section-head"><i /></div><i /><div className="skeleton-chart" /><i className="skeleton-filter-control" /></section>)}</div>
    </div>
  );
  if (layout === "recurring") return (
    <div className="loading recurring-loading" data-layout={layout} role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      {[0, 1, 2].map(index => <div className="entry" aria-hidden="true" key={index}><div className="entry-info"><i /></div><i className="amount skeleton-money" /><div className="entry-meta"><i /></div><div className="entry-actions"><i /></div></div>)}
    </div>
  );
  if (layout === "settings" || layout === "categories") return (
    <div className="loading settings-loading" data-layout={layout} role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      <div className="section-tabs" aria-hidden="true"><i /><i /></div>
      <section className="surface" aria-hidden="true"><div className="section-head"><i /></div>
        {layout === "categories" ? [0, 1, 2, 3, 4, 5].map(index => <div className="category-row" key={index}><div className="category-heading"><i className="skeleton-filter-control" /><div className="category-info"><i /><i /></div></div><div className="category-actions"><i className="skeleton-filter-control" /><i className="skeleton-filter-control" /></div></div>) : <div className="skeleton-overview"><i /><i className="skeleton-filter-control" /><i /></div>}
      </section>
      <section className="surface" aria-hidden="true"><div className="section-head"><i /></div>{[0, 1].map(index => <div className="entry" key={index}><div className="entry-info"><i /></div><i className="amount skeleton-money" /><div className="entry-meta"><i /></div><div className="entry-actions"><i /></div></div>)}</section>
    </div>
  );
  return (
    <div className="loading" data-layout={layout} role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      <div className="skeleton-controls" aria-hidden="true"><i /><i /><i /></div>
      <div className="skeleton-overview" aria-hidden="true"><i /><i /><i /></div>
      <div className="skeleton-content" aria-hidden="true"><i /><i /><i /><i /></div>
    </div>
  );
}
export function MoneyInput({
  label = "จำนวนเงิน (บาท)",
  value,
  onChange,
  initialFocus = false,
  hint,
  hero = false,
  ...props
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  initialFocus?: boolean;
  hint?: string;
  /** Large amount field for the main task of a sheet. */
  hero?: boolean;
}) {
  const id = useId(),
    errors = useContext(FieldErrors),
    name = props.name ?? "amountSatang";
  const input = (
    <input
      {...props}
      name={name}
      aria-invalid={!!errors[name]}
      id={id}
      inputMode="decimal"
      enterKeyHint="done"
      type="text"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      // Editing an existing amount should replace it, not append to it.
      onFocus={(event) => event.currentTarget.select()}
      autoComplete="off"
      data-initial-focus={initialFocus ? "" : undefined}
      aria-describedby={[hint ? `${id}-help` : "", errors[name] ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined}
    />
  );
  return (
    <label htmlFor={id} className={hero ? "money-hero" : undefined}>
      {label}
      {hero ? (
        <span className="money-hero-field">
          <span aria-hidden="true">฿</span>
          {input}
        </span>
      ) : (
        input
      )}
      {hint && <small id={`${id}-help`}>{hint}</small>}
      <FieldMessage name={name} id={`${id}-error`} />
    </label>
  );
}
export function Segmented({
  label,
  options,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  options: readonly (readonly [string, string])[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const index = Math.max(0, options.findIndex(([option]) => option === value));
  return (
    <div
      className="segmented"
      role="group"
      aria-label={label}
      style={{ "--seg-count": options.length, "--seg-index": index } as CSSProperties}
    >
      <span className="segmented-thumb" aria-hidden="true" />
      {options.map(([option, text]) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          className={value === option ? "selected" : ""}
          disabled={disabled}
          onClick={() => option !== value && onChange(option)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
export function DateField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const [{ today, yesterday }] = useState(() => ({
    today: bangkokToday(),
    yesterday: bangkokToday(new Date(Date.now() - 86_400_000)),
  }));
  return (
    <div className="date-field">
    <label htmlFor={id}>
      วันที่ (ค.ศ.)
      <input
        id={id}
        name="occurredOn"
        type="date"
        min="1000-01-01"
        max="9999-12-31"
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
    <div className="quick-dates" role="group" aria-label="เลือกวันที่เร็ว">
      {[
        [today, "วันนี้"],
        [yesterday, "เมื่อวาน"],
      ].map(([date, label]) => (
        <button key={date} type="button" aria-pressed={value === date} onClick={() => onChange(date)}>
          {label}
        </button>
      ))}
    </div>
    </div>
  );
}
export function CategorySelect({
  categories,
  kind,
  value,
  onChange,
  originalId,
}: {
  categories: Category[];
  kind: string;
  value: string;
  onChange: (value: string) => void;
  originalId?: string | null;
}) {
  const choices = categories.filter(
    (c) => c.kind === kind && (!c.archivedAt || c.id === originalId),
  );
  // One tap per choice (a select needs open, pick, confirm) and every category stays visible.
  return (
    <fieldset className="category-chips">
      <legend>หมวด</legend>
      <div className="chip-grid">
        {choices.map((c, index) => (
          <label className="chip" key={c.id}>
            <input
              type="radio"
              name="categoryId"
              value={c.id}
              required={index === 0}
              checked={value === c.id}
              onChange={() => onChange(c.id)}
            />
            <span>
              <ExpenseCategoryIcon name={c.name} kind={c.kind === "saving" ? "saving" : "expense"} inline />
              {c.name}
              {c.archivedAt ? " (เก็บถาวร)" : ""}
            </span>
          </label>
        ))}
      </div>
      {choices.length === 0 && <small>เพิ่มหมวดได้ในหน้าตั้งค่า</small>}
      <FieldMessage name="categoryId" />
    </fieldset>
  );
}
const EXIT_FALLBACK_MS = 260;
/**
 * Exit animation for sheets: the parent keeps the Modal mounted, flips `closing`, and unmounts it in
 * `onExited`. Every way of closing (button, Esc, drag, save) should go through the parent's `exit()`.
 */
export function useExit() {
  const [closing, setClosing] = useState(false);
  return { closing, exit: () => setClosing(true), reset: () => setClosing(false) };
}
export function Modal({
  title,
  children,
  onClose,
  panel = false,
  pending = false,
  closing = false,
  onExited,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  panel?: boolean;
  pending?: boolean;
  closing?: boolean;
  onExited?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId(),
    exited = useRef(onExited);
  useEffect(() => {
    exited.current = onExited;
  });
  // Every dialog is a bottom sheet on phones; on desktop only the side panel is draggable.
  const drag = useSheetDrag(onClose, () => !closing && !pending && (panel || window.matchMedia("(max-width: 767px)").matches));
  useEffect(() => {
    if (!closing) return;
    const el = ref.current;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      exited.current?.();
    };
    const timer = setTimeout(finish, EXIT_FALLBACK_MS);
    const ended = (event: AnimationEvent) => {
      if (event.target === el) finish();
    };
    el?.addEventListener("animationend", ended);
    return () => {
      clearTimeout(timer);
      el?.removeEventListener("animationend", ended);
    };
  }, [closing]);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null,
      viewport = window.visualViewport;
    function resize() {
      if (!ref.current || !viewport) return;
      ref.current.style.maxHeight = `${viewport.height}px`;
      // CSS anchors sheets to the visual viewport so the keyboard never covers them.
      ref.current.style.setProperty("--vv-height", `${viewport.height}px`);
      ref.current.style.setProperty("--vv-top", `${viewport.offsetTop}px`);
      ref.current.style.setProperty("--vv-bottom", `${Math.max(0, window.innerHeight - viewport.offsetTop - viewport.height)}px`);
    }
    ref.current?.showModal();
    // showModal() focuses the first control (the close button); move to the field the task starts with.
    ref.current?.querySelector<HTMLElement>("[data-initial-focus]")?.focus();
    resize();
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    return () => {
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={panel ? "entry-panel" : ""}
      data-closing={closing ? "" : undefined}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending && !closing) onClose();
      }}
      onKeyDown={(event) => {
        // Keep Tab inside the dialog even when its content does not scroll (browsers otherwise hand focus to the page).
        if (event.key !== "Tab" || !ref.current) return;
        const items = [...ref.current.querySelectorAll<HTMLElement>(
          'a[href], button, input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])',
        )].filter((item) => !(item as HTMLButtonElement).disabled && item.getClientRects().length > 0);
        const first = items[0], last = items.at(-1);
        if (!first || !last) return;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }}
      onClick={(event) => {
        // A tap on the dimmed page above a sheet closes it, like the close button.
        if (!panel || pending || closing || event.target !== ref.current) return;
        const box = ref.current.getBoundingClientRect();
        if (event.clientY < box.top || event.clientX < box.left) onClose();
      }}
    >
      <header className="dialog-head" {...drag}>
        <span className="sheet-grabber" aria-hidden="true" />
        <h2 id={id}>{title}</h2>
        <button type="button" onClick={onClose} disabled={pending || closing}>
          ปิด
        </button>
      </header>
      {children}
    </dialog>
  );
}
export function ConfirmDialog({
  title,
  children,
  onConfirm,
  onClose,
  pending,
  confirmLabel = "ยืนยัน",
  cancelLabel = "ยกเลิก",
  tone = "danger",
}: {
  title: string;
  children: ReactNode;
  onConfirm: () => void;
  onClose: () => void;
  pending?: boolean;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
}) {
  return (
    <Modal title={title} onClose={onClose} pending={pending}>
      <div>{children}</div>
      <div className="actions">
        <button onClick={onClose} disabled={pending}>
          {cancelLabel}
        </button>
        <button className={tone} onClick={onConfirm} disabled={pending}>
          {pending ? "กำลังดำเนินการ…" : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
export function DiscardDialog({
  onDiscard,
  onClose,
}: {
  onDiscard: () => void;
  onClose: () => void;
}) {
  return (
    <ConfirmDialog
      title="ทิ้งการแก้ไขที่ยังไม่บันทึก?"
      confirmLabel="ทิ้งการแก้ไข"
      cancelLabel="กลับไปแก้ต่อ"
      onConfirm={onDiscard}
      onClose={onClose}
    >
      สิ่งที่กรอกไว้จะหายไป
    </ConfirmDialog>
  );
}
export function useMutation() {
  const [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const intent = useRef<{ payload: string; key: string } | null>(null);
  const lock = useRef(false);
  async function run(
    path: string,
    method: string,
    body: unknown,
    onSuccess: () => void | Promise<void>,
  ) {
    if (lock.current) return;
    const payload = JSON.stringify({ path, method, body });
    if (intent.current?.payload !== payload)
      intent.current = { payload, key: crypto.randomUUID() };
    lock.current = true;
    setPending(true);
    setError("");
    try {
      await api(path, { method, body, key: intent.current.key });
      intent.current = null;
      await onSuccess();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "ยังบันทึกไม่ได้ ข้อมูลที่กรอกยังอยู่",
      );
    } finally {
      lock.current = false;
      setPending(false);
    }
  }
  return { run, pending, error, setError };
}
export function Form({
  children,
  submit,
  className = "",
}: {
  children: ReactNode;
  submit: (form: HTMLFormElement) => Promise<void> | void;
  className?: string;
}) {
  const [error, setError] = useState(""),
    [fields, setFields] = useState<Record<string, string>>({});
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setError("");
    setFields({});
    try {
      await submit(form);
    } catch (error) {
      const field = error instanceof FieldError ? error.field : "amountSatang";
      const message = (error as Error).message;
      setError(message);
      setFields({ [field]: message });
      const named = form.elements.namedItem(field);
      // Radio groups come back as a RadioNodeList: focus the first option.
      const control = (named instanceof RadioNodeList ? named[0] : named) as HTMLElement | null;
      (
        control ?? form.querySelector<HTMLElement>("input,select,textarea")
      )?.focus();
    }
  }
  return (
    <FieldErrors.Provider value={fields}>
      <form className={className} onSubmit={onSubmit}>
        {error && <Notice error>{error}</Notice>}
        {children}
      </form>
    </FieldErrors.Provider>
  );
}
