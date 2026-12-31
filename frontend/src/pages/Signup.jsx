import { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { useT, useI18n, LanguageSwitcher } from "../i18n";
import { errorText } from "../utils/auth";
import PasswordInput from "../components/PasswordInput";

const input =
  "w-full px-3 py-2.5 rounded-md bg-gray-50 border border-gray-300 text-gray-800 placeholder-gray-400 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none";

function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-gray-600 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-gray-400 mt-1">{hint}</span>}
    </label>
  );
}

/**
 * Public sign-up. kind = "customer" or "engineer".
 * The account stays pending until the Super Admin approves it.
 */
export default function Signup({ kind }) {
  const t = useT();
  const { lang } = useI18n();
  const isEngineer = kind === "engineer";

  const [f, setF] = useState({
    company_name: "", contact_name: "", name: "", email: "", mobile: "",
    country: "", city: "", address: "", skills: "", login: "", password: "", confirm: "",
  });
  const [files, setFiles] = useState({ resume: null });
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (f.password !== f.confirm) return setError(t("Passwords do not match"));
    if (!/^(?=.*[A-Z])(?=.*\d).{8,}$/.test(f.password))
      return setError(t("Password needs at least 8 characters, one capital letter and one number"));
    if (isEngineer && !files.resume) return setError(t("Please add your resume"));
    if (isEngineer && files.resume.size > 8 * 1024 * 1024) return setError(t("Resume: file is larger than 8 MB"));

    const fd = new FormData();
    fd.append("email", f.email.trim());
    fd.append("mobile", f.mobile.trim());
    fd.append("country", f.country.trim());
    fd.append("city", f.city.trim());
    fd.append("password", f.password);
    fd.append("language", lang);
    if (isEngineer) {
      fd.append("name", f.name.trim());
      fd.append("skills", f.skills.trim());
      fd.append("user_id", f.login.trim());
      fd.append("resume", files.resume);
    } else {
      fd.append("company_name", f.company_name.trim());
      fd.append("contact_name", f.contact_name.trim());
      fd.append("address", f.address.trim());
      fd.append("username", f.login.trim());
    }

    setLoading(true);
    try {
      await axios.post(`/api/signup/${isEngineer ? "engineer" : "customer"}`, fd);
      setDone(true);
    } catch (err) {
      setError(t(errorText(err)));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-min-height flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-4">
      <div className="w-full max-w-lg bg-white border border-gray-200 rounded-xl shadow-xl p-6">
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <h1 className="text-lg font-semibold text-gray-800">
              {isEngineer ? t("Join as an engineer") : t("Create a customer account")}
            </h1>
            <p className="text-xs text-gray-500 mt-1">{t("Tionix will check your details before you can log in.")}</p>
          </div>
          <LanguageSwitcher />
        </div>

        {done ? (
          <div className="text-center py-8">
            <div className="text-4xl mb-3">✅</div>
            <p className="font-medium text-gray-800">{t("Thank you. Your account is waiting for approval.")}</p>
            <p className="text-sm text-gray-500 mt-2">{t("You can log in once the Super Admin approves it.")}</p>
            <Link to="/login" className="inline-block mt-6 px-5 py-2 rounded-md bg-blue-600 text-white text-sm font-semibold">
              {t("Back to login")}
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            {error && (
              <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</div>
            )}

            {isEngineer ? (
              <Field label={t("Full name")}>
                <input className={input} value={f.name} onChange={set("name")} required />
              </Field>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label={t("Company name")}>
                  <input className={input} value={f.company_name} onChange={set("company_name")} required />
                </Field>
                <Field label={t("Contact person")}>
                  <input className={input} value={f.contact_name} onChange={set("contact_name")} required />
                </Field>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              <Field label={t("Email")}>
                <input type="email" className={input} value={f.email} onChange={set("email")} required />
              </Field>
              <Field label={t("Mobile")}>
                <input className={input} value={f.mobile} onChange={set("mobile")} maxLength={20} required />
              </Field>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <Field label={t("Country")}>
                <input className={input} value={f.country} onChange={set("country")} required={isEngineer} />
              </Field>
              <Field label={t("City")}>
                <input className={input} value={f.city} onChange={set("city")} />
              </Field>
            </div>

            {isEngineer ? (
              <>
                <Field label={t("Skills")} hint={t("For example: Android testing, field testing")}>
                  <input className={input} value={f.skills} onChange={set("skills")} />
                </Field>
                <Field label={t("Resume")} hint={t("PDF or Word file, up to 8 MB")}>
                  <input type="file" className="text-xs"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={(e) => setFiles((p) => ({ ...p, resume: e.target.files[0] || null }))} />
                </Field>
              </>
            ) : (
              <Field label={t("Address")}>
                <input className={input} value={f.address} onChange={set("address")} />
              </Field>
            )}

            <Field label={t("Login ID")} hint={t("3–50 letters, numbers, dot, dash or underscore")}>
              <input className={input} value={f.login} onChange={set("login")} required autoComplete="username" />
            </Field>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label={t("Password")}>
                <PasswordInput className={input} value={f.password} onChange={set("password")} required autoComplete="new-password" />
              </Field>
              <Field label={t("Confirm password")}>
                <PasswordInput className={input} value={f.confirm} onChange={set("confirm")} required autoComplete="new-password" />
              </Field>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-md text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:bg-blue-300"
            >
              {loading ? t("Sending...") : t("Send for approval")}
            </button>
            <p className="text-center text-xs text-gray-500">
              {t("Already have an account?")}{" "}
              <Link to="/login" className="text-blue-600 font-medium">{t("Log in")}</Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
