from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from urllib.parse import quote_plus

password = quote_plus("Texto@10455")
DATABASE_URL = (
    f"mssql+pyodbc://sa:{password}@vmi3299861\\SQLEXPRESSTEXTO/task_manager"
    "?driver=ODBC+Driver+18+for+SQL+Server"
    "&Encrypt=no"
    "&TrustServerCertificate=yes"
)
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine)
Base = declarative_base()
