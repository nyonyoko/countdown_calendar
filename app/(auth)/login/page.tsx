import Link from "next/link";
import AuthForm from "@/components/AuthForm";

export default function LoginPage() {
  return (
    <main className="auth-shell">
      <Link href="/" className="brand"><span className="brand-mark">D</span> Daymark</Link>
      <section className="auth-card">
        <div className="eyebrow">Welcome back</div>
        <h1>Sign in</h1>
        <p>Return to your moments and milestones.</p>
        <AuthForm mode="login" />
        <div className="auth-switch">New to Daymark? <Link href="/register">Create an account</Link></div>
      </section>
    </main>
  );
}

