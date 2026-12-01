import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { KeyRound } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../auth";
import { signupAttribution } from "../analytics";
import AuthLayout from "../components/AuthLayout";
import PasswordChecklist, { isStrongPassword } from "../components/PasswordChecklist";
import { useToast } from "../components/Toast";
import { CURRENT_TERMS_VERSION } from "../terms";

export default function PhoneSignup() {
  const nav = useNavigate();
  const { completeAuth } = useAuth();
  const toast = useToast();
  const [step, setStep] = useState<"details" | "verify">("details");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [code, setCode] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  const start = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!/^\+?[0-9][0-9 ()-]{6,30}$/.test(phone.trim())) {
      setError("Enter a Ghana mobile number, e.g. 024 123 4567.");
      return;
    }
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
      await api("/auth/phone/start", {
        method: "POST",
        body: {
          full_name: fullName.trim(),
          phone: phone.trim(),
          password,
          terms_accepted: termsAccepted,
          terms_version: CURRENT_TERMS_VERSION,
          ...signupAttribution(),
        },
      });
      setStep("verify");
      setCountdown(60);
      setMessage(`We sent a 6-digit code to ${phone.trim()}. It expires in 5 minutes.`);
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setBusy(true);
    setError("");
    try {
      await api("/auth/phone/resend", { method: "POST", body: { phone: phone.trim() } });
      setCountdown(60);
      setMessage("If the account can be verified, a new code was sent.");
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const verify = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await api<{ access_token: string }>("/auth/phone/verify", {
        method: "POST",
        body: { phone: phone.trim(), code },
      });
      await completeAuth(result.access_token);
      toast("Phone verified", "Your KNUST Mart account is ready.");
      nav("/dashboard", { replace: true });
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const changeNumber = () => {
    setStep("details");
    setCode("");
    setError("");
    setMessage("");
  };

  return (
    <AuthLayout>
      <div className="mb-7">
        <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-brand/10 text-brand"><KeyRound size={23} /></div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Sign up with your phone</h1>
        <p className="mt-2 text-sm text-ink/65">
          {step === "details" ? "Create a food vendor account using your Ghana phone number." : "Enter the code we sent to verify your phone number."}
        </p>
      </div>

      {step === "details" ? (
        <form onSubmit={start} className="card space-y-4 rounded-[1.6rem] border border-line/80 bg-[var(--surface)] p-5 shadow-[0_16px_45px_rgb(48_43_31/.08)] sm:p-7">
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">Full name</span>
            <input className="input" autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} minLength={2} maxLength={120} required />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">Phone number</span>
            <input className="input" type="tel" inputMode="tel" autoComplete="tel" placeholder="024 123 4567" value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={32} required />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">Password</span>
            <input className="input" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} maxLength={72} required />
          </label>
          <PasswordChecklist password={password} />
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">Confirm password</span>
            <input className="input" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={8} maxLength={72} required />
          </label>
          <label className="flex items-start gap-3 text-sm leading-5 text-ink/70">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-brand" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} required />
            <span>I agree to the <Link to="/terms" target="_blank" rel="noopener noreferrer" className="font-semibold text-brand underline underline-offset-2">Terms and Conditions</Link>.</span>
          </label>
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <button className="btn-primary w-full rounded-xl py-3.5" disabled={busy}>{busy ? "Sending code…" : "Create account"}</button>
        </form>
      ) : (
        <form onSubmit={verify} className="card space-y-4 rounded-[1.6rem] border border-line/80 bg-[var(--surface)] p-5 shadow-[0_16px_45px_rgb(48_43_31/.08)] sm:p-7">
          {message && <p role="status" className="rounded-xl bg-brand/5 px-4 py-3 text-sm text-brand">{message}</p>}
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">6-digit verification code</span>
            <input className="input text-center text-lg tracking-[0.4em]" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="000000" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} required />
          </label>
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <button className="btn-primary w-full rounded-xl py-3.5" disabled={busy || code.length !== 6}>{busy ? "Verifying…" : "Verify phone"}</button>
          <button type="button" className="btn-ghost w-full" disabled={busy || countdown > 0} onClick={resend}>
            {countdown > 0 ? `Resend available in ${countdown}s` : "Resend code"}
          </button>
          <button type="button" className="w-full text-sm font-semibold text-brand hover:underline" disabled={busy} onClick={changeNumber}>Change number</button>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-ink/65">Already registered? <Link to="/login" className="font-semibold text-brand hover:underline">Sign in</Link></p>
    </AuthLayout>
  );
}
