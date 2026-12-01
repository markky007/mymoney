import type { Summary } from "@/lib/domain/models";
import { formatMoney } from "@/lib/domain/money";
import { formatMonth } from "@/lib/domain/calendar";
import { sumSafe } from "@/lib/domain/totals";
import { ExpenseCategoryIcon } from "./expense-category-icon";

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
    { label: "คงเหลือจากรายได้เดือนนี้", amount: Math.max(0, remaining), tone: "remaining" },
  ];
  const categories = data.rows.filter(row => row.kind === "expense" && row.actualSatang > 0)
    .sort((a, b) => b.actualSatang - a.actualSatang || a.name.localeCompare(b.name, "th"));
  const topCategories = categories.slice(0, 5);
  const otherAmount = sumSafe(categories.slice(5).map(row => row.actualSatang));
  const transactionsPath = `/transactions?month=${data.month}&kind=expense`;
  return (
    <section className="month-hero" aria-labelledby="month-hero-title">
      <div className="hero-overview">
        <div className="hero-heading">
          <div><p className="hero-eyebrow">เงินเข้าไปไหน · {formatMonth(data.month)}</p>
            <h2 id="month-hero-title">ทุกบาท มีภาพรวม</h2></div>
          <button onClick={editSalary}>แก้เงินเดือน</button>
        </div>
        <div className="hero-income">
          <span>รายได้รวมเดือนนี้</span>
          <strong>{formatMoney(data.incomeSatang)}</strong>
          <p>เงินเดือน {formatMoney(data.salarySatang ?? 0)} <span aria-hidden="true">·</span> รายได้เสริม {formatMoney(data.extraSatang)}</p>
        </div>
        <div className="hero-flow-heading"><h3>สัดส่วนจากรายได้รวม</h3><span className="muted">หน่วย: บาท</span></div>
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
        {!!data.futureRecurringCount && <p className="hero-footnote">รวมรายการประจำในอนาคต {data.futureRecurringCount} รายการ · {formatMoney(data.futureRecurringSatang ?? 0)}</p>}
      </div>
      <div className="hero-categories">
        <div><p className="hero-eyebrow">ใช้ไปกับอะไร</p><h3>สัดส่วนค่าใช้จ่าย</h3><p className="muted">เทียบกับยอดใช้จ่ายทั้งหมด</p></div>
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
        </ul> : <div className="hero-empty"><ExpenseCategoryIcon name="ค่าใช้จ่าย" /><p>ยังไม่มีค่าใช้จ่ายในเดือนนี้</p><small>เมื่อเพิ่มรายการ จะแสดงสัดส่วนแต่ละหมวดที่นี่</small></div>}
        <a className="hero-all" href={transactionsPath} onClick={event => { event.preventDefault(); navigate(transactionsPath); }}>ดูรายการใช้จ่ายทั้งหมด <span aria-hidden="true">↗</span></a>
      </div>
    </section>
  );
}
