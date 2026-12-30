# Deploying TaskManagement (tionixone.com) with emails

Server: Ubuntu, Apache2 in front, backend as the systemd service `taskmanagement`
(uvicorn on 127.0.0.1:8000), project in `/var/www/Taskmanagement`, database `task_manager`.

Do the parts in order. Part A is one-time (Amazon SES); B–E are every deploy.

---

## A. Amazon SES (one time)

### A1. Verify the domain (so mail isn't marked as spam)
1. Sign in to the AWS console and open **Amazon SES**. Choose the region at the top right, e.g.
   Mumbai `ap-south-1`. Everything below belongs to that one region; it is `AWS_REGION` in step C.
2. **Identities → Create identity → Domain**, enter `tionixone.com`, and keep **Easy DKIM** on.
3. SES shows **3 CNAME records** (`…._domainkey.tionixone.com`). Add each one, exactly as shown, in
   the DNS panel of tionixone.com (with Cloudflare set them to **DNS only**, grey cloud).
4. Also add a DMARC record if you have none:
   type TXT, name `_dmarc`, value `v=DMARC1; p=none;`
5. Wait until the identity shows **Verified**. DNS can take from minutes up to 72 hours.

### A2. Allow the server to send
1. **IAM → Policies → Create policy → JSON**, name it `tionixone-send-email`:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [{
       "Effect": "Allow",
       "Action": "ses:SendEmail",
       "Resource": "*"
     }]
   }
   ```
2. Server **on EC2**: attach the policy to an IAM role and give the instance that role. No key is needed.
3. Server **anywhere else**: create an IAM user `tionixone-server` without console access, attach the
   policy, then **Security credentials → Create access key**. The secret is shown **once**. Don't
   paste it in chat, email or git; it goes only into the server's `backend/.env` (step C).
   Never use the key of the AWS root account.

### A3. Leave the sandbox
A new SES account is in the **sandbox**: it sends only to verified addresses, and only a small number a
day. In SES → **Account dashboard** choose **Request production access** (mail type: transactional).
Until AWS approves, verify your own address under **Identities** and test with that.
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
AWS_REGION=<the region from A1, e.g. ap-south-1>
EMAIL_FROM=<sender address on tionixone.com, e.g. notice@tionixone.com>
AWS_ACCESS_KEY_ID=<from A2; leave this line out on EC2 with a role>
AWS_SECRET_ACCESS_KEY=<from A2; leave this line out on EC2 with a role>
ADMIN_EMAIL=<inbox for admin alerts; leave empty = every Super Admin's email>
APP_URL=https://tionixone.com
APP_TIMEZONE=Asia/Kolkata
DEADLINE_CHECK_SECONDS=300
```
Save: Ctrl+O, Enter, Ctrl+X. Then lock the file:
```bash
chmod 600 /var/www/Taskmanagement/backend/.env
```
Delete the old `SENDGRID_API_KEY` line if there is one; it is no longer used.

`EMAIL_FROM` must be on the domain verified in A1. While the region or sender is missing, no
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
4. In SES → **Account dashboard** you see how many emails were sent, bounced and rejected (the numbers
   can lag a little).

### If no email arrives
| What you see | Fix |
|---|---|
| no error in the log and nothing counted in SES | `AWS_REGION` or `EMAIL_FROM` missing/misspelled in `.env`, the service wasn't restarted, or the person has no email address in their account |
| `NoCredentialsError` | the two key lines are missing in `.env`, or the EC2 server has no IAM role (A2) |
| `HTTP 403` with `UnrecognizedClientException` or `InvalidSignatureException` | wrong key or secret (copy them again, no spaces) |
| `HTTP 403 AccessDeniedException` | the policy from A2 is not attached to the user or role |
| `MessageRejected: Email address is not verified` | the domain isn't verified in this region (A1), or the account is still in the sandbox (A3) |
| `EndpointConnectionError` | `AWS_REGION` is misspelled, or the server can't reach the internet |
| `HTTP 429` | sending limit reached; ask for a higher one in SES → Account dashboard |
| counted as sent but not in the inbox | check spam; finish A1 (DKIM) and the DMARC record |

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
