import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ArrowLeft, CalendarDays, ShieldCheck, Users } from "lucide-react";

export default async function AdminPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/app");
  const users = await db.user.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { events: true, categories: true } } }
  });
  const [eventCount, recentEvents] = await Promise.all([
    db.event.count(),
    db.event.findMany({
      take: 30,
      orderBy: { updatedAt: "desc" },
      include: { user: { select: { username: true } }, category: { select: { name: true } } }
    })
  ]);
  return <main className="admin-page">
    <header><Link href="/app" className="back-link"><ArrowLeft size={17} /> Back to calendar</Link><div className="brand"><span className="brand-mark">D</span> Daymark Admin</div></header>
    <div className="eyebrow">Private administration</div><h1>Site overview</h1>
    <div className="admin-stats"><article><Users /><strong>{users.length}</strong><span>Registered users</span></article><article><CalendarDays /><strong>{eventCount}</strong><span>Total events</span></article><article><ShieldCheck /><strong>Active</strong><span>Access controls</span></article></div>
    <section className="admin-table-wrap"><h2>Users</h2><table className="admin-table"><thead><tr><th>Username</th><th>Role</th><th>Joined</th><th>Last login</th><th>Events</th><th>Categories</th></tr></thead><tbody>{users.map(item => <tr key={item.id}><td><strong>{item.username}</strong></td><td><span className={`role ${item.role.toLowerCase()}`}>{item.role}</span></td><td>{item.createdAt.toLocaleDateString()}</td><td>{item.lastLoginAt?.toLocaleString() ?? "Never"}</td><td>{item._count.events}</td><td>{item._count.categories}</td></tr>)}</tbody></table></section>
    <section className="admin-table-wrap"><h2>Recent event activity</h2><table className="admin-table"><thead><tr><th>User</th><th>Event</th><th>Category</th><th>Status</th><th>Starts</th><th>Updated</th></tr></thead><tbody>{recentEvents.map(event => <tr key={event.id}><td><strong>{event.user.username}</strong></td><td>{event.title}</td><td>{event.category?.name ?? "—"}</td><td><span className="role">{event.status}</span></td><td>{event.startAt.toLocaleString()}</td><td>{event.updatedAt.toLocaleString()}</td></tr>)}</tbody></table></section>
    <p className="admin-note">Administrative access includes user and event oversight. Publish a clear privacy policy stating this before inviting public registrations, and add an audit log before delegating administrator access.</p>
  </main>;
}
