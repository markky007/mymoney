import type { Summary } from "@/lib/domain/models";
import { formatMoney } from "@/lib/domain/money";
import { formatMonth } from "@/lib/domain/calendar";
import { sumSafe } from "@/lib/domain/totals";
import { MetricCard, SectionHead } from "../ui/presentation";
import { EmptyState, Notice } from "../ui/controls";
import { ExpenseCategoryIcon } from "./expense-category-icon";
import { AlertsPanel } from "./alerts-panel";

const percent = (amount: number, total: number) => total > 0
  ? `${new Intl.NumberFormat("th-TH", { maximumFractionDigits: 1 }).format(amount / total * 100)}%`
  : "—";

export function MonthHero({ data, navigate, editSalary }: {
  data: Summary;
  navigate: (path: string) => void;
  editSalary: () => void;
}) {
  const remaining = sumSafe([data.incomeSatang, -data.expenseSatang, -data.savingSatang]);
  const segments = [
    { label: "ใช้จ่ายแล้ว", amount: data.expenseSatang, tone: "expense" },
    { label: "เก็บ / ลงทุนแล้ว", amount: data.savingSatang, tone: "saving" },
    { label: "เหลือจากรายได้", amount: Math.max(0, remaining), tone: "remaining" },
  ];
  const categories = data.rows.filter(row => row.kind === "expense" && row.actualSatang > 0)
    .sort((a, b) => b.actualSatang - a.actualSatang || a.name.localeCompare(b.name, "th"));
  const topCategories = categories.slice(0, 5);
  const otherAmount = sumSafe(categories.slice(5).map(row => row.actualSatang));
  const expenseBudget = data.expenseBudgetSatang ?? 0;
  const expenseLeft = data.expenseRemainingSatang ?? 0;
  const savingBudget = sumSafe(data.rows.filter(row => row.kind === "saving").map(row => row.budgetSatang));
  const budgetUsed = expenseBudget > 0 ? data.expenseSatang / expenseBudget * 100 : null;
  const transactionsPath = `/transactions?month=${data.month}&kind=expense`;
  return (
    <section className="month-hero" aria-label="ทุกบาท มีภาพรวม">
      <div className="metrics hero-summary" aria-label="สถานะงบเดือนนี้">
        <MetricCard
          label={expenseLeft < 0 ? "รายจ่ายเกินงบ" : "เหลือจากงบรายจ่าย"}
          value={formatMoney(Math.abs(expenseLeft))}
          detail={expenseBudget > 0
            ? `จากงบรายจ่าย ${formatMoney(expenseBudget)} · ใช้ไป ${percent(data.expenseSatang, expenseBudget)}`
            : "ยังไม่ได้ตั้งงบรายจ่ายเดือนนี้ ตั้งงบเพื่อดูว่าเหลือเท่าไร"}
          progress={expenseBudget > 0 ? { percent: budgetUsed, label: `ใช้ไป ${percent(data.expenseSatang, expenseBudget)} ของงบรายจ่าย` } : undefined}
          tone={expenseLeft < 0 ? "over" : "featured"}
        />
        <MetricCard
          label="ใช้จ่ายแล้ว"
          value={formatMoney(data.expenseSatang)}
          detail={`${percent(data.expenseSatang, data.incomeSatang)}${data.incomeSatang > 0 ? " ของรายได้เดือนนี้" : ""}`}
        />
        <MetricCard
          label="เก็บ / ลงทุนแล้ว"
          value={formatMoney(data.savingSatang)}
          detail={savingBudget > 0 ? `จากแผน ${formatMoney(savingBudget)} · ${percent(data.savingSatang, savingBudget)}` : `${percent(data.savingSatang, data.incomeSatang)}${data.incomeSatang > 0 ? " ของรายได้เดือนนี้" : ""}`}
          tone="positive"
        />
      </div>
      <div className="hero-detail-grid">
      <AlertsPanel data={data} navigate={navigate} />
      <div className="hero-main">
      <div className="surface hero-overview">
        <SectionHead title="รายได้และการใช้เงิน" description={formatMonth(data.month)}
          action={<button onClick={editSalary}>แก้เงินเดือน</button>} />
        <div className="income-strip" aria-label="ที่มาของรายได้เดือนนี้">
          <div className="hero-income"><span>รายได้รวมเดือนนี้</span><strong>{formatMoney(data.incomeSatang)}</strong></div>
          <div><span>เงินเดือน</span><strong>{formatMoney(data.salarySatang ?? 0)}</strong></div>
          <div><span>รายได้เสริม</span><strong>{formatMoney(data.extraSatang)}</strong></div>
        </div>
        <div className="hero-flow-heading"><p>สัดส่วนจากรายได้รวม</p><span className="muted">หน่วย: บาท</span></div>
        {data.incomeSatang > 0 && remaining >= 0 ? (
          <div className="hero-flow" aria-hidden="true">
            {segments.map(segment => <span key={segment.tone} className={`hero-fill-${segment.tone}`}
              style={{ width: `${segment.amount / data.incomeSatang * 100}%` }} />)}
          </div>
        ) : <p className="hero-flow-note">{remaining < 0 ? "ยอดใช้จ่ายและเก็บ / ลงทุนรวมเกินรายได้" : "ยังไม่มีรายได้ในเดือนนี้ จึงยังคำนวณสัดส่วนไม่ได้"}</p>}
        <dl className="hero-stats">
          {segments.map(segment => <div key={segment.tone} className={`hero-stat-${segment.tone}`}>
            <dt><i aria-hidden="true" className={`hero-fill-${segment.tone}`} />{segment.label}</dt>
            <dd>{formatMoney(segment.tone === "remaining" ? remaining : segment.amount)}</dd>
            <dd className="hero-percentage">{segment.tone === "remaining" && remaining < 0 ? "เงินขาดจากรายได้เดือนนี้" : `${percent(segment.amount, data.incomeSatang)}${data.incomeSatang > 0 ? " ของรายได้" : ""}`}</dd>
          </div>)}
        </dl>
        {remaining < 0 && <p className="hero-deficit" role="status">เงินขาด {formatMoney(Math.abs(remaining))} · ใช้จ่ายและเก็บ / ลงทุนเกินรายได้เดือนนี้</p>}
        <p className="hero-footnote">ยอดตามรายการที่บันทึก · คงเหลือเฉพาะรายได้เดือนนี้ ไม่ใช่ยอดบัญชีธนาคาร</p>
        {!!data.futureRecurringCount && <Notice>ยอดจริงรวมรายการประจำในอนาคต {data.futureRecurringCount} รายการ · {formatMoney(data.futureRecurringSatang ?? 0)}</Notice>}
      </div>
      <div className="surface hero-categories">
        <SectionHead title="สัดส่วนค่าใช้จ่าย" description="เทียบกับยอดใช้จ่ายทั้งหมด" />
        {topCategories.length ? <ul className="hero-category-list">
          {topCategories.map(row => <li key={row.categoryId}>
            <a href={`${transactionsPath}&categoryId=${encodeURIComponent(row.categoryId)}`}
              onClick={event => { event.preventDefault(); navigate(`${transactionsPath}&categoryId=${encodeURIComponent(row.categoryId)}`); }}>
              <ExpenseCategoryIcon name={row.name} />
              <span className="hero-category-detail"><span>{row.name}</span><span className="hero-category-track" aria-hidden="true"><i style={{ width: `${Math.min(100, row.actualSatang / (data.expenseSatang || 1) * 100)}%` }} /></span></span>
              <span className="hero-category-amount"><strong>{formatMoney(row.actualSatang)}</strong><small>{percent(row.actualSatang, data.expenseSatang)}</small></span>
            </a>
          </li>)}
          {otherAmount > 0 && <li className="hero-other"><span>อื่น ๆ ({categories.length - 5} หมวด)</span><span>{formatMoney(otherAmount)} <small>· {percent(otherAmount, data.expenseSatang)}</small></span></li>}
        </ul> : <EmptyState title="ยังไม่มีค่าใช้จ่ายในเดือนนี้">เมื่อเพิ่มรายการ จะแสดงสัดส่วนแต่ละหมวดที่นี่</EmptyState>}
        <a className="hero-all" href={transactionsPath} onClick={event => { event.preventDefault(); navigate(transactionsPath); }}>ดูรายการใช้จ่ายทั้งหมด <span aria-hidden="true">↗</span></a>
      </div>
      </div>
      </div>
    </section>
  );
}
