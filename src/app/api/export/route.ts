import { getCloudflareContext } from "@opennextjs/cloudflare";
import { accessConfig, verifyAccess } from "@/lib/server/access";
import {
  exportColumns,
  readExport,
  serializeCsv,
  type CsvTable,
} from "@/lib/server/exports";
import { bangkokToday } from "@/lib/domain/calendar";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const { env } = getCloudflareContext();
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  try {
    await verifyAccess(
      request.headers.get("Cf-Access-Jwt-Assertion"),
      accessConfig(env),
    );
  } catch {
    return Response.json(
      { error: "กรุณาเข้าสู่ระบบอีกครั้ง" },
      { status: 401, headers },
    );
  }
  const format = new URL(request.url).searchParams.get("format") ?? "json";
  if (format !== "json" && !Object.hasOwn(exportColumns, format))
    return Response.json(
      { error: "รูปแบบไม่ถูกต้อง" },
      { status: 400, headers },
    );
  try {
    const backup = await readExport(env.DB);
    const json = format === "json";
    const name = `mymoney-${json ? "backup" : format}-${bangkokToday()}.${json ? "json" : "csv"}`;
    return new Response(
      json
        ? JSON.stringify(backup, null, 2)
        : serializeCsv(format as CsvTable, backup.tables[format]),
      {
        headers: {
          ...headers,
          "Content-Type": json
            ? "application/json; charset=utf-8"
            : "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${name}"`,
        },
      },
    );
  } catch {
    return Response.json(
      { error: "ส่งออกไม่สำเร็จ กรุณาลองอีกครั้ง" },
      { status: 500, headers },
    );
  }
}
