"""Слой доступа к базе данных SQLite.

База данных содержит шесть таблиц:
    users           — пользователи системы (роли: администратор, менеджер);
    clients         — клиенты (контрагенты);
    services        — каталог ИТ-услуг с ценами;
    service_records — записи об оказанных услугах (учёт выполненных работ);
    reports         — сформированные отчётные формы;
    report_items    — позиции (строки) отчётной формы.
"""
import os
import sqlite3

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "data", "itreport.db")

# DDL-описание схемы базы данных.
SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name       TEXT NOT NULL,
    email           TEXT UNIQUE NOT NULL,
    hashed_password TEXT NOT NULL,
    role            TEXT NOT NULL DEFAULT 'manager',  -- admin | manager
    position        TEXT DEFAULT '',
    is_active       INTEGER DEFAULT 1,
    created_at      TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS clients (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    name           TEXT NOT NULL,
    inn            TEXT DEFAULT '',
    contact_person TEXT DEFAULT '',
    phone          TEXT DEFAULT '',
    email          TEXT DEFAULT '',
    address        TEXT DEFAULT '',
    created_at     TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS services (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    category    TEXT DEFAULT '',
    unit        TEXT DEFAULT 'час',
    price       REAL DEFAULT 0,
    description TEXT DEFAULT '',
    is_active   INTEGER DEFAULT 1,
    created_at  TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS service_records (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    date        TEXT NOT NULL,
    client_id   INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    service_id  INTEGER NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    executor_id INTEGER REFERENCES users(id),
    quantity    REAL DEFAULT 1,
    price       REAL DEFAULT 0,
    comment     TEXT DEFAULT '',
    status      TEXT DEFAULT 'completed',
    created_at  TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reports (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    number       TEXT NOT NULL,
    kind         TEXT NOT NULL,                 -- act | invoice | summary | registry
    client_id    INTEGER REFERENCES clients(id),
    author_id    INTEGER REFERENCES users(id),
    period_start TEXT,
    period_end   TEXT,
    total        REAL DEFAULT 0,
    created_at   TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS report_items (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    report_id    INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    record_id    INTEGER REFERENCES service_records(id),
    service_name TEXT DEFAULT '',
    unit         TEXT DEFAULT '',
    quantity     REAL DEFAULT 0,
    price        REAL DEFAULT 0,
    amount       REAL DEFAULT 0
);

-- Оплаты по счетам (учёт поступления денежных средств и задолженности).
CREATE TABLE IF NOT EXISTS payments (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    report_id  INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    date       TEXT NOT NULL,
    amount     REAL DEFAULT 0,
    comment    TEXT DEFAULT '',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
"""


def get_connection() -> sqlite3.Connection:
    """Создаёт подключение к БД с доступом к строкам по именам столбцов."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    """Создаёт таблицы при первом запуске на основе DDL-описания схемы."""
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = get_connection()
    conn.executescript(SCHEMA)
    conn.commit()
    conn.close()


def row_to_dict(row: sqlite3.Row) -> dict:
    return dict(row) if row is not None else None


def rows_to_list(rows) -> list:
    return [dict(r) for r in rows]
