# Import necessary libraries and modules
from fastapi import FastAPI, Request
from fastapi.templating import Jinja2Templates
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
import os
from sqlalchemy import text
from app.core.database import master_engine, ROOT_ENGINE
from app.website_creator.router import router as builder_router
from app.tenant.router import router as tenant_router
from app.master.models import MasterBase
from app.core.database import master_engine, ROOT_ENGINE

app = FastAPI(title="AI Website Builder")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

static_path = os.path.join(os.path.dirname(__file__), "static")
if os.path.exists(static_path):
    app.mount("/static", StaticFiles(directory=static_path), name="static")


# Initialize Master Database on Startup
@app.on_event("startup")
def startup_event():
    with ROOT_ENGINE.connect() as conn:
        conn.execute(text("CREATE DATABASE IF NOT EXISTS master_db"))
        conn.commit()
    MasterBase.metadata.create_all(bind=master_engine)


templates = Jinja2Templates(directory="app/templates")

# Routers
app.include_router(builder_router)
app.include_router(tenant_router)


@app.get("/")
async def builder_ui(request: Request):
    return templates.TemplateResponse("website_builder.html", {"request": request})

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)