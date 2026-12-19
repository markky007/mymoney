"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/client/api";
import {
  bangkokToday,
  formatMonth,
  monthOf,
  nextMonth,
  parseMonth,
  previousMonth,
} from "@/lib/domain/calendar";
import { HISTORY_START } from "@/lib/domain/history";
import { formatMoney } from "@/lib/domain/money";
import type {
  Category,
  Entry,
  EntryList,
  Settings,
  Summary,
} from "@/lib/domain/models";
import { PageHeader, SectionHead, Toolbar } from "./ui/presentation";
import { DiscardDialog, Loading, Notice, EmptyState } from "./ui/controls";
import { haptic } from "./ui/gesture";
import { usePullRefresh } from "./ui/use-pull-refresh";
import { useSwipeMonth } from "./ui/use-swipe-month";
import { MonthView } from "./budget/month-view";
import { SettingsView } from "./settings-view";
import { TrendsView } from "./trends/trends-view";
import { FirstUse } from "./first-use";
import { EntryPanel } from "./transactions/entry-panel";
import { TransactionList } from "./transactions/transaction-list";

type Data = {
  categories: Category[];
  settings: Settings;
  summary: Summary;
  list?: EntryList;
  setup: boolean;
};
type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: Data; url: string };
const tabs = [
  { path: "/month", label: "เดือนนี้" },
  { path: "/transactions", label: "รายการ" },
  { path: "/trends", label: "แนวโน้ม" },
  { path: "/settings", label: "ตั้งค่า" },
];
const subscribeNothing = () => () => {};
const viewOf = (target: string) => {
  const path = new URL(target, "https://app.invalid").pathname;
  return path === "/" ? "/month" : path;
};
// Safari and Firefox on desktop render type="month" as a plain text field.
function monthInputSupported() {
  const probe = document.createElement("input");
  probe.setAttribute("type", "month");
  return probe.type === "month";
}
const chevron = (direction: "left" | "right") => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={direction === "left" ? "m14.5 6-6 6 6 6" : "m9.5 6 6 6-6 6"} />
  </svg>
);
export function FinanceApp() {
  const pathname = usePathname(),
    search = useSearchParams(),
    router = useRouter();
  const rawUrl = `${pathname}?${search.toString()}`;
  const [acceptedUrl, setAcceptedUrl] = useState(rawUrl),
    [state, setState] = useState<State>({ status: "loading" });
  const [entry, setEntry] = useState<Entry | "new" | null>(null),
    [pendingNav, setPendingNav] = useState<string | null>(null),
    [toast, setToast] = useState<{ id: number; text: string; tone: "default" | "error"; leaving?: boolean } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dismissToast = useCallback((id?: number) => {
    // Let the exit animation play before the node goes away; a newer toast is never removed by an older timer.
    setToast((current) => (current && (id === undefined || current.id === id) ? { ...current, leaving: true } : current));
    setTimeout(() => setToast((current) => (current?.leaving && (id === undefined || current.id === id) ? null : current)), 180);
  }, []);
  const notify = useCallback((text: string, tone: "default" | "error" = "default") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    const id = Date.now();
    if (tone === "default") haptic();
    setToast({ id, text, tone });
    toastTimer.current = setTimeout(() => dismissToast(id), tone === "error" ? 9000 : 4500);
  }, [dismissToast]);
  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);
  const monthInput = useSyncExternalStore(subscribeNothing, monthInputSupported, () => true);
  const dirty = useRef(false),
    version = useRef(0),
    currentUrl = useRef(rawUrl);
  const onDirty = useCallback((value: boolean) => {
    dirty.current = value;
  }, []);
  const url = new URL(acceptedUrl, "https://app.invalid"),
    view = url.pathname === "/" ? "/month" : url.pathname;
  const selectedMonth = url.searchParams.get("month") ?? monthOf(bangkokToday());
  const trendsClamped = view === "/trends" && selectedMonth < HISTORY_START;
  const month = trendsClamped ? HISTORY_START : selectedMonth;
  const minMonth = view === "/trends" ? HISTORY_START : "1000-01";
  const query = url.searchParams.toString();
  const currentMonth = monthOf(bangkokToday());
  useEffect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      if (dirty.current) event.preventDefault();
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, []);
  useEffect(() => {
    if (rawUrl === currentUrl.current) return;
    if (
      dirty.current &&
      !window.confirm(
        "มีข้อมูลที่ยังไม่บันทึก ต้องการทิ้งข้อมูลและเปลี่ยนหน้าหรือไม่?",
      )
    ) {
      router.replace(currentUrl.current);
      return;
    }
    dirty.current = false;
    setEntry(null);
    currentUrl.current = rawUrl;
    setAcceptedUrl(rawUrl);
    setToast(null);
  }, [rawUrl, router]);
  const load = useCallback(
    async (signal?: AbortSignal, silent = false) => {
      const requestVersion = ++version.current;
      const requestUrl = new URL(acceptedUrl, "https://app.invalid");
      const month =
        requestUrl.searchParams.get("month") ?? monthOf(bangkokToday());
      const query = requestUrl.searchParams.toString(),
        view = requestUrl.pathname === "/" ? "/month" : requestUrl.pathname;
      // A silent reload (after a save) keeps the current page on screen and swaps in fresh data.
      // Same page, other month/filter: keep the old content on screen (dimmed) instead of a skeleton flash.
      if (!silent) setState((previous) => (previous.status === "ready" && viewOf(previous.url) === view ? previous : { status: "loading" }));
      try {
        parseMonth(month);
        const [categories, settings, setup] = await Promise.all([
          api<Category[]>("/categories", { signal }),
          api<Settings>("/settings", { signal }),
          api<{ available: boolean }>("/setup", { signal }),
        ]);
        const onboarding =
          setup.available && categories.length === 0 && view === "/month";
        if (!onboarding && (view === "/month" || view === "/transactions"))
          await api(`/months/${month}/prepare`, {
            method: "POST",
            key: `prepare-month-${month}`,
            signal,
          });
        const summary = await api<Summary>(`/months/${month}`, { signal });
        const list =
          view === "/transactions"
            ? await api<EntryList>(
                `/transactions?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(query)), month })}`,
                { signal },
              )
            : undefined;
        if (requestVersion === version.current && !signal?.aborted)
          setState({
            status: "ready",
            url: acceptedUrl,
            data: { categories, settings, summary, list, setup: onboarding },
          });
      } catch (error) {
        if (requestVersion === version.current && !signal?.aborted) {
          if (silent) notify(`โหลดข้อมูลล่าสุดไม่สำเร็จ · ${(error as Error).message}`, "error");
          else setState({ status: "error", message: (error as Error).message });
        }
      }
    },
    [acceptedUrl, notify],
  );
  useEffect(() => {
    const controller = new AbortController(),
      counter = version;
    void Promise.resolve().then(() => {
      if (!controller.signal.aborted) return load(controller.signal);
    });
    return () => {
      controller.abort();
      counter.current++;
    };
  }, [load]);
  const refresh = useCallback(async () => {
    await load(undefined, true);
  }, [load]);
  function navigate(path: string) {
    // A sheet instead of window.confirm: the native dialog is the least app-like thing on a phone.
    if (dirty.current) setPendingNav(path);
    else go(path);
  }
  function go(path: string) {
    dirty.current = false;
    const target = new URL(path, "https://app.invalid");
    if (!target.searchParams.has("month"))
      target.searchParams.set("month", month);
    router.push(`${target.pathname}?${target.searchParams}`);
  }
  const ptr = usePullRefresh(refresh, state.status === "ready");
  const swipe = useSwipeMonth((direction) => {
    if (view === "/settings" || (direction < 0 ? month <= minMonth : month >= "9999-12")) return;
    navigate(`${view}?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(query)), month: direction < 0 ? previousMonth(month) : nextMonth(month) })}`);
  });
  function editEntry(value: Entry | "new") {
    if (dirty.current) {
      notify("กรุณาบันทึกหรือยกเลิกการแก้ไขที่กำลังทำก่อนเพิ่มหรือแก้รายการ");
      return;
    }
    setEntry(value);
  }
  function filter(name: string, value: string) {
    const params = new URLSearchParams(query);
    params.set("month", month);
    if (name === "kind") {
      params.delete("categoryId");
      params.delete("type");
      params.delete("kind");
      if (value === "income") params.set("type", "income");
      else if (value) {
        params.set("kind", value);
        params.set("type", "expense");
      }
    } else if (value) params.set(name, value);
    else params.delete(name);
    navigate(`/transactions?${params}`);
  }
  let title = "เดือนไม่ถูกต้อง";
  try {
    title = formatMonth(month);
  } catch {
    /* The request error supplies a recovery action below. */
  }
  const fresh =
    state.status === "ready" && state.url === acceptedUrl ? state.data : null;
  const stale =
    !fresh && state.status === "ready" && viewOf(state.url) === view ? state.data : null;
  const data = fresh ?? stale;
  const refreshing = !fresh && !!stale;
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        ข้ามไปเนื้อหา
      </a>
      <aside className="sidebar">
        <a
          className="brand"
          href={`/month?month=${month}`}
          onClick={(event) => {
            event.preventDefault();
            navigate("/month");
          }}
        >
          MyMoney<span>จัดสรรให้ชีวิตทุกเดือน</span>
        </a>
        <nav aria-label="เมนูหลัก" style={{ "--nav-index": Math.max(0, tabs.findIndex((t) => t.path === view)) } as React.CSSProperties}>
          <span className="nav-indicator" aria-hidden="true" data-hidden={!tabs.some((t) => t.path === view)} />
          {tabs.map((tab, index) => (
            <a
              key={tab.path}
              href={`${tab.path}?month=${month}`}
              aria-current={view === tab.path ? "page" : undefined}
              onClick={(event) => {
                event.preventDefault();
                navigate(tab.path);
              }}
            >
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              >
                {index === 0 ? (
                  <>
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M7 3v4m10-4v4M3 11h18" />
                  </>
                ) : index === 1 ? (
                  <>
                    <rect x="5" y="3" width="14" height="18" rx="2" />
                    <path d="M8 8h8M8 12h8M8 16h5" />
                  </>
                ) : index === 2 ? (
                  <path d="M4 4v16h16M7 15l4-5 4 2 5-7" />
                ) : (
                  <>
                    <path d="M4 6h9m4 0h3M4 12h3m4 0h9M4 18h11m4 0h1" />
                    <circle cx="15" cy="6" r="2" />
                    <circle cx="9" cy="12" r="2" />
                    <circle cx="17" cy="18" r="2" />
                  </>
                )}
              </svg>
              {tab.label}
            </a>
          ))}
        </nav>
        <p className="sidebar-note">
          THB · Asia/Bangkok
          <br />
          พื้นที่การเงินส่วนตัวของคุณ
        </p>
      </aside>
      <main id="main" tabIndex={-1} data-view={view}>
        <PageHeader title={view === "/settings" ? "ตั้งค่า" : view === "/trends" ? "แนวโน้ม" : view === "/transactions" ? "รายการ" : "ภาพรวมเดือน"}
          description={view === "/settings" ? "ตั้งค่าเริ่มต้นและหมวดงบของคุณ" : title}>
        {view !== "/settings" && (
          <div className="month-bar">
            <div className="month-stepper">
              <button
                type="button"
                className="step"
                aria-label="เดือนก่อนหน้า"
                disabled={month <= minMonth}
                title={month <= minMonth && view === "/trends" ? "แนวโน้มเริ่มตั้งแต่ธันวาคม 2026" : undefined}
                onClick={() => navigate(`${view}?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(query)), month: previousMonth(month) })}`)}
              >
                {chevron("left")}
              </button>
              <label>
                <span className="month-label">เลือกเดือน (ค.ศ.)</span>
                <span className="month-field" data-native={monthInput ? undefined : "false"}>
                  <span className="month-value" aria-hidden="true">
                    <span>{title}</span>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                      <rect x="3" y="5" width="18" height="16" rx="2" />
                      <path d="M7 3v4m10-4v4M3 11h18" />
                    </svg>
                  </span>
                  <input
                    type="month"
                    min={minMonth}
                    max="9999-12"
                    value={month}
                    placeholder="YYYY-MM"
                    pattern="\d{4}-\d{2}"
                    onChange={(event) => {
                      if (/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(event.target.value) && event.target.value >= minMonth)
                        navigate(
                          `${view}?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(query)), month: event.target.value })}`,
                        );
                    }}
                  />
                </span>
              </label>
              <button
                type="button"
                className="step"
                aria-label="เดือนถัดไป"
                disabled={month >= "9999-12"}
                onClick={() => navigate(`${view}?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(query)), month: nextMonth(month) })}`)}
              >
                {chevron("right")}
              </button>
            </div>
            {month !== currentMonth && (
              <div className="month-context">
                <button onClick={() => navigate(`${view}?month=${currentMonth}`)}>
                  เดือนปัจจุบัน
                </button>
                <p className="muted">กำลังดูเดือนอื่น · แก้ไขได้เฉพาะเดือนนั้น</p>
              </div>
            )}
          </div>
        )}
          {data &&
            !data.setup &&
            (view === "/month" || view === "/transactions") && (
              <button className="primary fab" onClick={() => editEntry("new")}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                เพิ่มรายการ
              </button>
            )}
        </PageHeader>
        {view === "/trends" && (
          <p className="muted month-note">
            {trendsClamped
              ? `แนวโน้มเริ่มตั้งแต่ ${formatMonth(HISTORY_START)} จึงแสดงเดือนนั้นแทน`
              : `แนวโน้มเริ่มตั้งแต่ ${formatMonth(HISTORY_START)}`}
          </p>
        )}
        {refreshing && <div className="refresh-bar" aria-hidden="true" />}
        {!data && (state.status === "loading" ||
          (state.status === "ready" && state.url !== acceptedUrl)) && (
          <Loading layout={view === "/month" ? "month" : view === "/transactions" ? "transactions" : view === "/trends" ? "analytics" : url.searchParams.get("section") === "categories" ? "categories" : "settings"} />
        )}
        {state.status === "error" && (
          <Notice error>
            {state.message}
            <div className="actions">
              <button onClick={() => void load()}>ลองอีกครั้ง</button>
              <button onClick={() => navigate(`/month?month=${currentMonth}`)}>
                กลับเดือนปัจจุบัน
              </button>
            </div>
          </Notice>
        )}
        {data && (
        <div className="view-body" key={`${view}:${data.summary.month}`} inert={refreshing} aria-busy={refreshing} {...swipe}>
          {(view === "/settings" ? (
            <SettingsView
              data={data.settings}
              categories={data.categories}
              notify={notify}
              refresh={refresh}
              onDirty={onDirty}
              initialSection={url.searchParams.get("section") ?? "general"}
              navigate={navigate}
            />
          ) : view === "/trends" ? (
            <TrendsView
              month={month}
              query={query}
              categories={data.categories}
              navigate={navigate}
              onDirty={onDirty}
            />
          ) : data.setup ? (
            <FirstUse
              month={month}
              defaultSalary={data.settings.defaultSalarySatang}
              onDirty={onDirty}
              done={async () => {
                notify("เตรียมเดือนแล้ว · ตั้งงบเดือนนี้หรือเพิ่มรายการได้เลย");
                await refresh();
              }}
            />
          ) : view === "/month" ? (
            <MonthView
              key={data.summary.month}
              data={data.summary}
              notify={notify}
              refresh={refresh}
              editEntry={editEntry}
              onDirty={onDirty}
              navigate={navigate}
            />
          ) : (
            <>
              <Toolbar label="ตัวกรองรายการ">
                <div className="type-filter section-tabs" role="group" aria-label="ประเภท">
                  {[
                    ["", "ทั้งหมด"],
                    ["expense", "ใช้จ่าย"],
                    ["saving", "เก็บ/ลงทุน"],
                    ["income", "รายได้"],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={
                        (url.searchParams.get("kind") ?? url.searchParams.get("type") ?? "") === value
                      }
                      onClick={() => filter("kind", value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {url.searchParams.get("type") !== "income" && (
                  <div className="category-rail" role="group" aria-label="หมวด" data-no-swipe>
                    {[{ id: "", name: "ทุกหมวด" }, ...data.categories.filter((c) => !url.searchParams.get("kind") || c.kind === url.searchParams.get("kind"))].map((c) => (
                      <button key={c.id} type="button" aria-pressed={(url.searchParams.get("categoryId") ?? "") === c.id} onClick={() => filter("categoryId", c.id)}>
                        {c.name}
                      </button>
                    ))}
                  </div>
                )}
                {url.searchParams.get("type") !== "income" && (
                  <label className="category-filter">
                    หมวด
                    <select
                      value={url.searchParams.get("categoryId") ?? ""}
                      onChange={(event) =>
                        filter("categoryId", event.target.value)
                      }
                    >
                      <option value="">ทุกหมวด</option>
                      {data.categories
                        .filter(
                          (c) =>
                            !url.searchParams.get("kind") ||
                            c.kind === url.searchParams.get("kind"),
                        )
                        .map((c) => (
                          <option value={c.id} key={c.id}>
                            {c.name}
                            {c.archivedAt ? " (เก็บถาวร)" : ""}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
                <button
                  onClick={() => navigate(`/transactions?month=${month}`)}
                >
                  ล้างตัวกรอง
                </button>
              </Toolbar>
              {data.list && (
                <>
                  <section className="list-totals" aria-label="ยอดตามตัวกรอง">
                    <span>
                      รายได้{" "}
                      <strong>
                        {formatMoney(data.list.totals.incomeSatang)}
                      </strong>
                    </span>
                    <span>
                      ใช้จ่าย{" "}
                      <strong>
                        {formatMoney(data.list.totals.expenseSatang)}
                      </strong>
                    </span>
                    <span>
                      เก็บ/ลงทุน{" "}
                      <strong>
                        {formatMoney(data.list.totals.savingSatang)}
                      </strong>
                    </span>
                  </section>
                  <section className="surface transactions-panel">
                    <SectionHead title="รายการของเดือนนี้" description="แสดงรายการตามตัวกรองที่เลือก" />
                    {data.list.entries.length ? (
                      <TransactionList
                        groupByDate
                        entries={data.list.entries}
                        edit={editEntry}
                        refresh={refresh}
                        notify={notify}
                      />
                    ) : (
                      <EmptyState
                        title={
                          data.list.hasMonthlyEntries
                            ? "ไม่พบรายการที่ตรงกับตัวกรอง"
                            : "ยังไม่มีรายการในเดือนนี้"
                        }
                      >
                        เพิ่มรายการหรือล้างตัวกรองเพื่อดูข้อมูล
                      </EmptyState>
                    )}
                  </section>
                </>
              )}
            </>
          ))}
        </div>
        )}
        <footer>MyMoney · งบเดือนปฏิทิน ไม่มีการยกยอดคงเหลือ</footer>
      </main>
      {pendingNav && (
        <DiscardDialog
          onClose={() => setPendingNav(null)}
          onDiscard={() => {
            const target = pendingNav;
            setPendingNav(null);
            go(target);
          }}
        />
      )}
      <div className="ptr" ref={ptr} aria-hidden="true" />
      <div className="toast-region" role="status" aria-live="polite" aria-atomic="true">
        {toast && (
          <div className="toast" data-tone={toast.tone} data-leaving={toast.leaving ? "" : undefined} key={toast.id}>
            <span>{toast.text}</span>
            <button type="button" aria-label="ปิดข้อความแจ้ง" onClick={() => dismissToast(toast.id)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
        )}
      </div>
      {entry && data && (
        <EntryPanel
          key={entry === "new" ? "new" : entry.id}
          entry={entry === "new" ? undefined : entry}
          month={month}
          categories={data.categories}
          onClose={() => setEntry(null)}
          onSaved={async () => {
            notify("บันทึกรายการแล้ว");
            await refresh();
          }}
          onDeleted={async () => {
            notify("ลบรายการแล้ว");
            await refresh();
          }}
          onDirty={onDirty}
        />
      )}
    </div>
  );
}
