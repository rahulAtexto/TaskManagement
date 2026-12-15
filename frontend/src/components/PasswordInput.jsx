import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useT } from "../i18n";

/**
 * Password box with an eye button to show / hide what was typed.
 * Takes the same props as a normal <input>.
 */
export default function PasswordInput({ className = "", ...props }) {
  const t = useT();
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={show ? "text" : "password"} className={`${className} pr-10`} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-500 hover:text-gray-800"
        aria-label={show ? t("Hide password") : t("Show password")}
        title={show ? t("Hide password") : t("Show password")}
        tabIndex={-1}
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
