import { useT } from "../i18n";

/** Small tag for projects the Super Admin created for a customer. */
export default function AdminTag({ className = "" }) {
  const t = useT();
  return (
    <span className={`inline-block align-middle text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 ${className}`}>
      {t("Created by admin")}
    </span>
  );
}
