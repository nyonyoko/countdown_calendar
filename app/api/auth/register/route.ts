import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { credentialsSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const parsed = credentialsSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  if (await db.user.findUnique({ where: { username: parsed.data.username } })) {
    return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
  }
  const user = await db.user.create({
    data: {
      username: parsed.data.username,
      passwordHash: await bcrypt.hash(parsed.data.password, 12),
      categories: {
        create: [
          { name: "Personal", color: "#5B6BF9", icon: "Sparkles" },
          { name: "Work", color: "#F97352", icon: "Briefcase" },
          { name: "Milestone", color: "#17A673", icon: "Flag" }
        ]
      }
    }
  });
  await createSession(user.id);
  return NextResponse.json({ ok: true }, { status: 201 });
}

