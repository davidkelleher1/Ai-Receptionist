from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import time

from app.api.v1.endpoints import businesses, chat, leads, auth, webhooks

app = FastAPI(title="AI Receptionist API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Rate limiting
ip_rate_limit = {}
IP_WINDOW = 60
IP_MAX = 100

@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    ip = request.client.host
    now = time.time()
    if ip not in ip_rate_limit:
        ip_rate_limit[ip] = []
    ip_rate_limit[ip] = [t for t in ip_rate_limit[ip] if now - t < IP_WINDOW]
    if len(ip_rate_limit[ip]) >= IP_MAX:
        return JSONResponse(content={"detail": "Rate limit exceeded"}, status_code=429)
    ip_rate_limit[ip].append(now)
    return await call_next(request)

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(businesses.router, prefix="/api/businesses", tags=["businesses"])
app.include_router(chat.router, prefix="/api", tags=["chat"])
app.include_router(leads.router, prefix="/api/leads", tags=["leads"])
app.include_router(webhooks.router, prefix="/api/webhooks", tags=["webhooks"])

@app.get("/")
def root():
    return {"message": "AI Receptionist API v2"}
