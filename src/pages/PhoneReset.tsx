import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { KeyRound } from "lucide-react";
import { api } from "../api";
import AuthLayout from "../components/AuthLayout";
import PasswordChecklist, { isStrongPassword } from "../components/PasswordChecklist";
import { useToast } from "../components/Toast";

export default function PhoneReset() {
  const nav = useNavigate();
  const toast = useToast();
  const [step, setStep] = useState<"phone" | "reset">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  const sendCode = async (event?: FormEvent) => {
    event?.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await api("/auth/phone/forgot", { method: "POST", body: { phone: phone.trim() } });
      setStep("reset");
      setCountdown(60);
      setMessage("If that account exists, a 6-digit reset code was sent. It expires in 5 minutes.");
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const reset = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!isStrongPassword(password)) {
      setError("Use at least 8 characters with uppercase and lowercase letters, a number, and a symbol.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await api("/auth/phone/reset", {
        method: "POST",
        body: { phone: phone.trim(), code, new_password: password },
      });
      toast("Password updated", "You can sign in with your new password.");
      nav("/login", { replace: true });
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <div className="mb-7">
        <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-brand/10 text-brand"><KeyRound size={23} /></div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Reset with your phone</h1>
        <p className="mt-2 text-sm text-ink/65">
          {step === "phone" ? "Enter the phone number on your account and we’ll text you a reset code." : "Enter the code and choose a new password."}
        </p>
      </div>

      {step === "phone" ? (
        <form onSubmit={sendCode} className="card space-y-4 rounded-[1.6rem] border border-line/80 bg-[var(--surface)] p-5 sm:p-7">
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">Phone number</span>
            <input className="input" type="tel" inputMode="tel" autoComplete="tel" placeholder="024 123 4567" value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={32} required />
          </label>
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <button className="btn-primary w-full rounded-xl py-3.5" disabled={busy || !phone.trim()}>{busy ? "Sending…" : "Send reset code"}</button>
        </form>
      ) : (
        <form onSubmit={reset} className="card space-y-4 rounded-[1.6rem] border border-line/80 bg-[var(--surface)] p-5 sm:p-7">
          {message && <p role="status" className="rounded-xl bg-brand/5 px-4 py-3 text-sm text-brand">{message}</p>}
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">6-digit reset code</span>
            <input className="input text-center text-lg tracking-[0.4em]" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="000000" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} required />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">New password</span>
            <input className="input" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} maxLength={72} required />
          </label>
          <PasswordChecklist password={password} />
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">Confirm new password</span>
            <input className="input" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={8} maxLength={72} required />
          </label>
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <button className="btn-primary w-full rounded-xl py-3.5" disabled={busy || code.length !== 6}>{busy ? "Updating…" : "Update password"}</button>
          <button type="button" className="btn-ghost w-full" disabled={busy || countdown > 0} onClick={() => sendCode()}>
            {countdown > 0 ? `Resend available in ${countdown}s` : "Resend code"}
          </button>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-ink/65"><Link to="/login" className="font-semibold text-brand hover:underline">Back to sign in</Link></p>
    </AuthLayout>
  );
}
