"""
Quran Recitation Validator — main server.
Serves FastAPI on port 7860 (HuggingFace Spaces compatible).
Static React build is served from ./frontend/dist/.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel

from validator_mcp import validate_recitation

# ── App ──────────────────────────────────────────────────────────────────────

app = FastAPI(title="Quran Recitation Validator", version="2.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
)


# ── API routes ───────────────────────────────────────────────────────────────

class ValidateRequest(BaseModel):
    text: str


@app.post("/api/validate")
async def validate(req: ValidateRequest):
    return await validate_recitation(req.text)


@app.get("/api/health")
def health():
    return {"status": "ok", "version": "2.2.0"}


# ── Static frontend ──────────────────────────────────────────────────────────
# Serve React build; must be mounted AFTER API routes.

_DIST = Path(__file__).parent / "frontend" / "dist"

if _DIST.exists():
    app.mount("/assets", StaticFiles(directory=_DIST / "assets"), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def spa_fallback(full_path: str):
        """Return index.html for all non-API routes (SPA fallback)."""
        return FileResponse(_DIST / "index.html")
else:
    @app.get("/", include_in_schema=False)
    def root():
        return {"message": "Frontend not built. Run: cd frontend && npm run build"}


# ── Entry point ──────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=7860)
