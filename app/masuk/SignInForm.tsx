"use client";
import { useActionState } from "react";
import Image from "next/image";
import { signIn, type SignInState } from "./actions";

export function SignInForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, null);
  return (
    <main className="container page-wrap" style={{ maxWidth: 440 }}>
      <Image src="/asset/pasari-logo.webp" alt="PASARI" width={148} height={40} priority style={{ height: 40, width: "auto", marginBottom: 18, display: "block" }} />
      <span className="eyebrow">PASARI ADMIN</span>
      <h1>Masuk staf</h1>
      <p>Gunakan akun staf yang diberikan administrator.</p>
      <form action={action} className="form-grid" noValidate>
        <input type="hidden" name="next" value={next} />
        <label>Email<input name="email" type="email" autoComplete="username" required /></label>
        <label>Kata sandi<input name="password" type="password" autoComplete="current-password" required /></label>
        <button className="btn btn-primary" type="submit" disabled={pending}>{pending ? "Memeriksa…" : "Masuk"}</button>
        {state?.error && <div className="form-errors" role="alert">{state.error}</div>}
      </form>
    </main>
  );
}
