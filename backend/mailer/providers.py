"""The services that actually deliver an email. Each returns a message id."""
import smtplib
import ssl
import uuid
from email.message import EmailMessage
from email.utils import formataddr, parseaddr

from . import config


class ConsoleProvider:
    name = "console"

    def send(self, to, subject, html, text):
        print(f" [mail:console] to={to} subject={subject!r}")
        return f"console-{uuid.uuid4().hex[:12]}"


class SMTPProvider:
    name = "smtp"

    def send(self, to, subject, html, text):
        s = config.smtp()
        if not s["host"]:
            raise RuntimeError("SMTP_HOST is not set in backend/.env")
        msg = EmailMessage()
        name, addr = parseaddr(config.mail_from())
        msg["From"] = formataddr((name, addr))
        msg["To"] = to
        msg["Subject"] = subject
        if config.reply_to():
            msg["Reply-To"] = config.reply_to()
        msg.set_content(text)
        msg.add_alternative(html, subtype="html")
        ctx = ssl.create_default_context()
        if s["security"] == "ssl":
            server = smtplib.SMTP_SSL(s["host"], s["port"], context=ctx, timeout=30)
        else:
            server = smtplib.SMTP(s["host"], s["port"], timeout=30)
        with server:
            if s["security"] == "starttls":
                server.starttls(context=ctx)
            if s["user"]:
                server.login(s["user"], s["password"])
            server.send_message(msg)
        return msg.get("Message-ID") or f"smtp-{uuid.uuid4().hex[:12]}"


class SESProvider:
    name = "ses"

    def __init__(self):
        import boto3  # reads AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY from the environment
        self.client = boto3.client("ses", region_name=config.aws_region())

    def send(self, to, subject, html, text):
        args = {
            "Source": config.mail_from(),
            "Destination": {"ToAddresses": [to]},
            "Message": {
                "Subject": {"Data": subject, "Charset": "UTF-8"},
                "Body": {"Html": {"Data": html, "Charset": "UTF-8"},
                         "Text": {"Data": text, "Charset": "UTF-8"}},
            },
        }
        if config.reply_to():
            args["ReplyToAddresses"] = [config.reply_to()]
        if config.ses_configuration_set():
            args["ConfigurationSetName"] = config.ses_configuration_set()
        return self.client.send_email(**args)["MessageId"]


_cache = {}


def get_provider():
    name = config.provider()
    if name not in _cache:
        _cache[name] = {"ses": SESProvider, "smtp": SMTPProvider}.get(name, ConsoleProvider)()
    return _cache[name]
