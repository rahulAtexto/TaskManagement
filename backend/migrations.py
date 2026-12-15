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

        # user_permissions.user_id was once changed to text on the live server.
        # The code compares it with a user's number, which PostgreSQL refuses
        # for a text column, so turn it back into a number (keeps every row).
        if engine.dialect.name == "postgresql" and insp.has_table("user_permissions"):
            col = next((c for c in insp.get_columns("user_permissions") if c["name"] == "user_id"), None)
            if col is not None and "INT" not in str(col["type"]).upper():
                bad = conn.execute(text(
                    "SELECT COUNT(*) FROM user_permissions "
                    "WHERE user_id IS NOT NULL AND btrim(user_id) !~ '^[0-9]+$'"
                )).scalar()
                if bad:
                    print(f" [migration] WARNING: user_permissions.user_id has {bad} non-number "
                          "values; left as text. Permission checks may fail.")
                else:
                    conn.execute(text(
                        "ALTER TABLE user_permissions ALTER COLUMN user_id TYPE INTEGER "
                        "USING NULLIF(btrim(user_id), '')::integer"
                    ))
                    print(" [migration] changed user_permissions.user_id to a number")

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
