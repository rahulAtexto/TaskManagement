# Deploying TaskManagement (tionixone.com) with emails

Server: Ubuntu, Apache2 in front, backend as the systemd service `taskmanagement`
(uvicorn on 127.0.0.1:8000), project in `/var/www/Taskmanagement`, database `task_manager`.

Do the parts in order. Part A is one-time (SendGrid); B–E are every deploy.

---

## A. Twilio SendGrid (one time)

### A1. Authenticate the domain (so mail isn't marked as spam)
1. Sign in at https://app.sendgrid.com → **Settings → Sender Authentication**.
2. **Domain Authentication → Authenticate Your Domain**.
   - DNS host: choose where tionixone.com's DNS is managed (e.g. Hostinger, GoDaddy, Cloudflare).
   - Domain: `tionixone.com`. Leave "Use automated security" **on**.
3. SendGrid shows **3 CNAME records** (like `em1234.tionixone.com`, `s1._domainkey…`, `s2._domainkey…`).
   Add each one, exactly as shown, in your DNS panel (type CNAME; with Cloudflare set them to
   **DNS only**, grey cloud).
4. Also add a DMARC record if you have none:
   type TXT, name `_dmarc`, value `v=DMARC1; p=none;`
5. Back in SendGrid press **Verify**. DNS can take from minutes up to 48 hours. Wait for "Verified".

### A2. Create the API key
1. **Settings → API Keys → Create API Key**.
2. Name: `tionixone-server`. Permission: **Restricted Access** → turn on only **Mail Send → Full Access**.
3. Copy the key (starts with `SG.`). It is shown **once**. Don't paste it in chat, email or git;
   it goes only into the server's `backend/.env` (step C).

### A3. Trial limits
The free trial sends up to **100 emails a day** and ends after the trial period. Upgrade
(Essentials plan) before going fully live, or emails stop when the limit is reached.
The site keeps working either way; only the emails are skipped (and logged).

---

## B. Back up first (every deploy)

```bash
ssh root@<server ip>
```
```bash
sudo -u postgres pg_dump task_manager > /root/tm-db-backup-$(date +%F-%H%M).sql
```
```bash
cp /var/www/Taskmanagement/backend/.env /root/env-backup-$(date +%F-%H%M)
```

---

## C. Email settings in `backend/.env` (one time; later only when they change)

```bash
nano /var/www/Taskmanagement/backend/.env
```
Keep the existing `DATABASE_URL` and `SECRET_KEY` lines. Add at the bottom:
```
SENDGRID_API_KEY=<the SG.… key from A2>
EMAIL_FROM=<sender address on tionixone.com, e.g. notice@tionixone.com>
ADMIN_EMAIL=<inbox for admin alerts; leave empty = every Super Admin's email>
APP_URL=https://tionixone.com
APP_TIMEZONE=Asia/Kolkata
DEADLINE_CHECK_SECONDS=300
```
Save: Ctrl+O, Enter, Ctrl+X. Then lock the file:
```bash
chmod 600 /var/www/Taskmanagement/backend/.env
```
Do **not** add `SENDGRID_API_URL`; it is only for tests.

`EMAIL_FROM` must be on the domain authenticated in A1. While the key or sender is missing, no
email is sent and everything else works.

---

## D. Get the code, install, build (every deploy)

```bash
cd /var/www/Taskmanagement && git checkout main && git pull origin main
```
```bash
cd /var/www/Taskmanagement/backend && venv/bin/pip install -r requirements.txt -q
```
```bash
cd /var/www/Taskmanagement/frontend && npm install && npm run build
```
(The frontend reads its own `frontend/.env` with the Google Maps key at build time; it is
already on the server and is not touched.)

---

## E. Restart and check (every deploy)

```bash
systemctl restart taskmanagement
```
```bash
journalctl -u taskmanagement -n 60 --no-pager | grep -i -E "migration|error|Address already|email"
```
You should see lines like `[migration] added projects.hold_on_deadline` (first time only) and no
errors. New tables (`device_returns`, `email_reminders`) are created automatically.
```bash
systemctl status taskmanagement --no-pager | head -5
```
```bash
systemctl reload apache2
```
Open https://tionixone.com and press **Ctrl+F5**.

### First deploy with USD-only rates
Old rates in rupees or other currencies keep their currency until they are entered in USD, and those engineers
can't get new tasks until then. Either edit them in the User List and Country pricing, or convert everything
(engineers, pricing, old tasks) at exchange rates you choose. After the backup in B, look first, then save:
```bash
cd /var/www/Taskmanagement/backend && venv/bin/python convert_to_usd.py INR=<rupees per dollar>
```
```bash
cd /var/www/Taskmanagement/backend && venv/bin/python convert_to_usd.py INR=<rupees per dollar> --apply
```

---

## F. Test the emails

1. Make sure your own Super Admin account has a real email address (User List → edit).
2. Easiest test: sign up a test customer on the sign-up page with an address you can read.
   You get a confirmation, and the admin inbox gets the "new sign-up" alert.
3. Watch the log while doing it. Sent emails write nothing; a failed one writes
   `Email <name> was not sent: <reason>`:
   ```bash
   journalctl -u taskmanagement -f | grep -i "email"
   ```
   Ctrl+C to stop.
4. In SendGrid → **Activity Feed** you see each email as Delivered / Bounced. This is the place
   to confirm that sending works.

### If no email arrives
| What you see | Fix |
|---|---|
| no error in the log and nothing in SendGrid's Activity Feed | `SENDGRID_API_KEY` or `EMAIL_FROM` missing/misspelled in `.env`, the service wasn't restarted, or the person has no email address in their account |
| `was not sent: HTTP 401` | wrong key (copy it again, no spaces) |
| `was not sent: HTTP 403 … Sender Identity` | domain not verified yet (A1), or `EMAIL_FROM` is not on tionixone.com |
| `was not sent: HTTP 403` (other) | the key lacks **Mail Send** permission (A2) |
| delivered in Activity Feed but not in inbox | check spam; finish A1 (DKIM) and the DMARC record |
| `429` / limit | trial daily limit reached (A3) |

---

## Roll back (if something goes wrong)

```bash
cd /var/www/Taskmanagement && git log --oneline -5
```
```bash
git checkout <previous commit id> && cd frontend && npm run build && systemctl restart taskmanagement && systemctl reload apache2
```
Database restore (only if data was damaged; stops the site briefly):
```bash
systemctl stop taskmanagement
```
```bash
sudo -u postgres dropdb task_manager && sudo -u postgres createdb task_manager && sudo -u postgres psql task_manager < /root/tm-db-backup-<date>.sql
```
```bash
systemctl start taskmanagement
```
New columns are harmless to the older code, so a code rollback alone is normally enough.
