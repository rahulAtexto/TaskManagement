"""
Small, safe start-up migration.

models.Base.metadata.create_all() creates missing TABLES but never adds new
COLUMNS to tables that already exist. This adds the new columns (only if they
are missing) so an existing database keeps all its data.
"""
from sqlalchemy import inspect, text

import models

NEW_COLUMNS = {
    "users": {
        "organization_id": "INTEGER",
        "manager_id": "INTEGER",
        "status": "VARCHAR(20)",
        "country": "VARCHAR(100)",
        "rate_currency": "VARCHAR(10)",
        "rate_currency_symbol": "VARCHAR(10)",
        "city": "VARCHAR(100)",
        "skills": "VARCHAR(255)",
        "id_proof_file": "VARCHAR(255)",
        "photo_file": "VARCHAR(255)",
        "resume_file": "VARCHAR(255)",
        "language": "VARCHAR(10)",
        "created_at": "TIMESTAMP",
    },
    "Client": {
        "status": "VARCHAR(20)",
        "email": "VARCHAR(150)",
        "mobile": "VARCHAR(30)",
        "language": "VARCHAR(10)",
        "created_at": "TIMESTAMP",
        "created_by": "INTEGER",
    },
    "projects": {
        "member_id": "INTEGER",
        "member_assigned_at": "TIMESTAMP",
        "created_by_admin": "BOOLEAN DEFAULT FALSE",
        "created_by_user_id": "INTEGER",
        "deadline_original": "DATE",
        "deadline_extended_at": "TIMESTAMP",
        "hold_on_deadline": "BOOLEAN NOT NULL DEFAULT FALSE",
        "on_hold_since": "TIMESTAMP",
    },
    "device_proofs": {
        "return_id": "INTEGER",
        "method": "VARCHAR(20)",
        "courier_company": "VARCHAR(120)",
        "tracking_number": "VARCHAR(120)",
        "receiver_name": "VARCHAR(150)",
    },
    "task_assignments": {
        "member_id": "INTEGER",
        "stage": "VARCHAR(30)",
        "timeline_start": "TIMESTAMP",
        "timeline_end": "TIMESTAMP",
        "created_at": "TIMESTAMP",
        "timer_status": "VARCHAR(20)",
        "timer_remaining_s": "INTEGER",
        "completion_status": "VARCHAR(20)",
        "completion_note": "TEXT",
        "completed_at": "TIMESTAMP",
        "review_note": "TEXT",
        "reviewed_at": "TIMESTAMP",
        "rework_since": "TIMESTAMP",
        "rework_subtask_ids": "VARCHAR(500)",
        "rate_currency": "VARCHAR(10)",
        "rate_currency_symbol": "VARCHAR(10)",
        "member_review": "VARCHAR(20)",
        "member_reviewed_by": "INTEGER",
        "member_reviewed_at": "TIMESTAMP",
        "member_review_note": "TEXT",
        "admin_review": "VARCHAR(20)",
        "admin_reviewed_by": "INTEGER",
        "admin_reviewed_at": "TIMESTAMP",
        "admin_review_note": "TEXT",
    },
}

DEFAULT_ORGANIZATION = "Tionix"


def run(engine):
    models.Base.metadata.create_all(bind=engine)
    insp = inspect(engine)
    q = engine.dialect.identifier_preparer.quote

    with engine.begin() as conn:
        for table, columns in NEW_COLUMNS.items():
            if not insp.has_table(table):
                continue
            existing = {c["name"] for c in insp.get_columns(table)}
            for name, ddl in columns.items():
                if name not in existing:
                    conn.execute(text(f"ALTER TABLE {q(table)} ADD COLUMN {q(name)} {ddl}"))
                    print(f" [migration] added {table}.{name}")

        # user_permissions.user_id was once changed to text on the live server,
        # and older code saved the LOGIN NAME there (e.g. "admin") instead of
        # the user's number. The code compares it with a user's number, which
        # PostgreSQL refuses for a text column. Fix it once, keeping every
        # permission: login names become the user's number, exact duplicates
        # are dropped, then the column becomes a number. A copy of the table
        # is kept as user_permissions_backup.
        if engine.dialect.name == "postgresql" and insp.has_table("user_permissions"):
            col = next((c for c in insp.get_columns("user_permissions") if c["name"] == "user_id"), None)
            if col is not None and "INT" not in str(col["type"]).upper():
                not_number = "NOT (btrim(p.user_id) ~ '^[0-9]+$')"
                unknown = conn.execute(text(
                    "SELECT COUNT(*) FROM user_permissions p WHERE p.user_id IS NOT NULL "
                    f"AND {not_number} AND NOT EXISTS "
                    "(SELECT 1 FROM users u WHERE u.user_id = btrim(p.user_id))"
                )).scalar()
                if unknown:
                    print(f" [migration] WARNING: user_permissions has {unknown} rows whose user_id "
                          "is neither a number nor a known login name; left unchanged.")
                else:
                    if not insp.has_table("user_permissions_backup"):
                        conn.execute(text("CREATE TABLE user_permissions_backup AS SELECT * FROM user_permissions"))
                    moved = conn.execute(text(
                        "UPDATE user_permissions p SET user_id = u.id::text FROM users u "
                        f"WHERE u.user_id = btrim(p.user_id) AND {not_number}"
                    )).rowcount
                    dupes = conn.execute(text(
                        "DELETE FROM user_permissions a USING user_permissions b "
                        "WHERE a.id > b.id AND btrim(a.user_id) = btrim(b.user_id) "
                        "AND a.permission_code IS NOT DISTINCT FROM b.permission_code"
                    )).rowcount
                    conn.execute(text(
                        "ALTER TABLE user_permissions ALTER COLUMN user_id TYPE INTEGER "
                        "USING NULLIF(btrim(user_id), '')::integer"
                    ))
                    print(f" [migration] user_permissions.user_id is now a number "
                          f"({moved} login names converted, {dupes} duplicates removed)")

        # Timers now wait until the device-collection proof is approved. Tasks
        # whose device step is still open but whose timer is already running
        # get their full time back, and it starts when the proof is approved.
        if engine.dialect.name == "postgresql" and insp.has_table("task_assignments"):
            n = conn.execute(text(
                "UPDATE task_assignments SET timer_status = 'waiting', "
                "timer_remaining_s = GREATEST(0, EXTRACT(EPOCH FROM (timeline_end - timeline_start)))::int, "
                "timeline_start = NULL, timeline_end = NULL "
                "WHERE timer_status = 'running' "
                "AND stage IN ('collection', 'proof_submitted', 'proof_rejected') "
                "AND timeline_start IS NOT NULL AND timeline_end IS NOT NULL"
            )).rowcount
            if n:
                print(f" [migration] {n} timer(s) now wait for the device proof")

        # Timers now count only while the member's session is open (Start ... End).
        # A timer running with no open session is paused, keeping its time left;
        # the member's next Start resumes it.
        if engine.dialect.name == "postgresql" and insp.has_table("task_assignments") \
                and insp.has_table("project_execution"):
            n = conn.execute(text(
                "UPDATE task_assignments t SET timer_status = 'paused', "
                "timer_remaining_s = EXTRACT(EPOCH FROM (t.timeline_end - (now() AT TIME ZONE 'utc')))::int, "
                "timeline_end = NULL "
                "WHERE t.timer_status = 'running' AND t.timeline_end IS NOT NULL "
                "AND NOT EXISTS (SELECT 1 FROM project_execution e "
                "WHERE e.task_assignment_id = t.id AND e.end_time IS NULL)"
            )).rowcount
            if n:
                print(f" [migration] {n} timer(s) paused until the next session Start")

        # Engineers with no currency saved get their country's (pricing first).
        if insp.has_table("users"):
            from country_currency import COUNTRY_CURRENCY
            prices = {}
            if insp.has_table("country_pricing"):
                prices = {(c or "").strip().lower(): (cur, sym) for c, cur, sym in conn.execute(text(
                    "SELECT country, currency, currency_symbol FROM country_pricing"))}
            fixed = 0
            for uid, country in conn.execute(text(
                    "SELECT id, country FROM users WHERE user_type = 'engineer' "
                    "AND rate_currency IS NULL AND country IS NOT NULL")).fetchall():
                key = (country or "").strip().lower()
                cur = prices.get(key) or COUNTRY_CURRENCY.get(key)
                if cur and cur[0]:
                    conn.execute(text("UPDATE users SET rate_currency = :c, rate_currency_symbol = :s WHERE id = :i"),
                                 {"c": cur[0], "s": cur[1] or cur[0], "i": uid})
                    fixed += 1
            if fixed:
                print(f" [migration] {fixed} engineer(s) got their country's currency")

        # Older tasks get their engineer's currency (rates were entered in it).
        if engine.dialect.name == "postgresql" and insp.has_table("task_assignments"):
            n = conn.execute(text(
                "UPDATE task_assignments t SET rate_currency = u.rate_currency, "
                "rate_currency_symbol = u.rate_currency_symbol "
                "FROM users u WHERE u.id = t.engineer_id AND t.rate_currency IS NULL "
                "AND u.rate_currency IS NOT NULL"
            )).rowcount
            if n:
                print(f" [migration] {n} task(s) got their engineer's currency")

        # Make sure the first organisation exists
        org_id = conn.execute(
            text("SELECT id FROM organizations WHERE name = :n"), {"n": DEFAULT_ORGANIZATION}
        ).scalar()
        if org_id is None:
            conn.execute(text("INSERT INTO organizations (name) VALUES (:n)"), {"n": DEFAULT_ORGANIZATION})
            org_id = conn.execute(
                text("SELECT id FROM organizations WHERE name = :n"), {"n": DEFAULT_ORGANIZATION}
            ).scalar()

        # Members and engineers without an organisation belong to Tionix
        conn.execute(
            text(
                "UPDATE users SET organization_id = :o "
                "WHERE organization_id IS NULL AND user_type IN ('member', 'user', 'engineer')"
            ),
            {"o": org_id},
        )
