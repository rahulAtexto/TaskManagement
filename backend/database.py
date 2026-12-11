import os
from urllib.parse import quote, unquote

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Reads backend/.env (DATABASE_URL, SECRET_KEY ...)
load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))


def _normalise_url(url: str) -> str:
    """
    Make a URL like  postgresql://postgres:my@pass@localhost:5432/Taskmanagement
    safe to use. The password contains "@", which normally breaks the URL, so
    we split on the LAST "@" and encode the password ourselves.
    """
    url = url.strip().strip('"').strip("'")
    scheme, sep, rest = url.partition("://")
    if not sep or "@" not in rest:
        return url

    credentials, _, host_part = rest.rpartition("@")
    username, colon, password = credentials.partition(":")
    if colon:
        credentials = f"{username}:{quote(unquote(password), safe='')}"

    # "postgres://" is an old alias that SQLAlchemy no longer accepts
    if scheme == "postgres":
        scheme = "postgresql"

    return f"{scheme}://{credentials}@{host_part}"


DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError(
        "DATABASE_URL is not set. Create backend/.env (copy backend/.env.example) "
        "and put your PostgreSQL connection URL in it."
    )

engine = create_engine(_normalise_url(DATABASE_URL), pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine)
Base = declarative_base()
