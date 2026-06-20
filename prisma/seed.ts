import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password || password.length < 12) {
    throw new Error("Set ADMIN_USERNAME and an ADMIN_PASSWORD of at least 12 characters.");
  }

  const user = await prisma.user.upsert({
    where: { username },
    update: { role: "ADMIN", passwordHash: await bcrypt.hash(password, 12) },
    create: { username, role: "ADMIN", passwordHash: await bcrypt.hash(password, 12) }
  });

  const defaults = [
    ["Personal", "#5B6BF9", "Sparkles"],
    ["Work", "#F97352", "Briefcase"],
    ["Milestone", "#17A673", "Flag"]
  ];
  for (const [name, color, icon] of defaults) {
    await prisma.category.upsert({
      where: { userId_name: { userId: user.id, name } },
      update: {},
      create: { userId: user.id, name, color, icon }
    });
  }
}

main().finally(() => prisma.$disconnect());

