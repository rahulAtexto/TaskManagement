"""Email platform for the whole app.

Send an email from anywhere in the backend with one line, after db.commit():

    from mailer import notify
    notify("project_completed", project_id=project.project_id, task_id=task.id)

It never slows down or breaks the request: the email is prepared, logged and
sent in the background, with retries. To add a new kind of email, add one entry
to mailer/events.py (subject, text, who gets it) and call notify() with its name.
"""
from .service import notify, send_test  # noqa: F401
