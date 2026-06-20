"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle } from "lucide-react";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setError("");
    const data = new FormData(event.currentTarget);
    const response = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(data))
    });
    const body = await response.json();
    if (!response.ok) {
      setError(body.error ?? "Something went wrong.");
      setLoading(false);
      return;
    }
    router.push("/app");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="auth-form">
      <label>Username<input name="username" autoComplete="username" placeholder="your_username" required /></label>
      <label>Password<input name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="At least 8 characters" required /></label>
      {error && <div className="form-error">{error}</div>}
      <button className="button full" disabled={loading}>
        {loading ? <LoaderCircle className="spin" size={18} /> : <>{mode === "login" ? "Sign in" : "Create account"} <ArrowRight size={18} /></>}
      </button>
    </form>
  );
}

