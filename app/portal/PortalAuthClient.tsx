"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShoppingBag,
  UserRound,
  UserPlus,
} from "lucide-react";
import {
  customerOAuthSignIn,
  customerResetPassword,
  customerSignIn,
  customerSignUp,
  type PortalAuthState,
} from "./actions";

type PortalMode = "login" | "register" | "forgot";

const COPY = {
  id: {
    backToShop: "Kembali belanja",
    eyebrow: "AKUN PASARI",
    heroTitle: "Belanja harian, lebih dekat & segar.",
    heroSub: "Satu akun untuk belanja, pantau pesanan, dan simpan alamat pengiriman Anda.",
    feat1: "Belanja kebutuhan harian dari gerai PASARI",
    feat2: "Pantau pesanan dan pengiriman secara langsung",
    feat3: "Simpan alamat & riwayat belanja dengan aman",
    learnMore: "Jelajahi katalog PASARI",
    loginTitle: "Masuk",
    loginSub: "Lacak pesanan, alamat tersimpan, dan riwayat belanja Anda",
    registerTitle: "Daftar akun",
    registerSub: "Buat akun PASARI untuk lanjut pembayaran dan pantau pesanan",
    forgotTitle: "Lupa kata sandi",
    forgotSub: "Masukkan email Anda untuk menerima instruksi reset kata sandi",
    googleBtn: "Lanjutkan dengan Google",
    appleBtn: "Lanjutkan dengan Apple",
    orEmail: "atau dengan email",
    nameLabel: "Nama lengkap",
    namePh: "Nama sesuai penerima",
    phoneLabel: "Nomor WhatsApp",
    phonePh: "08123456789",
    emailLabel: "Email",
    emailPh: "nama@email.com",
    passLabel: "Kata sandi",
    forgotLink: "Lupa kata sandi?",
    submitLogin: "Masuk",
    submitRegister: "Buat akun & lanjut",
    submitForgot: "Kirim tautan reset",
    submitting: "Memproses…",
    noAccount: "Belum punya akun?",
    goRegister: "Daftar akun",
    hasAccount: "Sudah punya akun?",
    goLogin: "Masuk di sini",
    backLogin: "Kembali ke halaman masuk",
    needHelp: "Perlu bantuan? Hubungi PASARI",
    legalPrefix: "Dengan masuk atau mendaftar, Anda menyetujui",
    terms: "Syarat & ketentuan",
    and: "dan",
    privacy: "Kebijakan privasi",
  },
  en: {
    backToShop: "Back to shop",
    eyebrow: "PASARI ACCOUNT",
    heroTitle: "Daily groceries, fresher and closer.",
    heroSub: "One account to shop, track your orders, and save delivery addresses.",
    feat1: "Shop daily essentials from PASARI stores",
    feat2: "Track orders and delivery status in real time",
    feat3: "Save delivery addresses & order history securely",
    learnMore: "Explore PASARI catalog",
    loginTitle: "Sign in",
    loginSub: "Track orders, saved addresses, and your shopping history",
    registerTitle: "Create account",
    registerSub: "Create a PASARI account to complete payment and track orders",
    forgotTitle: "Forgot password",
    forgotSub: "Enter your email to receive password reset instructions",
    googleBtn: "Continue with Google",
    appleBtn: "Continue with Apple",
    orEmail: "or with email",
    nameLabel: "Full name",
    namePh: "Recipient full name",
    phoneLabel: "WhatsApp number",
    phonePh: "08123456789",
    emailLabel: "Email",
    emailPh: "name@email.com",
    passLabel: "Password",
    forgotLink: "Forgot password?",
    submitLogin: "Sign in",
    submitRegister: "Create account & continue",
    submitForgot: "Send reset link",
    submitting: "Processing…",
    noAccount: "Don't have an account?",
    goRegister: "Create account",
    hasAccount: "Already have an account?",
    goLogin: "Sign in here",
    backLogin: "Back to sign in",
    needHelp: "Need help? Contact PASARI",
    legalPrefix: "By signing in or registering, you agree to our",
    terms: "Terms & conditions",
    and: "and",
    privacy: "Privacy policy",
  },
} as const;

export function PortalAuthClient({
  nextPath,
  initialMode = "login",
  reason,
}: {
  nextPath: string;
  initialMode?: PortalMode;
  reason?: string;
}) {
  const [lang, setLang] = useState<"id" | "en">("id");
  const [mode, setMode] = useState<PortalMode>(initialMode);
  const [showPass, setShowPass] = useState(false);
  const [oauthError, setOauthError] = useState("");
  const [oauthPending, startOAuth] = useTransition();

  const [loginState, loginAction, loginPending] = useActionState<PortalAuthState, FormData>(
    customerSignIn,
    null,
  );
  const [registerState, registerAction, registerPending] = useActionState<PortalAuthState, FormData>(
    customerSignUp,
    null,
  );
  const [forgotState, forgotAction, forgotPending] = useActionState<PortalAuthState, FormData>(
    customerResetPassword,
    null,
  );

  const t = COPY[lang];
  const activeState = mode === "login" ? loginState : mode === "register" ? registerState : forgotState;
  const isPending =
    (mode === "login" && loginPending) ||
    (mode === "register" && registerPending) ||
    (mode === "forgot" && forgotPending) ||
    oauthPending;

  const handleOAuth = (provider: "google" | "apple") => {
    setOauthError("");
    startOAuth(async () => {
      const res = await customerOAuthSignIn(provider, nextPath);
      if (res?.error) setOauthError(res.error);
    });
  };

  return (
    <div className="portal-shell">
      <header className="portal-topbar">
        <div className="portal-topbar-inner">
          <Link href="/" className="portal-brand" aria-label="PASARI Beranda">
            <Image
              src="/asset/pasari-logo.webp"
              alt="PASARI"
              width={136}
              height={36}
              priority
              style={{ height: 34, width: "auto" }}
            />
          </Link>

          <div className="portal-topbar-right">
            <Link href="/belanja" className="portal-back-desktop">
              <ArrowLeft size={15} />
              <span>{t.backToShop}</span>
            </Link>
            <div className="portal-lang-pill" role="group" aria-label="Pilih bahasa">
              <button
                type="button"
                className={lang === "id" ? "is-active" : ""}
                onClick={() => setLang("id")}
              >
                ID
              </button>
              <button
                type="button"
                className={lang === "en" ? "is-active" : ""}
                onClick={() => setLang("en")}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </header>

      <main id="main-content" className="portal-main">
        <div className="portal-grid">
          <section className="portal-intro">
            <span className="portal-eyebrow">{t.eyebrow}</span>
            <h1>{t.heroTitle}</h1>
            <p className="portal-intro-sub">{t.heroSub}</p>

            <ul className="portal-features">
              <li>
                <span className="portal-feat-icon" aria-hidden="true">
                  <ShoppingBag size={18} />
                </span>
                <span>{t.feat1}</span>
              </li>
              <li>
                <span className="portal-feat-icon" aria-hidden="true">
                  <ClipboardList size={18} />
                </span>
                <span>{t.feat2}</span>
              </li>
              <li>
                <span className="portal-feat-icon" aria-hidden="true">
                  <MapPin size={18} />
                </span>
                <span>{t.feat3}</span>
              </li>
            </ul>

            <Link href="/belanja" className="portal-intro-link">
              <span>{t.learnMore}</span>
              <ArrowRight size={16} />
            </Link>
          </section>

          <section className="portal-card-col">
            <div className="portal-card">
              <div className="portal-card-head">
                <span className="portal-card-icon" aria-hidden="true">
                  {mode === "register" ? <UserPlus size={21} /> : <LogIn size={21} />}
                </span>
                <h2>
                  {mode === "login"
                    ? t.loginTitle
                    : mode === "register"
                      ? t.registerTitle
                      : t.forgotTitle}
                </h2>
              </div>
              <p className="portal-card-sub">
                {mode === "login"
                  ? t.loginSub
                  : mode === "register"
                    ? t.registerSub
                    : t.forgotSub}
              </p>

              {reason === "checkout" && (
                <div className="portal-notice">
                  Masuk atau daftar akun PASARI untuk melanjutkan ke pembayaran yang aman.
                </div>
              )}

              {mode !== "forgot" && (
                <>
                  <div className="portal-oauth-stack">
                    <button
                      type="button"
                      className="portal-oauth-btn is-google"
                      disabled={isPending}
                      onClick={() => handleOAuth("google")}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.23 1.16-3.25 0-6.01-2.19-7-5.14H1.01v3.14C3.04 21.2 7.21 24 12 24Z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5 14.01c-.25-.73-.39-1.51-.39-2.31s.14-1.58.39-2.31V6.25H1.01A11.99 11.99 0 0 0 0 11.7c0 1.93.46 3.76 1.01 5.45L5 14.01Z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.04 2.8 1.01 6.85L5 9.99C5.99 7.04 8.75 4.75 12 4.75Z"
                        />
                      </svg>
                      <span>{t.googleBtn}</span>
                    </button>

                    <button
                      type="button"
                      className="portal-oauth-btn is-apple"
                      disabled={isPending}
                      onClick={() => handleOAuth("apple")}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
                      </svg>
                      <span>{t.appleBtn}</span>
                    </button>
                  </div>

                  <div className="portal-divider">
                    <span>{t.orEmail}</span>
                  </div>
                </>
              )}

              {(oauthError || activeState?.error) && (
                <div className="portal-alert is-error" role="alert">
                  {oauthError || activeState?.error}
                </div>
              )}

              {activeState?.success && (
                <div className="portal-alert is-success" role="status">
                  {activeState.success}
                </div>
              )}

              {mode === "login" && (
                <form action={loginAction} className="portal-form" noValidate>
                  <input type="hidden" name="next" value={nextPath} />
                  <label className="portal-field">
                    <span>{t.emailLabel}</span>
                    <div className="portal-input-box">
                      <Mail size={16} />
                      <input
                        type="email"
                        name="email"
                        autoComplete="email"
                        placeholder={t.emailPh}
                        required
                      />
                    </div>
                  </label>

                  <div className="portal-field">
                    <div className="portal-field-head">
                      <label htmlFor="portal-login-pass">{t.passLabel}</label>
                      <button
                        type="button"
                        className="portal-inline-link"
                        onClick={() => {
                          setOauthError("");
                          setMode("forgot");
                        }}
                      >
                        {t.forgotLink}
                      </button>
                    </div>
                    <div className="portal-input-box">
                      <Lock size={16} />
                      <input
                        id="portal-login-pass"
                        type={showPass ? "text" : "password"}
                        name="password"
                        autoComplete="current-password"
                        placeholder="••••••••"
                        required
                      />
                      <button
                        type="button"
                        className="portal-eye-btn"
                        aria-label={showPass ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                        onClick={() => setShowPass((v) => !v)}
                      >
                        {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <button type="submit" className="btn btn-primary portal-submit" disabled={isPending}>
                    {isPending ? t.submitting : t.submitLogin}
                  </button>
                </form>
              )}

              {mode === "register" && (
                <form action={registerAction} className="portal-form" noValidate>
                  <input type="hidden" name="next" value={nextPath} />
                  <label className="portal-field">
                    <span>{t.nameLabel}</span>
                    <div className="portal-input-box">
                      <UserRound size={16} />
                      <input
                        type="text"
                        name="fullName"
                        autoComplete="name"
                        placeholder={t.namePh}
                        required
                      />
                    </div>
                  </label>

                  <label className="portal-field">
                    <span>{t.phoneLabel}</span>
                    <div className="portal-input-box">
                      <Phone size={16} />
                      <input
                        type="tel"
                        name="phone"
                        autoComplete="tel"
                        placeholder={t.phonePh}
                      />
                    </div>
                  </label>

                  <label className="portal-field">
                    <span>{t.emailLabel}</span>
                    <div className="portal-input-box">
                      <Mail size={16} />
                      <input
                        type="email"
                        name="email"
                        autoComplete="email"
                        placeholder={t.emailPh}
                        required
                      />
                    </div>
                  </label>

                  <label className="portal-field">
                    <span>{t.passLabel}</span>
                    <div className="portal-input-box">
                      <Lock size={16} />
                      <input
                        type={showPass ? "text" : "password"}
                        name="password"
                        autoComplete="new-password"
                        placeholder="Minimal 6 karakter"
                        minLength={6}
                        required
                      />
                      <button
                        type="button"
                        className="portal-eye-btn"
                        aria-label={showPass ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                        onClick={() => setShowPass((v) => !v)}
                      >
                        {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </label>

                  <button type="submit" className="btn btn-primary portal-submit" disabled={isPending}>
                    {isPending ? t.submitting : t.submitRegister}
                  </button>
                </form>
              )}

              {mode === "forgot" && (
                <form action={forgotAction} className="portal-form" noValidate>
                  <label className="portal-field">
                    <span>{t.emailLabel}</span>
                    <div className="portal-input-box">
                      <Mail size={16} />
                      <input
                        type="email"
                        name="email"
                        autoComplete="email"
                        placeholder={t.emailPh}
                        required
                      />
                    </div>
                  </label>

                  <button type="submit" className="btn btn-primary portal-submit" disabled={isPending}>
                    {isPending ? t.submitting : t.submitForgot}
                  </button>
                </form>
              )}

              <div className="portal-card-switch">
                {mode === "login" ? (
                  <>
                    {t.noAccount}{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setOauthError("");
                        setMode("register");
                      }}
                    >
                      {t.goRegister}
                    </button>
                  </>
                ) : mode === "register" ? (
                  <>
                    {t.hasAccount}{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setOauthError("");
                        setMode("login");
                      }}
                    >
                      {t.goLogin}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setOauthError("");
                      setMode("login");
                    }}
                  >
                    {t.backLogin}
                  </button>
                )}
              </div>
            </div>

            <div className="portal-below-links">
              <Link href="/bantuan">
                <MessageCircle size={15} />
                <span>{t.needHelp}</span>
              </Link>
              <Link href="/belanja" className="portal-back-mobile">
                <ArrowLeft size={15} />
                <span>{t.backToShop}</span>
              </Link>
            </div>
          </section>
        </div>
      </main>

      <footer className="portal-footer">
        <p>
          {t.legalPrefix}{" "}
          <Link href="/kebijakan">{t.terms}</Link> {t.and}{" "}
          <Link href="/kebijakan">{t.privacy}</Link>.
        </p>
        <small>© 2026 PASARI · PT Pasari Berkah Mendunia.</small>
      </footer>
    </div>
  );
}
