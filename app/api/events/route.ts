import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { eventSchema } from "@/lib/validation";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await db.event.findMany({
    where: { userId: user.id },
    include: { category: true },
    orderBy: { startAt: "asc" }
  }));
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = eventSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  if (parsed.data.categoryId) {
    const category = await db.category.findFirst({ where: { id: parsed.data.categoryId, userId: user.id } });
    if (!category) return NextResponse.json({ error: "Invalid category." }, { status: 400 });
  }
  return NextResponse.json(await db.event.create({
    data: { ...parsed.data, userId: user.id },
    include: { category: true }
  }), { status: 201 });
}

