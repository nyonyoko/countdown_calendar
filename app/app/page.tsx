import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import Dashboard from "@/components/Dashboard";

export default async function AppPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const [events, categories] = await Promise.all([
    db.event.findMany({
      where: { userId: user.id },
      include: { category: true },
      orderBy: { startAt: "asc" }
    }),
    db.category.findMany({ where: { userId: user.id }, orderBy: { name: "asc" } })
  ]);
  return (
    <Dashboard
      user={user}
      initialEvents={events.map((event) => ({
        ...event,
        startAt: event.startAt.toISOString(),
        endAt: event.endAt.toISOString(),
        createdAt: event.createdAt.toISOString(),
        updatedAt: event.updatedAt.toISOString(),
        category: event.category ? {
          id: event.category.id,
          name: event.category.name,
          color: event.category.color,
          icon: event.category.icon,
          createdAt: event.category.createdAt.toISOString()
        } : null
      }))}
      initialCategories={categories.map((category) => ({
        ...category,
        createdAt: category.createdAt.toISOString()
      }))}
    />
  );
}
