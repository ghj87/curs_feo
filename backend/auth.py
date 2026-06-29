"""Аутентификация и авторизация.

Пароли хранятся в виде криптографического хеша (алгоритм PBKDF2-HMAC-SHA256
со случайной солью). Для авторизации используется самостоятельно
реализованный токен формата JWT (HS256): три части, разделённые точкой,
закодированные в base64url; подпись вычисляется по алгоритму HMAC-SHA256.
"""
import hashlib
import hmac
import os
import json
import base64
import time
from functools import wraps

from flask import request, jsonify, g

from db import get_connection

SECRET_KEY = b"itreport-secret-key-change-in-production-2026"
TOKEN_TTL = 60 * 60 * 8           # срок жизни токена — 8 часов
PBKDF2_ITERATIONS = 120_000


# ----------------------- Пароли -----------------------
def hash_password(password: str) -> str:
    """Возвращает строку вида pbkdf2_sha256$итерации$соль$хеш."""
    salt = os.urandom(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, PBKDF2_ITERATIONS)
    return "pbkdf2_sha256${}${}${}".format(
        PBKDF2_ITERATIONS,
        base64.b64encode(salt).decode(),
        base64.b64encode(dk).decode(),
    )


def verify_password(password: str, stored: str) -> bool:
    try:
        _, iterations, salt_b64, hash_b64 = stored.split("$")
        salt = base64.b64decode(salt_b64)
        expected = base64.b64decode(hash_b64)
        dk = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, int(iterations))
        return hmac.compare_digest(dk, expected)   # защита от тайминг-атак
    except Exception:
        return False


# ----------------------- Токены (JWT, HS256) -----------------------
def _b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def create_token(user_id: int) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {"sub": user_id, "exp": int(time.time()) + TOKEN_TTL}
    h = _b64url(json.dumps(header, separators=(",", ":")).encode())
    p = _b64url(json.dumps(payload, separators=(",", ":")).encode())
    signing_input = f"{h}.{p}".encode()
    signature = hmac.new(SECRET_KEY, signing_input, hashlib.sha256).digest()
    return f"{h}.{p}.{_b64url(signature)}"


def decode_token(token: str):
    """Проверяет подпись и срок действия токена, возвращает payload или None."""
    try:
        h, p, sig = token.split(".")
        signing_input = f"{h}.{p}".encode()
        expected = hmac.new(SECRET_KEY, signing_input, hashlib.sha256).digest()
        if not hmac.compare_digest(_b64url_decode(sig), expected):
            return None
        payload = json.loads(_b64url_decode(p))
        if payload.get("exp", 0) < int(time.time()):
            return None  # срок действия истёк
        return payload
    except Exception:
        return None


def get_user_by_id(user_id: int):
    conn = get_connection()
    row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    conn.close()
    return dict(row) if row else None


def authenticate(email: str, password: str):
    conn = get_connection()
    row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    conn.close()
    if not row or not verify_password(password, row["hashed_password"]):
        return None
    return dict(row)


# ----------------------- Декораторы доступа -----------------------
def login_required(fn):
    """Допускает к ресурсу только аутентифицированного пользователя."""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        header = request.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            return jsonify({"detail": "Требуется авторизация"}), 401
        payload = decode_token(header[7:])
        if not payload:
            return jsonify({"detail": "Недействительный или истёкший токен"}), 401
        user = get_user_by_id(payload["sub"])
        if not user or not user["is_active"]:
            return jsonify({"detail": "Пользователь не найден"}), 401
        g.current_user = user
        return fn(*args, **kwargs)
    return wrapper


def admin_required(fn):
    """Допускает к ресурсу только пользователя с правами администратора."""
    @wraps(fn)
    @login_required
    def wrapper(*args, **kwargs):
        if g.current_user["role"] != "admin":
            return jsonify(
                {"detail": "Недостаточно прав: требуется доступ администратора"}), 403
        return fn(*args, **kwargs)
    return wrapper


def public_user(user: dict) -> dict:
    """Убирает из объекта пользователя хеш пароля перед отправкой клиенту."""
    return {k: v for k, v in user.items() if k != "hashed_password"}
