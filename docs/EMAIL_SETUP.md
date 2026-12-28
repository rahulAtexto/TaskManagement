# Email setup guide (Tionix One)

The website sends an automatic email to the **customer** every time something
happens on their project. This guide explains, step by step, how to switch it on.

---

## 1. What is already built

| When this happens | Who does it | The customer gets |
|---|---|---|
| Customer account approved | Super Admin | "Your Tionix One account is approved" |
| Project created | Customer or Super Admin | "Project X received" |
| Project given to a Tionix member | Super Admin | "Project X accepted" |
| Engineer assigned | Member / Super Admin | "An engineer is assigned to X" |
| Engineer changed | Member / Super Admin | "New engineer on X" |
| Engineer starts work (first time only) | Engineer | "Work started on X" |
| Device collection approved | Member / Super Admin | "Device collected for X" (models and IMEIs) |
| Device return approved | Member / Super Admin | "Device returned for X" |
| Deadline extended | Customer | "New deadline for X" |
| Engineer presses "I have completed" | Engineer | "Work finished on X, now under review" |
| Final approval, project fully done | Super Admin | "Project X completed" (link to the report) |
| Final approval, other engineers still working | Super Admin | "Part of X completed" |

Internal steps (a member rejecting work, rework) are **not** emailed to the customer.

The email goes to the **email saved on the customer** (Add Client / Client List).
A customer with no email simply gets no email.

**Where to see it:** log in as Super Admin, then click **Emails** in the sidebar (the envelope icon). There you can:
- see how sending is set up,
- send a test email,
- switch any of the emails above on or off,
- see every email that went out, open it exactly as the customer sees it, and send a failed one again.

**Safety built in:**
- Sending happens in the background, so the website never waits for it or slows down.
- If sending fails, it tries again 3 more times (after 5 seconds, 30 seconds and 2 minutes). The reason is shown on the Emails page.
- The same "once only" email (for example "Project completed") is never sent twice.

---

## 2. Test mode (the default, nothing to set up)

Until you add the settings below, the app is in **test mode**: no email is
really sent. Every email is only written to the list on the **Emails** page.
You can open each one with **View** to see exactly what the customer would get.

---

## 3. Try it on your computer with your demo AWS keys

> **Never** paste keys into a chat, an email, a screenshot or a git commit.
> The GitHub repository is public. Keys only go into `backend/.env`, which git
> ignores.

**Step 1.** Open the settings file in Notepad. In PowerShell:

```powershell
notepad D:\TaskManagement\backend\.env
```

**Step 2.** Add these lines at the bottom. Replace the values in `<...>` with your own:

```ini
# ---------- Email ----------
MAIL_PROVIDER=ses
AWS_REGION=<the region of the demo account, e.g. ap-south-1>
AWS_ACCESS_KEY_ID=<access key id>
AWS_SECRET_ACCESS_KEY=<secret access key>
MAIL_FROM=<an address or domain verified in that AWS account>
MAIL_FROM_NAME=Tionix One
APP_URL=http://localhost:3000
# While testing: every email goes to you instead of the real customer
MAIL_REDIRECT_TO=<your own email>
```

What each line means:
- `MAIL_PROVIDER=ses`: use Amazon SES to send. (`console` = test mode, `smtp` = any normal mail server.)
- `AWS_REGION`: where the AWS email service lives, for example `ap-south-1` (Mumbai) or `us-east-1`. Ask the person who gave you the keys.
- `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`: the demo keys.
- `MAIL_FROM`: the "From" address. It **must** be verified in that AWS account (see step 4 of part 4).
- `APP_URL`: the website address used in the buttons inside emails.
- `MAIL_REDIRECT_TO`: optional. While set, every email goes to this address, and the subject says who it was really for. Remove it to email real customers.

**Step 3.** Install the new package and restart the backend:

```powershell
cd D:\TaskManagement\backend
```

```powershell
venv\Scripts\pip install -r requirements.txt
```

```powershell
venv\Scripts\python -m uvicorn main:app --reload --port 8000
```

**Step 4.** In the browser, log in as Super Admin, open **Emails**, type your email under **Send a test email** and press **Send test**.

- A green message means it worked. Check your inbox (and the spam folder).
- A red message shows the reason. See part 7, "If something goes wrong".

**Step 5.** Create a test project as a customer. On the **Emails** page you will see "Project X received" arrive within a second or two.

---

## 4. Set up your own AWS account for production (from scratch)

Do this in your **own** company AWS account. The demo keys belong to someone
else's account and must not be used on the live website.

**Step 1: Open SES.** Log in at https://console.aws.amazon.com and search for **SES** (Amazon Simple Email Service). At the top right, pick a region close to you, for example **Asia Pacific (Mumbai) ap-south-1**. Use this same region everywhere below. *(5 minutes)*

**Step 2: Prove you own your domain.** In SES, open **Identities**, click **Create identity**, choose **Domain** and type `tionixone.com`. Leave "Easy DKIM" on and click **Create identity**.
AWS now shows **3 CNAME records**. *(10 minutes)*

**Step 3: Add those records where your domain is managed** (the company where you bought tionixone.com, or wherever its DNS is). For each of the 3 records, add a **CNAME** record with the **Name** and **Value** shown by AWS.
Also add these two records, which stop emails landing in spam:

| Type | Name | Value |
|---|---|---|
| TXT | `@` (or `tionixone.com`) | `v=spf1 include:amazonses.com ~all` |
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:<your email>` |

If an SPF (`v=spf1 ...`) record already exists, don't add a second one. Add `include:amazonses.com` into the existing one.
Within a few minutes to a few hours, SES shows the domain as **Verified**. *(15 minutes of work, then waiting)*

**Step 4: Sandbox testing.** A new SES account is in the "sandbox": it can only send **to** addresses you verified. Under **Identities**, click **Create identity**, choose **Email address**, enter your own email and click the link AWS sends you. *(5 minutes)*

**Step 5: Ask AWS to let you email everyone.** In SES, open **Account dashboard**, click **Request production access** and fill in:
- Mail type: **Transactional**
- Website URL: `https://tionixone.com`
- Use case description, for example: *"Automatic status emails to our own business customers about their projects (project received, work started, completed). Only customers who have an account with us receive them. About 50 emails a day. Bounces and complaints are monitored."*

AWS usually answers within 1 day (sometimes 2 to 3). *(10 minutes, then waiting)*

**Step 6: Create a key that can only send email.**
1. Search for **IAM**, open **Users** and click **Create user**. Name it `tionix-ses-sender` and **don't** give it console access.
2. Under permissions, choose **Attach policies directly**, then **Create policy**. In the JSON tab, paste:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       { "Effect": "Allow", "Action": ["ses:SendEmail", "ses:SendRawEmail"], "Resource": "*" }
     ]
   }
   ```
   Name the policy `TionixSendEmailOnly`, create it, and attach it to the user.
3. Open the user, go to **Security credentials**, click **Create access key** and choose **Application running outside AWS**.
4. Copy the **Access key ID** and the **Secret access key**. The secret is shown only once. Keep it in a password manager, not in a chat or a document. *(15 minutes)*

**Step 7 (recommended): Know about undeliverable emails.** In SES, open **Configuration sets** and create one named `tionix`. Add an event destination for **Bounce** and **Complaint** that goes to an SNS topic with your email subscribed. Then add `SES_CONFIGURATION_SET=tionix` to `.env`. You'll then get an email whenever a customer's address bounces. *(15 minutes)*

---

## 5. Switch it on for the live website (server)

Once the domain shows **Verified** and production access is granted:

**Step 1.** Connect to the server and back up the database (same as every deploy):

```bash
ssh root@189.72.190.13
```

```bash
sudo -u postgres pg_dump task_manager > /root/tm-db-backup-$(date +%F-%H%M).sql
```

**Step 2.** Get the new code and install the new package:

```bash
cd /var/www/Taskmanagement && git pull origin main
```

```bash
cd /var/www/Taskmanagement/backend && venv/bin/pip install -r requirements.txt -q
```

```bash
cd /var/www/Taskmanagement/frontend && npm install && npm run build
```

**Step 3.** Add the email settings to the server's `.env`:

```bash
nano /var/www/Taskmanagement/backend/.env
```

Paste at the bottom, with **your own production** keys:

```ini
# ---------- Email ----------
MAIL_PROVIDER=ses
AWS_REGION=ap-south-1
AWS_ACCESS_KEY_ID=<production access key id>
AWS_SECRET_ACCESS_KEY=<production secret access key>
MAIL_FROM=no-reply@tionixone.com
MAIL_FROM_NAME=Tionix One
MAIL_REPLY_TO=<a real support inbox, optional>
APP_URL=https://tionixone.com
SES_CONFIGURATION_SET=tionix
```

Save with **Ctrl+O**, then Enter, then exit with **Ctrl+X**. Then make sure only root can read the file:

```bash
chmod 600 /var/www/Taskmanagement/backend/.env
```

**Step 4.** Restart and check:

```bash
systemctl restart taskmanagement
```

```bash
journalctl -u taskmanagement -n 50 --no-pager | grep -i -E "migration|error|mail"
```

**Step 5.** In the browser (Ctrl+F5), log in as Super Admin, open **Emails** and send a test email to yourself. When it arrives, you are live.

**To pause all emails at any time:** set `MAIL_PROVIDER=console` in the server `.env` and restart. To stop just one kind of email, switch it off on the **Emails** page.

---

## 6. For developers: adding a new email later

Everything lives in `backend/mailer/`:

| File | What it is |
|---|---|
| `events.py` | **The list of emails.** Subject, text, button, who gets it. |
| `service.py` | Finds the recipients, fills in the text, logs, sends in the background and retries. |
| `providers.py` | The senders: Amazon SES, SMTP, or console (test mode). |
| `templates.py` | The branded email design. |
| `routes.py` | The Super Admin API behind the **Emails** page. |

To add an email in 2 steps:

1. Add an entry to `EVENTS` in `backend/mailer/events.py`:
   ```python
   "proof_rejected": dict(
       label="Device proof rejected",
       to=["engineer", "member"],          # client, engineer, member, superadmin
       subject="Proof rejected for {project}",
       title="Please upload the proof again",
       lines=["Hello {engineer},", "The device proof for <b>{project}</b> was rejected: {note}"],
       button=("Open the task", "/manage-task"),
   ),
   ```
2. Call it where it happens, **after** `db.commit()`:
   ```python
   from mailer import notify
   notify("proof_rejected", task_id=task.id, extra={"note": proof.review_note})
   ```

It appears on the **Emails** page automatically, with its own on/off switch.
Values you can use in the text: `{project}`, `{service}`, `{client_name}`, `{engineer}`, `{member}`, `{deadline}`, `{app_url}`, plus anything you pass in `extra=`. Values are made safe automatically, so customer-typed text can't break the email.
To send to one fixed address instead, use `notify("...", to="someone@example.com")`.

---

## 7. If something goes wrong

The **Emails** page shows the exact reason under a failed email.

| Message contains | What it means | Fix |
|---|---|---|
| `Email address is not verified` | SES is still in sandbox, or `MAIL_FROM` isn't verified | Verify the address or domain (part 4, steps 2 to 4), or wait for production access |
| `InvalidClientTokenId` | The access key ID is wrong | Copy it again into `.env`, then restart |
| `SignatureDoesNotMatch` | The secret key is wrong | Copy it again into `.env`, then restart |
| `AccessDenied` / `not authorized to perform: ses:SendEmail` | The IAM user lacks the sending permission | Attach the policy from part 4, step 6 |
| `Could not connect to the endpoint URL` | Wrong `AWS_REGION`, or the server can't reach AWS | Use the region where your domain is verified |
| Email arrives in spam | SPF / DKIM / DMARC records are missing | Finish part 4, step 3 |
| Nothing in the list at all | The customer has no email saved, or that email is switched off | Add the email on the customer, or check the switches |
| "Not sent (test mode)" | `MAIL_PROVIDER` isn't set | Add `MAIL_PROVIDER=ses` to `.env` and restart |
