"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Archive, Briefcase, CalendarDays, Check, ChevronLeft, ChevronRight, CircleUserRound,
  Clock3, Flag, Grid2X2, List, LogOut, Menu, MoreHorizontal, Plus, Repeat2,
  Settings, Sparkles, Star, Tag, Trash2, X
} from "lucide-react";
import {
  addDays, addMonths, addWeeks, addYears, differenceInCalendarDays, differenceInMonths,
  differenceInYears, eachDayOfInterval, endOfMonth, endOfWeek,
  format, isSameDay, isSameMonth, startOfMonth, startOfWeek
} from "date-fns";

type Category = { id: string; name: string; color: string; icon: string; createdAt?: string };
type EventItem = {
  id: string; title: string; notes: string | null; startAt: string; endAt: string;
  isAllDay: boolean; repeatRule: string; repeatInterval: number; countdownBasis: string;
  status: string; color: string; icon: string; categoryId: string | null; category: Category | null;
  createdAt?: string; updatedAt?: string;
};
type User = { id: string; username: string; role: string };

const iconMap = { Sparkles, Briefcase, Flag, Star, Tag, CalendarDays, Clock3 };
const colors = ["#5B6BF9", "#F97352", "#17A673", "#E9A23B", "#B262D4", "#2D9CDB", "#EB5771"];

function EventIcon({ name, size = 20 }: { name: string; size?: number }) {
  const Icon = iconMap[name as keyof typeof iconMap] ?? Star;
  return <Icon size={size} />;
}

function occurrenceAroundNow(event: EventItem) {
  const start = new Date(event.startAt);
  const end = new Date(event.endAt);
  if (event.repeatRule === "NONE" || end >= new Date()) return { start, end };
  const now = new Date();
  const interval = Math.max(1, event.repeatInterval);
  const duration = end.getTime() - start.getTime();
  let next = start;
  if (event.repeatRule === "DAILY") {
    next = addDays(start, Math.ceil(differenceInCalendarDays(now, start) / interval) * interval);
  } else if (event.repeatRule === "WEEKLY") {
    next = addWeeks(start, Math.ceil(differenceInCalendarDays(now, start) / (7 * interval)) * interval);
  } else if (event.repeatRule === "MONTHLY") {
    next = addMonths(start, Math.ceil(differenceInMonths(now, start) / interval) * interval);
  } else if (event.repeatRule === "YEARLY") {
    next = addYears(start, Math.ceil(differenceInYears(now, start) / interval) * interval);
  }
  while (next.getTime() + duration < now.getTime()) {
    next = event.repeatRule === "DAILY" ? addDays(next, interval)
      : event.repeatRule === "WEEKLY" ? addWeeks(next, interval)
      : event.repeatRule === "MONTHLY" ? addMonths(next, interval) : addYears(next, interval);
  }
  return { start: next, end: new Date(next.getTime() + duration) };
}

function occursOn(event: EventItem, date: Date) {
  const first = new Date(event.startAt);
  const durationDays = Math.max(0, differenceInCalendarDays(new Date(event.endAt), first));
  for (let back = 0; back <= durationDays; back++) {
    const candidate = addDays(date, -back);
    if (candidate < new Date(first.getFullYear(), first.getMonth(), first.getDate())) continue;
    if (event.repeatRule === "NONE" && isSameDay(candidate, first)) return true;
    const interval = Math.max(1, event.repeatInterval);
    if (event.repeatRule === "DAILY" && differenceInCalendarDays(candidate, first) % interval === 0) return true;
    if (event.repeatRule === "WEEKLY" && differenceInCalendarDays(candidate, first) % (7 * interval) === 0) return true;
    if (event.repeatRule === "MONTHLY" && candidate.getDate() === first.getDate() && differenceInMonths(candidate, first) % interval === 0) return true;
    if (event.repeatRule === "YEARLY" && candidate.getDate() === first.getDate() && candidate.getMonth() === first.getMonth() && differenceInYears(candidate, first) % interval === 0) return true;
  }
  return false;
}

function relation(event: EventItem) {
  const now = new Date();
  const { start, end } = occurrenceAroundNow(event);
  const basis = event.countdownBasis === "END" ? end : start;
  const days = differenceInCalendarDays(basis, now);
  if (now >= start && now <= end) {
    const remaining = differenceInCalendarDays(end, now);
    return event.countdownBasis === "END"
      ? { number: Math.max(0, remaining), unit: remaining === 1 ? "day left" : "days left", tone: "current" }
      : { number: Math.max(0, differenceInCalendarDays(now, start)), unit: "days in", tone: "current" };
  }
  if (days > 0) return { number: days, unit: days === 1 ? "day to go" : "days to go", tone: "future" };
  const elapsed = Math.abs(days);
  return { number: elapsed, unit: elapsed === 1 ? "day ago" : "days ago", tone: "past" };
}

export default function Dashboard({ user, initialEvents, initialCategories }: {
  user: User; initialEvents: EventItem[]; initialCategories: Category[];
}) {
  const router = useRouter();
  const [events, setEvents] = useState(initialEvents);
  const [categories, setCategories] = useState(initialCategories);
  const [category, setCategory] = useState("all");
  const [section, setSection] = useState<"active" | "completed" | "archived">("active");
  const [view, setView] = useState<"grid" | "calendar" | "day">("grid");
  const [month, setMonth] = useState(new Date());
  const [day, setDay] = useState(new Date());
  const [modal, setModal] = useState<"event" | "category" | null>(null);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [mobileNav, setMobileNav] = useState(false);

  const filtered = useMemo(() => events.filter((event) =>
    event.status === section.toUpperCase() && (category === "all" || event.categoryId === category)
  ), [events, section, category]);

  async function changeStatus(event: EventItem, status: string) {
    const response = await fetch(`/api/events/${event.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status })
    });
    if (response.ok) {
      const updated = await response.json();
      setEvents((items) => items.map((item) => item.id === event.id ? updated : item));
    }
  }

  async function remove(event: EventItem) {
    if (!confirm(`Delete “${event.title}”?`)) return;
    const response = await fetch(`/api/events/${event.id}`, { method: "DELETE" });
    if (response.ok) setEvents((items) => items.filter((item) => item.id !== event.id));
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  function openNew(date?: Date) {
    setEditing(date ? {
      id: "", title: "", notes: "", startAt: date.toISOString(), endAt: date.toISOString(),
      isAllDay: true, repeatRule: "NONE", repeatInterval: 1, countdownBasis: "START",
      status: "ACTIVE", color: "#5B6BF9", icon: "Star", categoryId: null, category: null
    } : null);
    setModal("event");
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
        <div className="sidebar-top">
          <div className="brand"><span className="brand-mark">D</span> Daymark</div>
          <button className="icon-button mobile-only" onClick={() => setMobileNav(false)}><X size={20} /></button>
        </div>
        <nav className="side-nav">
          <button className={section === "active" ? "active" : ""} onClick={() => { setSection("active"); setView("grid"); }}><Grid2X2 /> Active moments <span>{events.filter(e => e.status === "ACTIVE").length}</span></button>
          <button className={section === "completed" ? "active" : ""} onClick={() => { setSection("completed"); setView("grid"); }}><Check /> Completed</button>
          <button className={section === "archived" ? "active" : ""} onClick={() => { setSection("archived"); setView("grid"); }}><Archive /> Archive</button>
        </nav>
        <div className="category-head"><span>Categories</span><button onClick={() => setModal("category")}><Plus size={16} /></button></div>
        <nav className="category-nav">
          <button className={category === "all" ? "active" : ""} onClick={() => setCategory("all")}><span className="category-dot all-dot" /> All events</button>
          {categories.map((item) => (
            <button className={category === item.id ? "active" : ""} key={item.id} onClick={() => setCategory(item.id)}>
              <span className="category-dot" style={{ background: item.color }} /> {item.name}
            </button>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="avatar">{user.username.slice(0, 2).toUpperCase()}</div>
          <div><strong>{user.username}</strong><small>{user.role === "ADMIN" ? "Administrator" : "Personal account"}</small></div>
          <button className="icon-button" onClick={logout} title="Sign out"><LogOut size={17} /></button>
        </div>
      </aside>
      <main className="workspace">
        <header className="app-header">
          <button className="icon-button mobile-only" onClick={() => setMobileNav(true)}><Menu /></button>
          <div>
            <div className="eyebrow">{format(new Date(), "EEEE, MMMM d")}</div>
            <h1>{section === "active" ? "Your moments" : section === "completed" ? "Completed" : "Archive"}</h1>
          </div>
          <div className="header-actions">
            <div className="view-switch">
              <button className={view === "grid" ? "active" : ""} onClick={() => setView("grid")}><Grid2X2 size={17} /></button>
              <button className={view === "calendar" || view === "day" ? "active" : ""} onClick={() => setView("calendar")}><CalendarDays size={17} /></button>
            </div>
            {user.role === "ADMIN" && <a href="/admin" className="icon-button" title="Admin"><Settings size={19} /></a>}
            <button className="button small" onClick={() => openNew()}><Plus size={17} /> New event</button>
          </div>
        </header>

        {view === "grid" && (
          <>
            <div className="section-intro">
              <p>{section === "active" ? "The dates you’re looking forward to—and the ones worth remembering." : `${filtered.length} ${section} event${filtered.length === 1 ? "" : "s"}.`}</p>
              <span>{filtered.length} moments</span>
            </div>
            {filtered.length ? <div className="event-grid">
              {filtered.map((event) => {
                const timing = relation(event);
                return <article className={`event-card ${timing.tone}`} key={event.id} style={{ "--event-color": event.color } as React.CSSProperties}>
                  <div className="event-card-top">
                    <div className="event-icon"><EventIcon name={event.icon} /></div>
                    <div className="card-menu">
                      <button className="icon-button"><MoreHorizontal /></button>
                      <div className="card-menu-items">
                        {section === "active" && <><button onClick={() => changeStatus(event, "COMPLETED")}><Check size={14} /> Complete</button><button onClick={() => changeStatus(event, "ARCHIVED")}><Archive size={14} /> Archive</button></>}
                        {section !== "active" && <button onClick={() => changeStatus(event, "ACTIVE")}><Grid2X2 size={14} /> Restore</button>}
                        <button onClick={() => { setEditing(event); setModal("event"); }}><Settings size={14} /> Edit</button>
                        <button className="danger" onClick={() => remove(event)}><Trash2 size={14} /> Delete</button>
                      </div>
                    </div>
                  </div>
                  <div className="event-category">{event.category?.name ?? "Uncategorized"}</div>
                  <h2>{event.title}</h2>
                  <div className="countdown"><strong>{timing.number}</strong><span>{timing.unit}</span></div>
                  <div className="event-meta">
                    <span><CalendarDays size={15} /> {format(new Date(event.startAt), event.isAllDay ? "MMM d, yyyy" : "MMM d · h:mm a")}</span>
                    {event.repeatRule !== "NONE" && <span><Repeat2 size={15} /> {event.repeatRule.toLowerCase()}</span>}
                  </div>
                </article>;
              })}
            </div> : <EmptyState onAdd={() => openNew()} />}
          </>
        )}
        {view === "calendar" && <CalendarView month={month} events={filtered} onMonth={setMonth} onDay={(date) => { setDay(date); setView("day"); }} />}
        {view === "day" && <DayView day={day} events={filtered.filter(e => occursOn(e, day))} onBack={() => setView("calendar")} onAdd={() => openNew(day)} />}
      </main>
      {modal === "event" && <EventModal event={editing} categories={categories} onClose={() => setModal(null)} onSave={(saved) => {
        setEvents((items) => editing?.id ? items.map(i => i.id === saved.id ? saved : i) : [...items, saved]);
        setModal(null);
      }} />}
      {modal === "category" && <CategoryModal onClose={() => setModal(null)} onSave={(saved) => { setCategories(items => [...items, saved]); setModal(null); }} />}
    </div>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return <div className="empty-state"><div className="empty-icon"><CalendarDays /></div><h2>No moments here yet</h2><p>Create an event and make this view yours.</p><button className="button" onClick={onAdd}><Plus size={17} /> Add an event</button></div>;
}

function CalendarView({ month, events, onMonth, onDay }: { month: Date; events: EventItem[]; onMonth: (d: Date) => void; onDay: (d: Date) => void }) {
  const days = eachDayOfInterval({ start: startOfWeek(startOfMonth(month)), end: endOfWeek(endOfMonth(month)) });
  return <section className="calendar-view">
    <div className="calendar-toolbar"><button className="icon-button" onClick={() => onMonth(addMonths(month, -1))}><ChevronLeft /></button><h2>{format(month, "MMMM yyyy")}</h2><button className="icon-button" onClick={() => onMonth(addMonths(month, 1))}><ChevronRight /></button></div>
    <div className="calendar-grid weekday-row">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => <div key={d}>{d}</div>)}</div>
    <div className="calendar-grid">
      {days.map(date => {
        const dayEvents = events.filter(e => occursOn(e, date));
        return <button key={date.toISOString()} className={`calendar-day ${!isSameMonth(date, month) ? "muted" : ""} ${isSameDay(date, new Date()) ? "today" : ""}`} onClick={() => onDay(date)}>
          <span className="day-number">{format(date, "d")}</span>
          <div className="day-events">{dayEvents.slice(0, 3).map(e => <span key={e.id} style={{ borderColor: e.color, background: `${e.color}14` }}>{e.title}</span>)}{dayEvents.length > 3 && <small>+{dayEvents.length - 3} more</small>}</div>
        </button>;
      })}
    </div>
  </section>;
}

function DayView({ day, events, onBack, onAdd }: { day: Date; events: EventItem[]; onBack: () => void; onAdd: () => void }) {
  return <section className="day-view">
    <button className="back-link" onClick={onBack}><ChevronLeft size={17} /> Back to calendar</button>
    <div className="day-title"><div><div className="eyebrow">{format(day, "EEEE")}</div><h2>{format(day, "MMMM d, yyyy")}</h2></div><button className="button small" onClick={onAdd}><Plus size={16} /> Add here</button></div>
    {events.length ? <div className="day-list">{events.map(e => <article key={e.id}><div className="day-list-time">{e.isAllDay ? "All day" : format(new Date(e.startAt), "h:mm a")}</div><div className="day-list-line" style={{ background: e.color }} /><div className="day-list-icon" style={{ color: e.color }}><EventIcon name={e.icon} /></div><div><span>{e.category?.name ?? "Event"}</span><h3>{e.title}</h3>{e.notes && <p>{e.notes}</p>}</div></article>)}</div> : <EmptyState onAdd={onAdd} />}
  </section>;
}

function EventModal({ event, categories, onClose, onSave }: { event: EventItem | null; categories: Category[]; onClose: () => void; onSave: (e: EventItem) => void }) {
  const [error, setError] = useState("");
  const dateValue = (value?: string) => format(value ? new Date(value) : new Date(), "yyyy-MM-dd'T'HH:mm");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const body = {
      title: form.get("title"), notes: form.get("notes") || null,
      startAt: new Date(String(form.get("startAt"))).toISOString(), endAt: new Date(String(form.get("endAt"))).toISOString(),
      isAllDay: form.get("isAllDay") === "on", repeatRule: form.get("repeatRule"),
      repeatInterval: Number(form.get("repeatInterval")), countdownBasis: form.get("countdownBasis"),
      status: event?.status ?? "ACTIVE", color: form.get("color"), icon: form.get("icon"),
      categoryId: form.get("categoryId") || null
    };
    const response = await fetch(event?.id ? `/api/events/${event.id}` : "/api/events", {
      method: event?.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
    });
    const data = await response.json();
    if (!response.ok) return setError(data.error ?? "Could not save event.");
    onSave(data);
  }
  return <div className="modal-backdrop" onMouseDown={onClose}><section className="modal" onMouseDown={e => e.stopPropagation()}>
    <div className="modal-head"><div><div className="eyebrow">{event?.id ? "Update moment" : "Create a moment"}</div><h2>{event?.id ? "Edit event" : "New event"}</h2></div><button className="icon-button" onClick={onClose}><X /></button></div>
    <form onSubmit={submit} className="event-form">
      <label className="wide">Title<input name="title" defaultValue={event?.title} placeholder="What are you counting toward?" required autoFocus /></label>
      <label>Starts<input name="startAt" type="datetime-local" defaultValue={dateValue(event?.startAt)} required /></label>
      <label>Ends<input name="endAt" type="datetime-local" defaultValue={dateValue(event?.endAt)} required /></label>
      <label className="check-label"><input name="isAllDay" type="checkbox" defaultChecked={event?.isAllDay} /> All-day event</label>
      <label>Countdown using<select name="countdownBasis" defaultValue={event?.countdownBasis ?? "START"}><option value="START">Start date</option><option value="END">End date</option></select></label>
      <label>Repeats<select name="repeatRule" defaultValue={event?.repeatRule ?? "NONE"}><option value="NONE">Never</option><option value="DAILY">Daily</option><option value="WEEKLY">Weekly</option><option value="MONTHLY">Monthly</option><option value="YEARLY">Yearly</option></select></label>
      <label>Every<input name="repeatInterval" type="number" min="1" max="99" defaultValue={event?.repeatInterval ?? 1} /></label>
      <label>Category<select name="categoryId" defaultValue={event?.categoryId ?? ""}><option value="">Uncategorized</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label>Icon<select name="icon" defaultValue={event?.icon ?? "Star"}>{Object.keys(iconMap).map(i => <option key={i}>{i}</option>)}</select></label>
      <fieldset className="wide"><legend>Color</legend><div className="color-options">{colors.map(c => <label key={c} style={{ background: c }}><input type="radio" name="color" value={c} defaultChecked={(event?.color ?? colors[0]) === c} /><Check /></label>)}</div></fieldset>
      <label className="wide">Notes<textarea name="notes" defaultValue={event?.notes ?? ""} placeholder="Optional details…" /></label>
      {error && <div className="form-error wide">{error}</div>}
      <div className="form-actions wide"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button className="button">{event?.id ? "Save changes" : "Create event"}</button></div>
    </form>
  </section></div>;
}

function CategoryModal({ onClose, onSave }: { onClose: () => void; onSave: (c: Category) => void }) {
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const response = await fetch("/api/categories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(form)) });
    const data = await response.json();
    if (!response.ok) return setError(data.error);
    onSave(data);
  }
  return <div className="modal-backdrop" onMouseDown={onClose}><section className="modal small-modal" onMouseDown={e => e.stopPropagation()}>
    <div className="modal-head"><div><div className="eyebrow">Organize your time</div><h2>New category</h2></div><button className="icon-button" onClick={onClose}><X /></button></div>
    <form onSubmit={submit} className="event-form">
      <label className="wide">Name<input name="name" placeholder="e.g. Family" required autoFocus /></label>
      <label>Icon<select name="icon">{Object.keys(iconMap).map(i => <option key={i}>{i}</option>)}</select></label>
      <label>Color<select name="color">{colors.map(c => <option key={c} value={c}>{c}</option>)}</select></label>
      {error && <div className="form-error wide">{error}</div>}
      <div className="form-actions wide"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button className="button">Add category</button></div>
    </form>
  </section></div>;
}
