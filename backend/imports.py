"""Импорт справочников (клиентов и услуг) из файлов CSV и Excel."""
import csv
import io

from openpyxl import load_workbook

from db import get_connection

# Сопоставление заголовков столбцов (рус./англ.) с полями таблиц.
CLIENT_FIELDS = {
    "name": ["наименование", "название", "организация", "клиент", "name"],
    "inn": ["инн", "inn"],
    "contact_person": ["контактное лицо", "контакт", "contact", "contact_person"],
    "phone": ["телефон", "phone", "тел"],
    "email": ["email", "почта", "e-mail"],
    "address": ["адрес", "address"],
}
SERVICE_FIELDS = {
    "name": ["наименование", "название", "услуга", "name"],
    "category": ["категория", "category"],
    "unit": ["единица", "ед", "ед.", "unit", "ед. изм."],
    "price": ["цена", "стоимость", "price"],
    "description": ["описание", "description", "примечание"],
}


def _read_rows(filename: str, data: bytes):
    """Возвращает список строк (списков ячеек) из CSV или XLSX."""
    name = (filename or "").lower()
    if name.endswith((".xlsx", ".xlsm")):
        wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
        ws = wb.active
        rows = []
        for r in ws.iter_rows(values_only=True):
            rows.append(["" if c is None else str(c).strip() for c in r])
        return rows
    # CSV: автоопределение разделителя (запятая или точка с запятой)
    text = data.decode("utf-8-sig", errors="replace")
    sample = text[:2048]
    delim = ";" if sample.count(";") >= sample.count(",") else ","
    reader = csv.reader(io.StringIO(text), delimiter=delim)
    return [[(c or "").strip() for c in row] for row in reader]


def _map_columns(header, fields):
    """Сопоставляет индексы столбцов с полями по заголовку."""
    idx = {}
    norm = [h.lower().strip() for h in header]
    for field, aliases in fields.items():
        for i, h in enumerate(norm):
            if h in aliases:
                idx[field] = i
                break
    return idx


def import_clients(filename, data) -> dict:
    rows = _read_rows(filename, data)
    if not rows:
        return {"added": 0, "skipped": 0, "errors": ["Файл пуст"]}
    cols = _map_columns(rows[0], CLIENT_FIELDS)
    # Если заголовок не распознан — считаем порядок столбцов фиксированным.
    if "name" not in cols:
        cols = {"name": 0, "inn": 1, "contact_person": 2, "phone": 3,
                "email": 4, "address": 5}
        start = 0
    else:
        start = 1

    def cell(row, field):
        i = cols.get(field)
        return row[i] if i is not None and i < len(row) else ""

    conn = get_connection()
    added, skipped = 0, 0
    try:
        for row in rows[start:]:
            if not any(row):
                continue
            name = cell(row, "name")
            if not name:
                skipped += 1
                continue
            conn.execute(
                "INSERT INTO clients (name, inn, contact_person, phone, email, "
                "address) VALUES (?,?,?,?,?,?)",
                (name, cell(row, "inn"), cell(row, "contact_person"),
                 cell(row, "phone"), cell(row, "email"), cell(row, "address")))
            added += 1
        conn.commit()
    finally:
        conn.close()
    return {"added": added, "skipped": skipped, "errors": []}


def import_services(filename, data) -> dict:
    rows = _read_rows(filename, data)
    if not rows:
        return {"added": 0, "skipped": 0, "errors": ["Файл пуст"]}
    cols = _map_columns(rows[0], SERVICE_FIELDS)
    if "name" not in cols:
        cols = {"name": 0, "category": 1, "unit": 2, "price": 3, "description": 4}
        start = 0
    else:
        start = 1

    def cell(row, field):
        i = cols.get(field)
        return row[i] if i is not None and i < len(row) else ""

    def to_price(v):
        try:
            return float(str(v).replace(" ", "").replace(",", "."))
        except Exception:
            return 0.0

    conn = get_connection()
    added, skipped = 0, 0
    try:
        for row in rows[start:]:
            if not any(row):
                continue
            name = cell(row, "name")
            if not name:
                skipped += 1
                continue
            conn.execute(
                "INSERT INTO services (name, category, unit, price, description) "
                "VALUES (?,?,?,?,?)",
                (name, cell(row, "category"), cell(row, "unit") or "час",
                 to_price(cell(row, "price")), cell(row, "description")))
            added += 1
        conn.commit()
    finally:
        conn.close()
    return {"added": added, "skipped": skipped, "errors": []}


CLIENT_TEMPLATE = ("Наименование;ИНН;Контактное лицо;Телефон;Email;Адрес\n"
                   "ООО «Пример»;7700000000;Иванов И.И.;"
                   "+7 (495) 000-00-00;mail@example.ru;г. Москва\n")
SERVICE_TEMPLATE = ("Наименование;Категория;Единица;Цена;Описание\n"
                    "Настройка оборудования;Поддержка;час;1500;Пример услуги\n")
