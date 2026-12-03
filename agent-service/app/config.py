import os
from dataclasses import dataclass, field

from dotenv import load_dotenv

load_dotenv()


def _default_next_base_url() -> str:
    explicit = os.environ.get("NEXT_INTERNAL_BASE_URL", "").strip()
    if explicit:
        return explicit.rstrip("/")
    vercel_url = os.environ.get("VERCEL_URL", "").strip()
    if vercel_url:
        if not vercel_url.startswith(("http://", "https://")):
            vercel_url = f"https://{vercel_url}"
        return vercel_url.rstrip("/")
    return "http://localhost:3000"


@dataclass
class Settings:
    # Must be byte-identical to toure/.env.local's AGENT_SERVICE_SECRET - this
    # is the shared key that lets Next.js and this service trust each other's
    # short-lived tokens without a shared session store.
    agent_service_secret: str = field(default_factory=lambda: _require("AGENT_SERVICE_SECRET"))
    next_internal_base_url: str = field(default_factory=_default_next_base_url)
    groq_api_key: str = field(default_factory=lambda: os.environ.get("GROQ_API_KEY", ""))
    groq_model: str = field(default_factory=lambda: os.environ.get("GROQ_MODEL", "openai/gpt-oss-120b"))

    def resolve_next_base_url(self, callback_url: str | None = None) -> str:
        """Prefer an explicit NEXT_INTERNAL_BASE_URL override, then the signed
        per-request callback URL from Next.js, then VERCEL_URL / localhost."""
        explicit = os.environ.get("NEXT_INTERNAL_BASE_URL", "").strip()
        if explicit:
            return explicit.rstrip("/")
        if callback_url and callback_url.startswith(("http://", "https://")):
            return callback_url.rstrip("/")
        return self.next_internal_base_url


def _require(name: str) -> str:
    value = os.environ.get(name)
    if not value:
        raise RuntimeError(f"Missing {name} environment variable - copy agent-service/.env.example to .env and fill it in.")
    return value


settings = Settings()
