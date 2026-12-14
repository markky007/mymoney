import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MyMoney · จัดสรรเงินรายเดือน",
    short_name: "MyMoney",
    description: "จัดงบ บันทึกรายจ่าย และแยกเงินเก็บในแต่ละเดือน",
    start_url: "/month",
    display: "standalone",
    background_color: "#121212",
    theme_color: "#121212",
    lang: "th",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
  };
}
