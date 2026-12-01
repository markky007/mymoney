import { handle } from "@/lib/server/http";
import { historicalMetrics } from "@/lib/server/history";
import { bangkokToday, monthOf } from "@/lib/domain/calendar";
export const GET = (request: Request) =>
  handle(request, async (env) => {
    const params = new URL(request.url).searchParams;
    return historicalMetrics(
      env.DB,
      params.get("month") ?? monthOf(bangkokToday()),
      params.get("year") ?? undefined,
      params.get("categoryId") ?? undefined,
    );
  });
