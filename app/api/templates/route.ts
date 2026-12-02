import { db } from "@/lib/server/db";
import { isCaptionParams, templateName } from "@/lib/mograph/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(db().list());
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const name = templateName(body?.name);
  if (!name || !isCaptionParams(body?.params)) return Response.json({ error: "Invalid template" }, { status: 400 });
  return Response.json(db().create(name, body.params), { status: 201 });
}
