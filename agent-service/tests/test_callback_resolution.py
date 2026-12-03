import jwt

from app.config import settings
from app.next_client import NextClient
from app.security import AUDIENCE, verify_token, verify_token_with_callback


def _mint(claims: dict) -> str:
    return jwt.encode({"aud": AUDIENCE, **claims}, settings.agent_service_secret, algorithm="HS256")


def test_verify_token_with_callback_extracts_valid_http_url():
    token = _mint({"sub": "user-123", "cb": "https://toure-preview.vercel.app/"})
    sub, cb = verify_token_with_callback(token)
    assert sub == "user-123"
    assert cb == "https://toure-preview.vercel.app"
    assert verify_token(token) == "user-123"


def test_verify_token_with_callback_ignores_non_http_schemes():
    token = _mint({"sub": "user-123", "cb": "javascript:alert(1)"})
    sub, cb = verify_token_with_callback(token)
    assert sub == "user-123"
    assert cb is None


def test_resolve_next_base_url_priority(monkeypatch):
    monkeypatch.delenv("NEXT_INTERNAL_BASE_URL", raising=False)
    monkeypatch.delenv("VERCEL_URL", raising=False)

    assert settings.resolve_next_base_url("https://demo.vercel.app/") == "https://demo.vercel.app"
    assert settings.resolve_next_base_url("ftp://bad.example.com") == settings.next_internal_base_url

    monkeypatch.setenv("NEXT_INTERNAL_BASE_URL", "http://localhost:3005/")
    assert settings.resolve_next_base_url("https://demo.vercel.app") == "http://localhost:3005"


def test_next_client_attaches_protection_bypass_header(monkeypatch):
    monkeypatch.setenv("VERCEL_AUTOMATION_BYPASS_SECRET", "bypass-secret-123")
    client = NextClient("https://demo.vercel.app/", "tok")
    assert client._base_url == "https://demo.vercel.app"
    assert client._headers["Authorization"] == "Bearer tok"
    assert client._headers["x-vercel-protection-bypass"] == "bypass-secret-123"
