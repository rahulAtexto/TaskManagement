"""
Creates (or repairs) the first admin user so you can log in on a fresh database.

Run from the backend folder:

    python create_admin.py
    python create_admin.py myadmin MyPassword1
"""
import sys

from passlib.context import CryptContext

import models
from database import SessionLocal, engine
import migrations
from schemas import VALID_PERMISSIONS

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def main():
    user_id = sys.argv[1] if len(sys.argv) > 1 else "admin"
    password = sys.argv[2] if len(sys.argv) > 2 else "Admin@123"

    migrations.run(engine)   # creates tables and adds any new columns
    db = SessionLocal()
    try:
        admin = db.query(models.User).filter(models.User.user_id == user_id).first()
        if admin is None:
            admin = models.User(user_id=user_id, name="Administrator", user_type="superadmin")
            db.add(admin)

        admin.password = pwd_context.hash(password)
        admin.is_active = True
        admin.user_type = "superadmin"
        admin.status = "active"
        admin.deleted = False
        db.flush()

        # give the admin every permission
        db.query(models.UserPermission).filter(
            models.UserPermission.user_id == admin.id
        ).delete()
        for code in sorted(VALID_PERMISSIONS):
            db.add(models.UserPermission(user_id=admin.id, permission_code=code))

        db.commit()
        print(f"Super Admin ready ->  User ID: {user_id}   Password: {password}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
