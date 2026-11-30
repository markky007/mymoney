export const dynamic = "force-dynamic";

export default async function Home() {
  await requireAccess();
  return <main><h1>MyMoney</h1><p>ระบบอยู่ระหว่างเตรียมพร้อมใช้งาน</p></main>;
}
import { requireAccess } from "@/lib/server/guard";

