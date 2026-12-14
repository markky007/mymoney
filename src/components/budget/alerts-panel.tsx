import type { Summary } from "@/lib/domain/models";
import { formatMoney } from "@/lib/domain/money";
import { sumSafe } from "@/lib/domain/totals";

type Alert = { id: string; tone: "danger" | "warning"; title: string; detail: string; href?: string };

/** Month alerts derived only from the summary: over-budget categories, income deficit, over-allocated salary. */
export function AlertsPanel({ data, navigate }: { data: Summary; navigate: (path: string) => void }) {
  const alerts: Alert[] = [];
  for (const row of data.rows) {
    if (row.kind !== "expense" || row.budgetSatang <= 0 || row.remainingSatang >= 0) continue;
    alerts.push({
      id: `over-${row.categoryId}`,
      tone: "danger",
      title: `${row.name} เกินงบ`,
      detail: `เกิน ${formatMoney(-row.remainingSatang)} · ใช้ ${formatMoney(row.actualSatang)} จากงบ ${formatMoney(row.budgetSatang)}`,
      href: `/transactions?month=${data.month}&kind=expense&categoryId=${encodeURIComponent(row.categoryId)}`,
    });
  }
  const remaining = sumSafe([data.incomeSatang, -data.expenseSatang, -data.savingSatang]);
  if (remaining < 0) {
    alerts.push({
      id: "deficit",
      tone: "danger",
      title: "รายจ่ายและเงินเก็บเกินรายได้",
      detail: `ขาด ${formatMoney(-remaining)} จากรายได้เดือนนี้`,
    });
  }
  if ((data.unallocatedSatang ?? 0) < 0) {
    alerts.push({
      id: "allocation",
      tone: "warning",
      title: "จัดสรรงบเกินเงินเดือน",
      detail: `เกิน ${formatMoney(-(data.unallocatedSatang ?? 0))} ปรับงบรายหมวดให้พอดีเงินเดือน`,
    });
  }
  return (
    <aside className="surface alerts-panel" aria-label="การแจ้งเตือนเดือนนี้">
      <div className="section-head">
        <div>
          <h2>แจ้งเตือน</h2>
          <p className="muted">{alerts.length ? `${alerts.length} รายการที่ควรตรวจ` : "ไม่มีรายการผิดปกติ"}</p>
        </div>
      </div>
      {alerts.length ? (
        <ul className="alert-list">
          {alerts.map((alert) => (
            <li key={alert.id} className="alert" data-tone={alert.tone} role="status">
              <strong>{alert.title}</strong>
              <span>{alert.detail}</span>
              {alert.href && (
                <a href={alert.href} onClick={(event) => { event.preventDefault(); navigate(alert.href!); }}>ดูรายการ</a>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="alert-clear"><i aria-hidden="true" />ทุกหมวดอยู่ในงบและรายได้ครอบคลุมรายจ่าย</p>
      )}
    </aside>
  );
}
