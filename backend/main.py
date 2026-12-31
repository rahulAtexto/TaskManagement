
import os

import os

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
import models
from database import engine
from routes import user_routes
from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded
from slowapi import Limiter
from slowapi.util import get_remote_address

import migrations
migrations.run(engine)

app = FastAPI()
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Go one level up from Backend_folder
PARENT_DIR = os.path.dirname(BASE_DIR)

UPLOAD_DIR = os.path.join(PARENT_DIR, "Documents")

# Ensure the directory exists
os.makedirs(UPLOAD_DIR, exist_ok=True)

print(f" Documents folder mounted from: {UPLOAD_DIR}")

# Mount the folder so files can be accessed via /Documents/filename
app.mount("/Documents", StaticFiles(directory=UPLOAD_DIR), name="documents")
app.add_middleware(
    CORSMiddleware,
    # Websites allowed to call the API. Set SITE_DOMAINS in backend/.env
    # (comma separated) when the domain changes; no code change needed.
    allow_origins=[
        f"{scheme}://{d.strip()}"
        for d in os.getenv("SITE_DOMAINS", "tionixone.com,www.tionixone.com").split(",") if d.strip()
        for scheme in ("https", "http")
    ] + ["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
@app.exception_handler(RateLimitExceeded)
async def rate_limit_exceeded_handler(request: Request, exc: RateLimitExceeded):
    return JSONResponse(
        status_code=429,
        content={"detail": "Too many requests. Try again later."}
    )

# ── Catch-all for unexpected errors (hide stack traces) ──
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    # Print the real error in the terminal (the browser still only sees a generic message)
    import traceback
    traceback.print_exception(type(exc), exc, exc.__traceback__)
    
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error. Please try again later."}
    )
app.include_router(user_routes.router)

from routes import workflow_routes
app.include_router(workflow_routes.router)

from routes import return_routes          # device return after completion
app.include_router(return_routes.router)

from routes import password_routes        # forgot password / username
app.include_router(password_routes.router)

import deadline_hold          # puts projects on hold when their deadline passes
deadline_hold.start()


