import Link from "next/link";
import { ArrowRight, CalendarDays, Layers3, LockKeyhole } from "lucide-react";

export default function Home() {
  return (
    <main className="landing">
      <nav className="landing-nav">
        <Link href="/" className="brand"><span className="brand-mark">D</span> Daymark</Link>
        <div className="nav-actions">
          <Link href="/login" className="text-link">Sign in</Link>
          <Link href="/register" className="button small">Create account</Link>
        </div>
      </nav>
      <section className="hero">
        <div className="eyebrow">Your days, in perspective</div>
        <h1>Make time<br /><em>visible.</em></h1>
        <p>Count down to what matters. Look back on what shaped you. Keep every milestone in one calm, private place.</p>
        <div className="hero-actions">
          <Link href="/register" className="button">Start your calendar <ArrowRight size={18} /></Link>
          <Link href="/login" className="button secondary">I have an account</Link>
        </div>
      </section>
      <section className="feature-row">
        <article><CalendarDays /><h3>Every shape of time</h3><p>Hours, days, seasons, and recurring moments.</p></article>
        <article><Layers3 /><h3>Your categories</h3><p>Organize with custom colors and icons.</p></article>
        <article><LockKeyhole /><h3>Private by default</h3><p>Your events remain visible only to you.</p></article>
      </section>
      <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
    </main>
  );
}

