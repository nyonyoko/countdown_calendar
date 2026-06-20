import Link from "next/link";
import AuthForm from "@/components/AuthForm";

export default function RegisterPage() {
  return (
    <main className="auth-shell">
      <Link href="/" className="brand"><span className="brand-mark">D</span> Daymark</Link>
      <section className="auth-card">
        <div className="eyebrow">Begin your calendar</div>
        <h1>Create account</h1>
        <p>Your events are private and isolated from every other user.</p>
        <AuthForm mode="register" />
        <div className="auth-switch">Already registered? <Link href="/login">Sign in</Link></div>
      </section>
    </main>
  );
}

