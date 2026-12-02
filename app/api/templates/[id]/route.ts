import { db } from "@/lib/server/db";
import { isCaptionParams, templateName } from "@/lib/mograph/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };
const notFound = () => Response.json({ error: "Template not found" }, { status: 404 });

export async function GET(_: Request, { params }: Ctx) {
  const t = db().get((await params).id);
  return t ? Response.json(t) : notFound();
}

export async function PUT(req: Request, { params }: Ctx) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return Response.json({ error: "Invalid template" }, { status: 400 });
  const name = body.name === undefined ? undefined : templateName(body.name);
  if (name === null || (body.params !== undefined && !isCaptionParams(body.params)))
    return Response.json({ error: "Invalid template" }, { status: 400 });
  const t = db().update((await params).id, { name, params: body.params });
  return t ? Response.json(t) : notFound();
}

export async function DELETE(_: Request, { params }: Ctx) {
  return db().remove((await params).id) ? new Response(null, { status: 204 }) : notFound();
}
