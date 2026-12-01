import { Notice } from "../ui/controls";
import { SectionHead } from "../ui/presentation";
import { useId, useState } from "react";
export type Series = {
  name: string;
  values: (number | null)[];
  pattern?: boolean;
};
export function ChartWithTable({
  title,
  labels,
  series,
  format,
  line = false,
  unit = "บาท",
}: {
  title: string;
  labels: string[];
  series: Series[];
  format: (value: number | null) => string;
  line?: boolean;
  unit?: string;
}) {
  const [selected, setSelected] = useState("แตะหรือโฟกัสจุดข้อมูลเพื่อดูค่า");
  const [tableOpen, setTableOpen] = useState(false);
  const id = useId(),
    values = series
      .flatMap((s) => s.values)
      .filter((v): v is number => v !== null);
  const low = Math.min(0, ...values),
    high = Math.max(unit === "บาท" ? 100 : 1, ...values),
    span = high - low;
  const chartWidth = Math.max(360, labels.length * 70);
  const x = (i: number) => 60 + ((i + 0.5) * (chartWidth - 90)) / labels.length,
    y = (v: number) => 220 - ((v - low) / span) * 180;
  const colors = ["var(--primary)", "var(--positive)", "var(--muted)"];
  return (
    <section className="surface chart-section">
      <SectionHead title={<span id={id}>{title}</span>} />
      <p className="muted">
        หน่วย: {unit} · N/A = ไม่มีข้อมูลหรือไม่มีฐานคำนวณ
      </p>
      <ul className="chart-legend">
        {series.map((s, i) => (
          <li key={s.name}>
            <span data-pattern={s.pattern || i > 0 ? "true" : undefined} style={{ background: colors[i % 3], color: colors[i % 3] }} aria-hidden="true" />
            {s.name}
            {s.pattern || i > 0 ? " (เส้นประ)" : ""}
          </li>
        ))}
      </ul>
      <p className="chart-scroll-hint">เลื่อนกราฟแนวนอนเพื่อดูครบทุกเดือน · ดูค่าจริงในตารางด้านล่าง</p>
      <div
        className="chart-scroll"
        role="region"
        aria-label={`กราฟ ${title}`}
        tabIndex={0}
      >
        <svg
          style={{ minWidth: chartWidth }}
          className="history-chart"
          viewBox={`0 0 ${chartWidth} 265`}
          role="img"
          aria-labelledby={`${id} ${id}-desc`}
        >
          <desc id={`${id}-desc`}>
            ดูค่าทั้งหมดในตาราง {title} ด้านล่าง
            แตะหรือใช้แป้นพิมพ์กับจุดข้อมูลเพื่อดูค่า
          </desc>
          {[low, (high + low) / 2, high].map((v, i) => (
            <g key={i}>
              <line
                x1="60"
                x2={chartWidth - 30}
                y1={y(v)}
                y2={y(v)}
                stroke="var(--border)"
              />
              <text x="55" y={y(v) - 5} textAnchor="end">
                {unit === "บาท"
                  ? new Intl.NumberFormat("th-TH", {
                      notation: "compact",
                      maximumFractionDigits: 1,
                    }).format(v / 100)
                  : `${(v * 100).toLocaleString("th-TH", { maximumFractionDigits: 1 })}%`}
              </text>
            </g>
          ))}
          {series.map((s, j) => (
            <g key={s.name} fill={colors[j % 3]} stroke={colors[j % 3]}>
              {s.values.map((v, i) =>
                v === null ? null : (
                  <g
                    key={i}
                    tabIndex={0}
                    onFocus={() =>
                      setSelected(`${labels[i]} · ${s.name}: ${format(v)}`)
                    }
                    onClick={() =>
                      setSelected(`${labels[i]} · ${s.name}: ${format(v)}`)
                    }
                    aria-label={`${labels[i]} ${s.name} ${format(v)}`}
                  >
                    <title>
                      {labels[i]} · {s.name}: {format(v)}
                    </title>
                    {line ? (
                      <>
                        {i > 0 && s.values[i - 1] !== null && (
                          <line
                            x1={x(i - 1)}
                            y1={y(s.values[i - 1]!)}
                            x2={x(i)}
                            y2={y(v)}
                            strokeWidth="2"
                            strokeDasharray={s.pattern || j > 0 ? "7 5" : undefined}
                          />
                        )}
                        <circle cx={x(i)} cy={y(v)} r={s.pattern ? 5 : 3} fill={j > 0 ? "var(--surface)" : undefined} />

                      </>
                    ) : (
                      <rect
                        x={x(i) - 24 + (j * 48) / series.length}
                        y={Math.min(y(0), y(v))}
                        rx="3"
                        fill={j > 0 ? "var(--surface)" : undefined}
                        strokeDasharray={s.pattern || j > 0 ? "7 5" : undefined}
                        width={40 / series.length}
                        height={Math.max(1, Math.abs(y(0) - y(v)))}
                      />
                    )}
                    <circle cx={x(i)} cy={y(v)} r="22" fill="transparent" stroke="none" />
                  </g>
                ),
              )}
            </g>
          ))}
          {labels.map((label, i) => (
            <text key={label} x={x(i)} y="248" textAnchor="middle">
              {label.slice(2)}
            </text>
          ))}
        </svg>
      </div>
      <Notice>{values.length ? selected : "N/A · ยังไม่มีข้อมูลหรือเดือนก่อนหน้าสำหรับเปรียบเทียบ"}</Notice>
      <button
        type="button"
        className="chart-data-toggle"
        aria-expanded={tableOpen}
        aria-controls={`${id}-table`}
        onClick={() => setTableOpen(!tableOpen)}
      >
        {tableOpen ? "ซ่อนตารางข้อมูล" : `ดูตารางข้อมูล (${labels.length} เดือน)`}
      </button>
      <div
        id={`${id}-table`}
        hidden={!tableOpen}
        className="table-scroll"
        role="region"
        aria-label={`ตาราง ${title}`}
        tabIndex={0}
      >
        <table>
          <caption>
            {title} · {unit}
          </caption>
          <thead>
            <tr>
              <th scope="col">เดือน (ค.ศ.)</th>
              {series.map((s) => (
                <th scope="col" key={s.name}>
                  {s.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {labels.map((label, i) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {series.map((s) => (
                  <td key={s.name}>{format(s.values[i])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
