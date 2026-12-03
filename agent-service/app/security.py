import jwt
from fastapi import HTTPException

from .config import settings

AUDIENCE = "agent-service"


def verify_token_with_callback(token: str) -> tuple[str, str | None]:
    """Verifies the short-lived JWT Next.js mints per chat turn (see
    toure/lib/auth/agent-jwt.ts). Returns (user_id, callback_base_url)."""
    try:
        payload = jwt.decode(token, settings.agent_service_secret, algorithms=["HS256"], audience=AUDIENCE)
    except jwt.PyJWTError as exc:
        raise HTTPException(status_code=401, detail=f"Invalid or expired token: {exc}") from exc

    sub = payload.get("sub")
    if not isinstance(sub, str) or not sub:
        raise HTTPException(status_code=401, detail="Token missing subject")

    cb = payload.get("cb")
    callback_url = cb.rstrip("/") if isinstance(cb, str) and cb.startswith(("http://", "https://")) else None
    return sub, callback_url


def verify_token(token: str) -> str:
    """Verifies the short-lived JWT Next.js mints per chat turn (see
    toure/lib/auth/agent-jwt.ts). Returns the user id (the token's `sub`)."""
    sub, _ = verify_token_with_callback(token)
    return sub
