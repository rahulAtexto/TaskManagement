import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useSearchParams } from "react-router-dom";
import { useT, LanguageSwitcher, ROLE_LABELS } from "../i18n";
import { errorText } from "../utils/auth";
import PasswordInput from "../components/PasswordInput";

const RESEND_WAIT_S = 60;

/**
 * Forgot password / forgot username, for every kind of account:
 * email -> 6-digit code -> the username is shown and a new password can be set.
 */
export default function ForgotPassword() {
  const t = useT();
  const [params] = useSearchParams();
  const forUsername = params.get("for") === "username";
  const [step, setStep] = useState("email");      // email | code | account | done
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [accounts, setAccounts] = useState([]);
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);            // seconds until the code can be sent again

  useEffect(() => {
    if (wait <= 0) return undefined;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const call = async (path, body, onOk) => {
    setError(""); setMsg(""); setBusy(true);
    try {
      const res = await axios.post(`/api/password-help/${path}`, body);
      onOk(res.data);
    } catch (err) {
      setError(t(errorText(err)));
    } finally {
      setBusy(false);
    }
  };

  const sendCode = (e) => {
    e?.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError(t("Please enter a valid email"));
    return call("request", { email }, (d) => {
      setMsg(t(d.message));
      setCode("");
      setWait(RESEND_WAIT_S);
      setStep("code");
    });
  };

  const checkCode = (e) => {
    e.preventDefault();
    return call("verify", { email, code }, (d) => {
      setAccounts(d.accounts);
      setLoginId(d.accounts[0]?.login_id || "");
      setStep("account");
    });
  };

  const savePassword = (e) => {
    e.preventDefault();
    if (password !== confirm) return setError(t("Passwords do not match"));
    return call("reset", { email, code, login_id: loginId, new_password: password }, (d) => {
      setMsg(t(d.message));
      setStep("done");
    });
  };

  const input = "w-full px-3 py-2.5 rounded-md bg-gray-50 border border-gray-300 text-gray-800 placeholder-gray-400 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none";
  const button = "w-full py-2.5 rounded-md text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:bg-blue-400 disabled:cursor-not-allowed";
  const label = "block text-xs font-medium text-gray-600 mb-1";

  return (
    <div className="app-min-height flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-4">
      <div className="w-full max-w-sm bg-white border border-gray-200 rounded-xl shadow-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <img src="/tionix-one-logo.png" alt="Tionix One" className="h-10 w-auto object-contain" />
          <LanguageSwitcher />
        </div>
        <h1 className="text-lg font-semibold text-gray-800">
          {forUsername ? t("Forgot username") : t("Forgot password")}
        </h1>

        {msg && <div role="status" className="mt-3 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2">{msg}</div>}
        {error && <div role="alert" className="mt-3 text-xs text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</div>}

        {step === "email" && (
          <form onSubmit={sendCode} className="mt-4 space-y-3">
            <p className="text-xs text-gray-500">
              {t("Enter the email of your account. We will send you a code and your username.")}
            </p>
            <label className="block">
              <span className={label}>{t("Email")}</span>
              <input type="email" autoComplete="email" autoFocus required maxLength={254} className={input}
                value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <button type="submit" disabled={busy} className={button}>{busy ? t("Sending...") : t("Send code")}</button>
          </form>
        )}

        {step === "code" && (
          <form onSubmit={checkCode} className="mt-4 space-y-3">
            <label className="block">
              <span className={label}>{t("6-digit code from the email")}</span>
              <input inputMode="numeric" autoComplete="one-time-code" autoFocus required maxLength={6} pattern="[0-9]{6}"
                className={`${input} text-center text-lg tracking-[0.4em]`}
                value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
            </label>
            <button type="submit" disabled={busy || code.length !== 6} className={button}>{busy ? t("Checking...") : t("Continue")}</button>
            <div className="flex justify-between text-xs">
              <button type="button" className="py-1 text-gray-500 hover:underline"
                onClick={() => { setStep("email"); setMsg(""); setError(""); }}>{t("Change email")}</button>
              <button type="button" disabled={busy || wait > 0} onClick={sendCode}
                className="py-1 text-blue-600 hover:underline disabled:text-gray-400 disabled:no-underline">
                {wait > 0 ? t("Send again in {s}s", { s: wait }) : t("Send again")}
              </button>
            </div>
          </form>
        )}

        {step === "account" && (
          <form onSubmit={savePassword} className="mt-4 space-y-3">
            <fieldset className="space-y-2">
              <legend className={label}>{accounts.length > 1 ? t("Your usernames (choose one)") : t("Your username")}</legend>
              {accounts.map((a) => (
                <label key={a.login_id} className={`flex items-center gap-3 rounded-md border px-3 py-2 ${loginId === a.login_id ? "border-blue-500 bg-blue-50" : "border-gray-200"}`}>
                  {accounts.length > 1 && (
                    <input type="radio" name="account" checked={loginId === a.login_id} onChange={() => setLoginId(a.login_id)} />
                  )}
                  <span className="min-w-0">
                    <span className="block font-semibold text-gray-900 break-all" translate="no">{a.login_id}</span>
                    <span className="block text-xs text-gray-500">{a.name} · {t(ROLE_LABELS[a.role] || a.role)}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <p className="text-xs text-gray-500">
              {t("Know your password? Just log in with this username. Otherwise choose a new password:")}
            </p>
            <label className="block">
              <span className={label}>{t("New password")}</span>
              <PasswordInput autoComplete="new-password" required maxLength={128} className={input}
                value={password} onChange={(e) => setPassword(e.target.value)} />
              <span className="text-[11px] text-gray-500">{t("At least 8 characters, one capital letter and one number")}</span>
            </label>
            <label className="block">
              <span className={label}>{t("Confirm new password")}</span>
              <PasswordInput autoComplete="new-password" required maxLength={128} className={input}
                value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </label>
            <button type="submit" disabled={busy} className={button}>{busy ? t("Saving...") : t("Change password")}</button>
          </form>
        )}

        <Link to="/login" className={step === "done"
          ? `${button} block text-center mt-4`
          : "block text-center text-xs text-blue-600 hover:underline mt-4 py-1"}>
          {step === "done" ? t("Go to login") : t("Back to login")}
        </Link>
      </div>
    </div>
  );
}
