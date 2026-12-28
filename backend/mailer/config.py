"""Email settings, read from backend/.env (never commit real keys)."""
import os


def _get(name, default=""):
    return (os.getenv(name) or default).strip()


def provider():
    # console = nothing is sent, the email is only written to the log (default)
    # ses     = Amazon SES (needs AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY)
    # smtp    = any SMTP server (Gmail, Outlook, SES SMTP, ...)
    return _get("MAIL_PROVIDER", "console").lower()


def mail_from():
    addr = _get("MAIL_FROM", "no-reply@tionixone.com")
    name = _get("MAIL_FROM_NAME", "Tionix One")
    return f"{name} <{addr}>" if name else addr


def reply_to():
    return _get("MAIL_REPLY_TO")


def app_url():
    return _get("APP_URL", "https://tionixone.com").rstrip("/")


def redirect_to():
    """For testing: every email goes to this address instead of the real one."""
    return _get("MAIL_REDIRECT_TO")


def aws_region():
    return _get("AWS_REGION", "ap-south-1")


def ses_configuration_set():
    return _get("SES_CONFIGURATION_SET")


def smtp():
    return {
        "host": _get("SMTP_HOST"),
        "port": int(_get("SMTP_PORT", "587") or 587),
        "user": _get("SMTP_USER"),
        "password": os.getenv("SMTP_PASSWORD") or "",
        "security": _get("SMTP_SECURITY", "starttls").lower(),   # starttls | ssl | none
    }
