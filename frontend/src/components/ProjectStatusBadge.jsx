import { useT } from "../i18n";

/**
 * Small coloured label for a project's status as the server reports it:
 * not_assigned | in_progress | waiting_review | completed
 * (customers never get waiting_review; for them it stays "In progress").
 */
const STYLES = {
  completed: ["Completed", "bg-emerald-100 text-emerald-700"],
  waiting_review: ["Waiting for review", "bg-purple-100 text-purple-700"],
  in_progress: ["In progress", "bg-blue-100 text-blue-700"],
  not_assigned: ["Not assigned yet", "bg-gray-100 text-gray-600"],
};

export default function ProjectStatusBadge({ status, className = "" }) {
  const t = useT();
  const [label, cls] = STYLES[status] || STYLES.not_assigned;
  return (
    <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full whitespace-nowrap ${cls} ${className}`}>
      {t(label)}
    </span>
  );
}
