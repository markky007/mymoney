const icons = [
  { match: /อาหาร|เครื่องดื่ม|กิน|food|drink|coffee/i, path: "M4 3v5a3 3 0 0 0 6 0V3M7 3v18M16 21V3c4 2 4 9 0 9" },
  { match: /ที่พัก|บ้าน|เช่า|คอนโด|home|rent/i, path: "m3 10 9-7 9 7M5 9v12h14V9M9 21v-8h6v8" },
  { match: /เดินทาง|รถ|น้ำมัน|ขนส่ง|travel|transport|fuel/i, path: "m5 6-2 6v7h18v-7l-2-6ZM3 12h18M7 16h1m8 0h1M6 19v2m12-2v2" },
  { match: /ไฟฟ้า|ค่าไฟ|สาธารณูปโภค|electric|utilities/i, path: "m13 2-9 12h7l-1 8 10-12h-7Z" },
  { match: /ค่าน้ำ|ประปา|water/i, path: "M12 3C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-12ZM8 15a4 4 0 0 0 4 4" },
  { match: /โทรศัพท์|อินเทอร์เน็ต|เน็ต|มือถือ|phone|internet/i, path: "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM10 18h4" },
  { match: /สุขภาพ|รักษา|หมอ|ประกัน|health|medical|insurance/i, path: "M5 4h14v16H5ZM9 12h6m-3-3v6" },
  { match: /เรียน|ศึกษา|หนังสือ|education|book/i, path: "M12 5C8 2 5 3 3 4v16c3-2 6-1 9 1 3-2 6-3 9-1V4c-2-1-5-2-9 1ZM12 5v16" },
  { match: /บันเทิง|พักผ่อน|สมาชิก|ดูหนัง|netflix|spotify|subscription/i, path: "M3 5h18v14H3ZM8 5v14m8-14v14M3 10h5m-5 4h5m8-4h5m-5 4h5" },
  { match: /ช้อป|ซื้อ|เสื้อ|shopping|clothes/i, path: "M5 7h14l2 14H3ZM8 8V6a4 4 0 0 1 8 0v2" },
  { match: /ผ่อน|หนี้|บัตร|loan|debt|credit/i, path: "M3 5h18v14H3ZM3 10h18M7 15h3" },
];

export function ExpenseCategoryIcon({ name, kind = "expense", inline = false }: {
  name: string;
  kind?: "expense" | "saving" | "income";
  inline?: boolean;
}) {
  const fallback = kind === "saving"
    ? "M4 17 10 11l4 4 6-7M15 8h5v5"
    : kind === "income"
      ? "M12 19V5m-6 6 6-6 6 6"
      : "M5 3h14v18l-3-2-4 2-4-2-3 2ZM8 8h8m-8 4h8m-8 4h4";
  const path = (kind === "expense" ? icons.find((icon) => icon.match.test(name))?.path : undefined) ?? fallback;
  return (
    <svg className={`expense-category-icon${inline ? " inline" : ""}`} width="20" height="20" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={path} />
    </svg>
  );
}
