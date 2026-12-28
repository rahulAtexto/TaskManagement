"""Branded HTML email (works in Gmail, Outlook and phones) plus a text copy."""
import html as _html
import re

from . import config

RED = "#dc2626"


def render(title, lines, button=None):
    url = config.app_url()
    paras = "".join(
        f'<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#374151">{line}</p>' for line in lines)
    btn = ""
    if button:
        label, link = button
        href = link if link.startswith("http") else url + link
        btn = (f'<p style="margin:24px 0 8px"><a href="{_html.escape(href)}" '
               f'style="background:{RED};color:#ffffff;text-decoration:none;padding:12px 22px;'
               f'border-radius:8px;font-weight:600;font-size:14px;display:inline-block">{_html.escape(label)}</a></p>')
    page = f"""<!DOCTYPE html>
<html><body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:24px 0">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden">
<tr><td style="background:#ffffff;padding:20px 28px;border-bottom:4px solid {RED}">
<img src="{url}/tionix-one-logo.png" alt="Tionix One" height="32" style="display:block;height:32px;border:0"></td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 18px;font-size:20px;color:#111827">{_html.escape(title)}</h1>
{paras}{btn}
</td></tr>
<tr><td style="padding:16px 28px;background:#f9fafb;font-size:12px;color:#6b7280">
This is an automatic message from Tionix One. Please do not reply to this email.<br>
&copy; Tionix Solutions Pvt Ltd</td></tr>
</table></td></tr></table></body></html>"""
    text = title + "\n\n" + "\n\n".join(_strip(line) for line in lines)
    if button:
        label, link = button
        text += f"\n\n{label}: {link if link.startswith('http') else url + link}"
    text += "\n\n-- Tionix One (automatic message, please do not reply)"
    return page, text


def _strip(s):
    return _html.unescape(re.sub(r"<[^>]+>", "", s))
