"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/client/api";
import {
  bangkokToday,
  formatMonth,
  monthOf,
  parseMonth,
} from "@/lib/domain/calendar";
import { formatMoney } from "@/lib/domain/money";
import type {
  Category,
  Entry,
  EntryList,
  Settings,
  Summary,
} from "@/lib/domain/models";
import { ThemeToggle } from "./ui/theme-toggle";
import { PageHeader, SectionHead, Toolbar } from "./ui/presentation";
import { Loading, Notice, EmptyState } from "./ui/controls";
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
export function FinanceApp() {
  const pathname = usePathname(),
    search = useSearchParams(),
    router = useRouter();
  const rawUrl = `${pathname}?${search.toString()}`;
  const [acceptedUrl, setAcceptedUrl] = useState(rawUrl),
    [state, setState] = useState<State>({ status: "loading" });
  const [entry, setEntry] = useState<Entry | "new" | null>(null),
    [message, setMessage] = useState("");
  const dirty = useRef(false),
    version = useRef(0),
    currentUrl = useRef(rawUrl);
  const onDirty = useCallback((value: boolean) => {
    dirty.current = value;
  }, []);
  const url = new URL(acceptedUrl, "https://app.invalid"),
    view = url.pathname === "/" ? "/month" : url.pathname;
  const selectedMonth = url.searchParams.get("month") ?? monthOf(bangkokToday());
  const month = view === "/trends" && selectedMonth < "2026-12" ? "2026-12" : selectedMonth;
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
    setMessage("");
  }, [rawUrl, router]);
  const load = useCallback(
    async (signal?: AbortSignal) => {
      const requestVersion = ++version.current;
      const requestUrl = new URL(acceptedUrl, "https://app.invalid");
      const month =
        requestUrl.searchParams.get("month") ?? monthOf(bangkokToday());
      const query = requestUrl.searchParams.toString(),
        view = requestUrl.pathname === "/" ? "/month" : requestUrl.pathname;
      setState({ status: "loading" });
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
        if (requestVersion === version.current && !signal?.aborted)
          setState({ status: "error", message: (error as Error).message });
      }
    },
    [acceptedUrl],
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
    await load();
  }, [load]);
  function navigate(path: string) {
    if (
      dirty.current &&
      !window.confirm(
        "มีข้อมูลที่ยังไม่บันทึก ต้องการทิ้งข้อมูลและเปลี่ยนหน้าหรือไม่?",
      )
    )
      return;
    dirty.current = false;
    const target = new URL(path, "https://app.invalid");
    if (!target.searchParams.has("month"))
      target.searchParams.set("month", month);
    router.push(`${target.pathname}?${target.searchParams}`);
  }
  function editEntry(value: Entry | "new") {
    if (dirty.current) {
      setMessage(
        "กรุณาบันทึกหรือยกเลิกการแก้ไขที่กำลังทำก่อนเพิ่มหรือแก้รายการ",
      );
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
  const data =
    state.status === "ready" && state.url === acceptedUrl ? state.data : null;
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
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2" />
                  </>
                )}
              </svg>
              {tab.label}
            </a>
          ))}
        </nav>
        <ThemeToggle />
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
            <label>
              <span className="month-label">เลือกเดือน (ค.ศ.)</span>
              <span className="month-field">
                <span className="month-value" aria-hidden="true">
                  <span>{title}</span>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M7 3v4m10-4v4M3 11h18" />
                  </svg>
                </span>
                <input
                  type="month"
                  min={view === "/trends" ? "2026-12" : "1000-01"}
                  max="9999-12"
                  value={month}
                  onChange={(event) => {
                    if (event.target.value)
                      navigate(
                        `${view}?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(query)), month: event.target.value })}`,
                      );
                  }}
                />
              </span>
            </label>
            <button onClick={() => navigate(`${view}?month=${currentMonth}`)}>
              เดือนปัจจุบัน
            </button>
            {month !== currentMonth && (
              <p className="muted">กำลังดูเดือนอื่น · แก้ไขได้เฉพาะเดือนนั้น</p>
            )}
          </div>
        )}
          {data &&
            !data.setup &&
            (view === "/month" || view === "/transactions") && (
              <button className="primary" onClick={() => editEntry("new")}>
                เพิ่มรายการ
              </button>
            )}
        </PageHeader>
        {message && <Notice>{message}</Notice>}
        {(state.status === "loading" ||
          (state.status === "ready" && state.url !== acceptedUrl)) && (
          <Loading layout={view === "/month" ? "month" : view === "/transactions" ? "transactions" : view === "/trends" ? "analytics" : url.searchParams.get("section") === "categories" ? "categories" : "settings"} />
        )}
        {state.status === "error" && (
          <Notice error>
            {state.message}
            <div className="actions">
              <button onClick={() => void refresh()}>ลองอีกครั้ง</button>
              <button onClick={() => navigate(`/month?month=${currentMonth}`)}>
                กลับเดือนปัจจุบัน
              </button>
            </div>
          </Notice>
        )}
        {data &&
          (view === "/settings" ? (
            <SettingsView
              data={data.settings}
              categories={data.categories}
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
                setMessage(
                  "เตรียมเดือนแล้ว · ตั้งงบเดือนนี้หรือเพิ่มรายการได้เลย",
                );
                await refresh();
              }}
            />
          ) : view === "/month" ? (
            <MonthView
              key={month}
              data={data.summary}
              refresh={refresh}
              editEntry={editEntry}
              onDirty={onDirty}
              navigate={navigate}
            />
          ) : (
            <>
              <Toolbar label="ตัวกรองรายการ">
                <label>
                  ประเภท
                  <select
                    value={
                      url.searchParams.get("kind") ??
                      url.searchParams.get("type") ??
                      ""
                    }
                    onChange={(event) => filter("kind", event.target.value)}
                  >
                    <option value="">ทุกประเภท</option>
                    <option value="expense">ใช้จ่าย</option>
                    <option value="saving">เก็บ/ลงทุน</option>
                    <option value="income">รายได้</option>
                  </select>
                </label>
                {url.searchParams.get("type") !== "income" && (
                  <label>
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
        <footer>MyMoney · งบเดือนปฏิทิน ไม่มีการยกยอดคงเหลือ</footer>
      </main>
      {entry && data && (
        <EntryPanel
          key={entry === "new" ? "new" : entry.id}
          entry={entry === "new" ? undefined : entry}
          month={month}
          categories={data.categories}
          onClose={() => setEntry(null)}
          onSaved={async () => {
            setMessage("บันทึกรายการแล้ว");
            await refresh();
          }}
          onDirty={onDirty}
        />
      )}
    </div>
  );
}
