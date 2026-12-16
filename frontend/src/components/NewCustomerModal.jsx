import { useState } from "react";
import axios from "axios";
import { X, UserPlus } from "lucide-react";
import PasswordInput from "./PasswordInput";
import { useT } from "../i18n";

/**
 * Pop-up used by the Super Admin on "Create project" to add a new customer
 * without leaving the page. Saves through the same API as "Add Customer",
 * so the customer gets a login straight away.
 *
 * onCreated(client, contact) is called with the saved customer and the
 * contact person typed here (so the project form can reuse them).
 */
const EMPTY = {
  client_name: "", username: "", password: "", confirm: "",
  person_name: "", mobile_no: "", email_id: "", city: "", country: "",
};

function apiError(err, t) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length) {
    return detail
      .map((d) => `${(d.loc || []).filter((x) => x !== "body").join(" ")}: ${d.msg}`)
      .join("\n");
  }
  return t("Could not save the customer. Please try again.");
}

export default function NewCustomerModal({ onClose, onCreated }) {
  const t = useT();
  const [f, setF] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setServerError(""); };

  const validate = () => {
    const e = {};
    if (f.client_name.trim().length < 2) e.client_name = t("Please enter the company name (at least 2 characters)");
    if (f.username.trim().length < 3) e.username = t("Username must be at least 3 characters");
    if (/\s/.test(f.username.trim())) e.username = t("Username cannot contain spaces");
    if (f.password.length < 8) e.password = t("Password must be at least 8 characters");
    if (f.confirm !== f.password) e.confirm = t("Passwords do not match");
    if (f.mobile_no.trim().length > 20) e.mobile_no = t("Mobile number can be at most 20 characters");
    if (f.email_id.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email_id.trim())) e.email_id = t("Please enter a valid email");
    if ((f.mobile_no.trim() || f.email_id.trim()) && f.person_name.trim().length < 2) {
      e.person_name = t("Please enter the contact person's name");
    }
    return e;
  };

  const save = async () => {
    const e = validate();
    setErrors(e);
    setServerError("");
    if (Object.keys(e).length) return;

    const contact = f.person_name.trim()
      ? {
          person_name: f.person_name.trim(),
          mobile_no: f.mobile_no.trim() || null,
          email_id: f.email_id.trim() || null,
        }
      : null;

    setSaving(true);
    try {
      const res = await axios.post(
        "/api/clients",
        {
          client_name: f.client_name.trim(),
          username: f.username.trim(),
          password: f.password,
          city: f.city.trim() || null,
          country: f.country.trim() || null,
          contacts: contact ? [contact] : [],
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );
      onCreated(res.data, contact);
    } catch (err) {
      setServerError(apiError(err, t));
    } finally {
      setSaving(false);
    }
  };

  const box = (k) =>
    `w-full px-3 py-2 rounded-lg border focus:ring-2 ${
      errors[k] ? "border-red-400 focus:ring-red-200" : "border-gray-300 focus:ring-blue-200"
    }`;
  const Err = ({ k }) => (errors[k] ? <p className="text-xs text-red-600 mt-1">{errors[k]}</p> : null);
  const Label = ({ children, req }) => (
    <label className="text-sm font-medium text-gray-700">
      {children} {req && <span className="text-red-500">*</span>}
    </label>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <UserPlus size={20} className="text-blue-600" /> {t("New customer")}
          </h3>
          <button type="button" onClick={onClose} className="p-1 text-gray-500 hover:text-gray-800" aria-label={t("Close")}>
            <X size={20} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-gray-500">
            {t("The customer can log in with this username and password.")}
          </p>

          <div>
            <Label req>{t("Company name")}</Label>
            <input className={box("client_name")} value={f.client_name} onChange={set("client_name")} maxLength={120} autoFocus />
            <Err k="client_name" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Label req>{t("Username")}</Label>
              <input className={box("username")} value={f.username} onChange={set("username")} maxLength={50} autoComplete="off" />
              <Err k="username" />
            </div>
            <div>
              <Label req>{t("Password")}</Label>
              <PasswordInput className={box("password")} value={f.password} onChange={set("password")} autoComplete="new-password" />
              <Err k="password" />
            </div>
            <div>
              <Label req>{t("Confirm password")}</Label>
              <PasswordInput className={box("confirm")} value={f.confirm} onChange={set("confirm")} autoComplete="new-password" />
              <Err k="confirm" />
            </div>
          </div>

          <div className="border-t pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Label>{t("Contact person")}</Label>
              <input className={box("person_name")} value={f.person_name} onChange={set("person_name")} maxLength={120} />
              <Err k="person_name" />
            </div>
            <div>
              <Label>{t("Mobile number")}</Label>
              <input className={box("mobile_no")} value={f.mobile_no} onChange={set("mobile_no")} maxLength={20} />
              <Err k="mobile_no" />
            </div>
            <div>
              <Label>{t("Email")}</Label>
              <input className={box("email_id")} value={f.email_id} onChange={set("email_id")} type="email" />
              <Err k="email_id" />
            </div>
            <div>
              <Label>{t("City")}</Label>
              <input className={box("city")} value={f.city} onChange={set("city")} maxLength={100} />
            </div>
            <div>
              <Label>{t("Country")}</Label>
              <input className={box("country")} value={f.country} onChange={set("country")} maxLength={100} />
            </div>
          </div>

          {serverError && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3 whitespace-pre-line">{serverError}</p>
          )}
        </div>

        <div className="flex justify-end gap-3 px-5 py-4 border-t bg-gray-50 rounded-b-2xl">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-100" disabled={saving}>
            {t("Cancel")}
          </button>
          <button type="button" onClick={save} className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60" disabled={saving}>
            {saving ? t("Saving...") : t("Save customer")}
          </button>
        </div>
      </div>
    </div>
  );
}
