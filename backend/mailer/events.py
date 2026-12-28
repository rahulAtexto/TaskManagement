"""Every email the app can send. To add one, copy an entry and call
notify("<its name>", project_id=..., task_id=...) where it happens.

  to       who gets it: "client", "engineer", "member", "superadmin"
           (several allowed). notify(to="a@b.com") sends to a fixed address.
  subject  / title / lines / button: the text. {placeholders} are filled in
           from the project and task, see service.build_context():
           {project} {service} {client_name} {engineer} {member} {deadline}
           {old_deadline} {status} {note} {app_url} plus anything passed in extra=.
  once     True = sent only once for the same project/task (no repeats).
"""

EVENTS = {
    # ── customer account ─────────────────────────────────────────
    "client_account_approved": dict(
        label="Customer account approved",
        to=["client"],
        subject="Your Tionix One account is approved",
        title="Welcome to Tionix One",
        lines=["Hello {client_name},",
               "Your account has been approved. You can now sign in, create projects and follow their progress."],
        button=("Sign in", "/login"),
        once=True,
    ),
    # ── project life cycle (customer) ────────────────────────────
    "project_created": dict(
        label="Project created",
        to=["client"],
        subject="Project {project} received",
        title="We have received your project",
        lines=["Hello {client_name},",
               "Your project <b>{project}</b> (service {service}) has been created.",
               "Deadline: <b>{deadline}</b>. We will let you know when work starts."],
        button=("View your projects", "/project-list"),
        once=True,
    ),
    "project_accepted": dict(
        label="Project accepted by Tionix",
        to=["client"],
        subject="Project {project} accepted",
        title="Your project is accepted",
        lines=["Hello {client_name},",
               "Tionix has accepted your project <b>{project}</b>. {member} from our team is looking after it."],
        button=("View your projects", "/project-list"),
        once=True,
    ),
    "engineer_assigned": dict(
        label="Engineer assigned",
        to=["client"],
        subject="An engineer is assigned to {project}",
        title="Engineer assigned",
        lines=["Hello {client_name},",
               "Engineer <b>{engineer}</b> has been assigned to your project <b>{project}</b>."],
        button=("View your projects", "/project-list"),
    ),
    "engineer_changed": dict(
        label="Engineer changed",
        to=["client"],
        subject="New engineer on {project}",
        title="Your project has a new engineer",
        lines=["Hello {client_name},",
               "Engineer <b>{engineer}</b> is now working on your project <b>{project}</b>."],
        button=("View your projects", "/project-list"),
    ),
    "work_started": dict(
        label="Work started (in progress)",
        to=["client"],
        subject="Work started on {project}",
        title="Your project is in progress",
        lines=["Hello {client_name},",
               "Engineer <b>{engineer}</b> has started work on your project <b>{project}</b>."],
        button=("View your projects", "/project-list"),
        once=True,
    ),
    "device_collected": dict(
        label="Device collected",
        to=["client"],
        subject="Device collected for {project}",
        title="Device collected",
        lines=["Hello {client_name},",
               "The device(s) for your project <b>{project}</b> have been collected by <b>{engineer}</b>: {devices}."],
        button=("View your projects", "/project-list"),
    ),
    "device_returned": dict(
        label="Device returned",
        to=["client"],
        subject="Device returned for {project}",
        title="Device returned",
        lines=["Hello {client_name},",
               "The device(s) for your project <b>{project}</b> have been returned: {devices}."],
        button=("View your projects", "/project-list"),
    ),
    "deadline_extended": dict(
        label="Deadline extended",
        to=["client"],
        subject="New deadline for {project}",
        title="Deadline updated",
        lines=["Hello {client_name},",
               "The deadline of your project <b>{project}</b> has moved from {old_deadline} to <b>{deadline}</b>."],
        button=("View your projects", "/project-list"),
    ),
    "work_submitted": dict(
        label="Work finished, under review",
        to=["client"],
        subject="Work finished on {project}, now under review",
        title="Work finished",
        lines=["Hello {client_name},",
               "<b>{engineer}</b> has finished the work on your project <b>{project}</b>.",
               "Our team is now checking it. You will get the report as soon as it is approved."],
        button=("View your projects", "/project-list"),
    ),
    "project_part_completed": dict(
        label="Part of a project completed",
        to=["client"],
        subject="Part of {project} completed",
        title="Part of your project is completed",
        lines=["Hello {client_name},",
               "The work of <b>{engineer}</b> on your project <b>{project}</b> is approved and completed.",
               "Other parts of the project are still in progress."],
        button=("Open the report", "/project-list"),
    ),
    "project_completed": dict(
        label="Project completed",
        to=["client"],
        subject="Project {project} completed",
        title="Your project is completed",
        lines=["Hello {client_name},",
               "Your project <b>{project}</b> is completed and approved by Tionix.",
               "The report, remarks and documents are now available in your account."],
        button=("Open the report", "/project-list"),
        once=True,
    ),
}


def get(event):
    return EVENTS.get(event)
