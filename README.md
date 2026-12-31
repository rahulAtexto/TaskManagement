# TaskManagement

- **backend/**: Python (FastAPI) API on PostgreSQL, port 8000
- **frontend/**: React app, port 3000

## One-time setup (Windows)

Install these first: **Python 3.11+** (tick "Add Python to PATH"), **Node.js 18+**, **PostgreSQL**.

### 1. Create the database
In pgAdmin (or `psql`), create an empty database named `Taskmanagement`.
The tables are created automatically the first time the backend starts.

### 2. Backend
```powershell
cd D:\Taskmanagement\backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```
Create a file named `.env` in the `backend` folder with these two lines (your real values):
```
DATABASE_URL=postgresql://postgres:<your password>@localhost:5432/Taskmanagement
SECRET_KEY=<any long random text>
```
Create the first admin login (only needed once, on an empty database):
```powershell
python create_admin.py
```
This makes user `admin` with password `Admin@123`. To choose your own: `python create_admin.py myadmin MyPass@123`.

### 3. Frontend
```powershell
cd D:\Taskmanagement\frontend
npm install
```

## Running every day (two terminals)

**Terminal 1: backend**
```powershell
cd D:\Taskmanagement\backend
.\venv\Scripts\Activate.ps1
uvicorn main:app --reload --port 8000
```

**Terminal 2: frontend**
```powershell
cd D:\Taskmanagement\frontend
npm start
```

Open http://localhost:3000. API docs: http://127.0.0.1:8000/docs

## Logins

| Who | How the account is made | Sees |
|---|---|---|
| **Super Admin** | `python create_admin.py` | Everything. Approves sign-ups, gives projects to members, adds members and customers |
| **Tionix Member** | Super Admin → Add User → *Tionix Member* (tick the permissions they should have) | Only the projects given to them, their own engineers, and customers of their projects (or that they added) |
| **Engineer** | Signs up on the login page (or Super Admin → Add User → *Engineer*) | Only the tasks assigned to them |
| **Customer** | Signs up on the login page (or Super Admin → Add Client) | Only their own projects. Never sees engineer details |

Everyone uses the same login page; the app sends each role to its own dashboard.
New sign-ups stay **waiting for approval** until the Super Admin approves them
(Menu → *Sign-up approvals*). An engineer is approved by choosing the member they work under and their day rates.

Member permissions work as before (User, Client, Sub Task, Task ticks). Task Assign, Task Manage and the
lists are always on for members. With *User add* a member can add engineers, who are placed under that member;
with *User edit/delete* or *Client edit/delete* they can only change their own engineers and customers.

Older accounts keep working: `admin` counts as Super Admin and `user` counts as Tionix Member.
If someone was logged in before this update, they are asked to log in once more.

## How a job flows

1. **Customer** creates a project.
2. **Super Admin** gives it to a Tionix member (Menu → *Project inbox*).
3. **Member** assigns an engineer (*Assign Task*). Every subtask is listed (grouped by test type), so the
   member can pick any of them. They can also set a time limit (for example 8 hours or 3 days); the timer
   starts at once. The task is now at stage *Collect device*.
4. **Engineer** opens the task → *Collect device*: model number, IMEI, device photo, selfie,
   signature and name of the person handing over, and location. Then *Submit proof*.
5. **Member** checks it (Menu → *Device proof check*): approve, or reject with a reason
   (the engineer then submits again).
6. **Member** starts the task (*Manage Task*). Starting is blocked until the proof is approved.
7. **Engineer** works through the subtasks. Their location is saved when they accept, start/finish a subtask,
   finish, and every 2 minutes while the task page is open.
8. When every subtask is done, the **engineer** presses *I have completed*.
9. **Member** opens Menu → *Deadlines & reviews* and either *Accepts* it (the task is completed), or
   *Sends it back*: they tick the subtasks to redo and write the reason. Only those subtasks open again;
   the member starts a new shift and the engineer redoes them. Everything is kept in the task's history.

### Deadlines and the timer

- The customer's deadline (from the project form) is shown to the Super Admin, the member and the engineer.
- On *Deadlines & reviews* the member can pause and resume the timer, give more time (hours or days),
  or set a new end date. If time runs out the task shows *Overdue*, but the engineer can keep working.
- The Super Admin sees every task there; a member sees only their own.

Tasks assigned before this update count as already approved, so they carry on as before.

Proof photos, selfies, signatures and ID proofs are saved in the private folder `PrivateFiles/`
(next to `backend`), never in the public `Documents` folder. Only people allowed to see that task can open them.

## Automatic emails

Emails are sent through Twilio SendGrid when:

| When | Who gets it |
|---|---|
| A task is assigned, or moved to another engineer | The engineer |
| The engineer presses *I have completed* | The task's Tionix member |
| The work is sent back for correction | The engineer, with the reason |
| The Super Admin gives the final approval | The engineer and the member |
| Someone uses *Forgot password* or *Forgot username* | That person (a code and their login ID) |
| A password was changed with that code | That person |
| Someone signs up | That person (confirmation) and the Super Admin (alert) |
| A sign-up is approved or rejected | That customer or engineer |
| Tionix creates an account for someone | That person (login ID, never the password) |
| A project is created | The customer and the Super Admin |
| A project is given to a member | That member |
| A project's deadline is changed | The engineers still working and their member |
| Every task of a project has the final approval | The customer |
| A task is moved | Also the engineer who had it / the new member |
| The device collection proof is submitted | The member |
| The device proof is approved or rejected | The engineer |
| The member approves the work | The Super Admin, for the final approval |
| The engineer takes back *I have completed* | The member |
| The time limit is extended or set again | The engineer |
| The deadline is tomorrow (from 9:00) | The engineers still working and their member |
| The deadline has passed, work not finished (from 9:00) | The same, and the Super Admin (on a project that goes on hold: only the engineers, the others get the hold email) |
| 2 hours of working time are left | The engineer |
| The time limit has run out | The engineer and the member |
| A project goes on hold because its deadline passed | The customer, the Tionix member and the Super Admin |
| A project on hold gets a new deadline | The member and the Super Admin (and the customer, when Tionix set the date) |
| The Super Admin unlocks a device return | The engineer (where to send the devices) |
| The engineer records the return proof | The Tionix member and the Super Admin |
| The member approves the return / it is rejected | The Super Admin / the engineer |
| The return gets the final approval | The engineer ("ready to dispatch") |
| The engineer marks the devices as dispatched | The customer, the member and the Super Admin |

To turn them on, add these to `backend/.env` and restart the backend (see `backend/.env.example`):
```
SENDGRID_API_KEY=<SendGrid API key with only the "Mail Send" permission>
EMAIL_FROM=notify@tionixone.com
ADMIN_EMAIL=<who hears about new sign-ups; leave out to use the email of every Super Admin account>
```
`EMAIL_FROM` must be on a domain verified in SendGrid. While either setting is missing, no email is sent and everything else works as usual. People without an
email address are skipped. If SendGrid is busy or unreachable an email is tried up to 3 times; failures are written to the backend log.

The last four are sent by the background check (`DEADLINE_CHECK_SECONDS`, `APP_TIMEZONE`), so the backend must be
running. Each goes out once; a new deadline or time limit starts them again. Work waiting for review gets no reminder.
Customers added by Tionix get their emails at the first contact person with an email address.

Tests: `python -m unittest discover tests` in `backend`.

## Forgot password / username

On the login page, everyone (Super Admin, Tionix member, engineer, customer) can press *Forgot password?* or
*Forgot username?*, enter the email of their account and get a 6-digit code. The code shows the username and lets them
choose a new password. Old passwords can't be shown: only a one-way hash is stored.

- Emails must be turned on (above). Accounts without an email address must ask Tionix; a customer added by Tionix uses
  the email of the first contact person.
- A code works once, for 10 minutes, and stops after 5 wrong tries. A new one can be sent every minute, at most 5 an hour.
- The page never says whether an email address has an account.

## Currency: US dollars only

Country pricing, engineers' rates, new tasks and their reports are in USD. Amounts saved earlier in another currency
are **not** relabelled (2000 rupees are not 2000 dollars): they keep their currency and are marked *enter in USD*. An
engineer can't get new tasks until both rates are entered in USD (User List > Edit).

To convert everything at once, old tasks and reports included, choose the exchange rates (what one dollar is worth) and run
this in `backend`. It only shows the changes until you add `--apply`. Back up the database first.
```
python convert_to_usd.py INR=90 CNY=7.1
```

## Screen sizes

Phone: the menu opens from the button at the top. Tablet: a narrow icon menu that opens over the page. Laptop, PC and TV:
the menu sits beside the page, and everything grows on screens from 1920 pixels wide. Wide tables scroll sideways.

## Deadline hold

In **Create Project** and **Project inbox → Edit**, the Super Admin can tick
*Put the project on hold when the deadline passes* (off by default).

When the deadline day is over (India time) and the project is not completed:
- the engineer can't start subtasks, press *I have completed*, upload documents or collect devices;
- the member can't start a shift, resume the timer or assign/move engineers; running timers are paused;
- still allowed: finishing a running subtask, returning devices, reviews and approvals, reports;
- everyone sees **On hold**; *Deadlines & reviews* has an **On hold** filter.

It ends as soon as the customer (Project List → *Set a new deadline*) or the Super Admin
(*Deadlines & reviews* → *Set new deadline*, or the project's edit form) sets a later date,
or the Super Admin unticks the setting. The emails above go out once each time.

A background check runs every 5 minutes for the timers and emails. Optional settings:
`APP_TIMEZONE` (default `Asia/Kolkata`) and `DEADLINE_CHECK_SECONDS` (default 300).

## Device return

Return details are no longer asked in Task Assign. Instead, after the work is done:

1. **Super Admin** - *Deadlines & reviews* → **Device returns**. The dropdown lists only engineers
   whose every task on a project is completed (approved by the member and the Super Admin) and who
   collected devices there. Pick one, enter the return address, contact and mobile (filled from the
   project), and press **Unlock return device**.
2. **Engineer** - the dashboard shows "You have to return the devices now" and a **Return devices**
   button. The form is the same as collecting (devices with IMEI already filled in, photos, selfie,
   signature, location) plus the choice **Via courier** or **By hand**. Nothing is sent yet.
3. **Tionix member** approves in *Device proofs*, then the **Super Admin** gives the final approval
   (or approves directly). A rejection sends it back to the engineer with the reason.
4. **Engineer** - "Ready to dispatch": sends the devices, then **Mark as dispatched** and enters the
   courier company and tracking number (courier) or who received them (by hand). These go in the
   email to the customer, the member and the Super Admin.

The Device returns table on *Deadlines & reviews* shows every return and its step.

## English / 中文

Every page has an *English / 中文* switch (login page, top bar, and the bottom of the menu).
The choice is remembered for the account.

With 中文 on, the **whole application** is shown in Chinese: menus, buttons, forms, tables,
pop-up messages, alerts and error messages from the server. What people type (names, addresses,
project IDs) stays exactly as typed.

Translations live in `frontend/src/i18n/zh_ui.js` (older pages and server messages) and
`frontend/src/i18n/zh.js` (new pages). To translate a new English text, add one line:
`"English text": "中文",`. `{n}` stands for a number, e.g. `"{n} tasks": "{n} 个任务"`.

## Location needs HTTPS

Phones and browsers only share location on **https://** sites (or `localhost`).
On the live server, make sure the site runs on HTTPS or engineers cannot submit proof.
