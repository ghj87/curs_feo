"""Серверная часть автоматизированной системы составления отчётных форм
ИТ-услуг «ITReport».

Реализует REST API (обмен данными в формате JSON) и отдаёт клиентское
одностраничное приложение (SPA). Точка запуска:

    python server.py            — запуск сервера на http://127.0.0.1:8000
"""
import io
import os
import urllib.parse
from datetime import datetime

from flask import (Flask, request, jsonify, g, send_from_directory,
                   send_file)

from db import get_connection, init_db, rows_to_list
import auth
import reports as reports_logic
import exporters
import pdf_html
import imports
from seed import seed

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")

app = Flask(__name__, static_folder=None)


# ======================================================================
#  Отдача клиентского приложения (SPA)
# ======================================================================
@app.route("/")
def index():
    return send_from_directory(STATIC_DIR, "index.html")


@app.route("/<path:path>")
def static_files(path):
    full = os.path.join(STATIC_DIR, path)
    if os.path.isfile(full):
        return send_from_directory(STATIC_DIR, path)
    # Любой неизвестный путь обслуживается клиентским роутером SPA.
    return send_from_directory(STATIC_DIR, "index.html")


# ======================================================================
#  Авторизация
# ======================================================================
@app.post("/api/auth/login")
def login():
    data = request.get_json(force=True, silent=True) or {}
    user = auth.authenticate(data.get("email", ""), data.get("password", ""))
    if not user:
        return jsonify({"detail": "Неверный email или пароль"}), 401
    token = auth.create_token(user["id"])
    return jsonify({"access_token": token, "token_type": "bearer",
                    "user": auth.public_user(user)})


@app.get("/api/auth/me")
@auth.login_required
def me():
    return jsonify(auth.public_user(g.current_user))


# ======================================================================
#  Клиенты
# ======================================================================
@app.get("/api/clients")
@auth.login_required
def clients_list():
    conn = get_connection()
    rows = conn.execute("SELECT * FROM clients ORDER BY name").fetchall()
    conn.close()
    return jsonify(rows_to_list(rows))


@app.post("/api/clients")
@auth.login_required
def clients_create():
    d = request.get_json(force=True) or {}
    if not d.get("name"):
        return jsonify({"detail": "Не указано наименование клиента"}), 400
    conn = get_connection()
    cur = conn.execute(
        "INSERT INTO clients (name, inn, contact_person, phone, email, address) "
        "VALUES (?,?,?,?,?,?)",
        (d["name"], d.get("inn", ""), d.get("contact_person", ""),
         d.get("phone", ""), d.get("email", ""), d.get("address", "")))
    conn.commit()
    row = conn.execute("SELECT * FROM clients WHERE id = ?",
                       (cur.lastrowid,)).fetchone()
    conn.close()
    return jsonify(dict(row)), 201


@app.put("/api/clients/<int:cid>")
@auth.login_required
def clients_update(cid):
    d = request.get_json(force=True) or {}
    conn = get_connection()
    conn.execute(
        "UPDATE clients SET name=?, inn=?, contact_person=?, phone=?, email=?, "
        "address=? WHERE id=?",
        (d.get("name", ""), d.get("inn", ""), d.get("contact_person", ""),
         d.get("phone", ""), d.get("email", ""), d.get("address", ""), cid))
    conn.commit()
    row = conn.execute("SELECT * FROM clients WHERE id=?", (cid,)).fetchone()
    conn.close()
    if not row:
        return jsonify({"detail": "Клиент не найден"}), 404
    return jsonify(dict(row))


@app.delete("/api/clients/<int:cid>")
@auth.admin_required
def clients_delete(cid):
    conn = get_connection()
    conn.execute("DELETE FROM clients WHERE id=?", (cid,))
    conn.commit()
    conn.close()
    return jsonify({"ok": True})


# ======================================================================
#  Каталог услуг
# ======================================================================
@app.get("/api/services")
@auth.login_required
def services_list():
    conn = get_connection()
    rows = conn.execute("SELECT * FROM services ORDER BY name").fetchall()
    conn.close()
    return jsonify(rows_to_list(rows))


@app.post("/api/services")
@auth.login_required
def services_create():
    d = request.get_json(force=True) or {}
    if not d.get("name"):
        return jsonify({"detail": "Не указано наименование услуги"}), 400
    conn = get_connection()
    cur = conn.execute(
        "INSERT INTO services (name, category, unit, price, description, "
        "is_active) VALUES (?,?,?,?,?,?)",
        (d["name"], d.get("category", ""), d.get("unit", "час"),
         float(d.get("price", 0) or 0), d.get("description", ""),
         1 if d.get("is_active", True) else 0))
    conn.commit()
    row = conn.execute("SELECT * FROM services WHERE id=?",
                       (cur.lastrowid,)).fetchone()
    conn.close()
    return jsonify(dict(row)), 201


@app.put("/api/services/<int:sid>")
@auth.login_required
def services_update(sid):
    d = request.get_json(force=True) or {}
    conn = get_connection()
    conn.execute(
        "UPDATE services SET name=?, category=?, unit=?, price=?, description=?, "
        "is_active=? WHERE id=?",
        (d.get("name", ""), d.get("category", ""), d.get("unit", "час"),
         float(d.get("price", 0) or 0), d.get("description", ""),
         1 if d.get("is_active", True) else 0, sid))
    conn.commit()
    row = conn.execute("SELECT * FROM services WHERE id=?", (sid,)).fetchone()
    conn.close()
    if not row:
        return jsonify({"detail": "Услуга не найдена"}), 404
    return jsonify(dict(row))


@app.delete("/api/services/<int:sid>")
@auth.admin_required
def services_delete(sid):
    conn = get_connection()
    conn.execute("DELETE FROM services WHERE id=?", (sid,))
    conn.commit()
    conn.close()
    return jsonify({"ok": True})


# ======================================================================
#  Учёт оказанных услуг
# ======================================================================
def _record_with_relations(conn, rid):
    r = conn.execute("SELECT * FROM service_records WHERE id=?", (rid,)).fetchone()
    if not r:
        return None
    d = dict(r)
    d["amount"] = round((d["quantity"] or 0) * (d["price"] or 0), 2)
    c = conn.execute("SELECT name FROM clients WHERE id=?",
                     (d["client_id"],)).fetchone()
    s = conn.execute("SELECT name, unit FROM services WHERE id=?",
                     (d["service_id"],)).fetchone()
    u = conn.execute("SELECT full_name FROM users WHERE id=?",
                     (d["executor_id"],)).fetchone()
    d["client_name"] = c["name"] if c else "—"
    d["service_name"] = s["name"] if s else "—"
    d["unit"] = s["unit"] if s else ""
    d["executor_name"] = u["full_name"] if u else "—"
    return d


@app.get("/api/records")
@auth.login_required
def records_list():
    client_id = request.args.get("client_id", type=int)
    conn = get_connection()
    sql = ("SELECT r.*, c.name AS client_name, s.name AS service_name, "
           "s.unit AS unit, u.full_name AS executor_name "
           "FROM service_records r "
           "LEFT JOIN clients c ON c.id=r.client_id "
           "LEFT JOIN services s ON s.id=r.service_id "
           "LEFT JOIN users u ON u.id=r.executor_id")
    params = []
    if client_id:
        sql += " WHERE r.client_id=?"
        params.append(client_id)
    sql += " ORDER BY r.date DESC, r.id DESC"
    rows = conn.execute(sql, params).fetchall()
    conn.close()
    result = []
    for row in rows:
        d = dict(row)
        d["amount"] = round((d["quantity"] or 0) * (d["price"] or 0), 2)
        result.append(d)
    return jsonify(result)


@app.post("/api/records")
@auth.login_required
def records_create():
    d = request.get_json(force=True) or {}
    conn = get_connection()
    price = d.get("price")
    if not price:
        s = conn.execute("SELECT price FROM services WHERE id=?",
                         (d.get("service_id"),)).fetchone()
        price = s["price"] if s else 0
    executor_id = d.get("executor_id") or g.current_user["id"]
    cur = conn.execute(
        "INSERT INTO service_records (date, client_id, service_id, executor_id, "
        "quantity, price, comment, status) VALUES (?,?,?,?,?,?,?,?)",
        (d.get("date", datetime.now().date().isoformat()), d["client_id"],
         d["service_id"], executor_id, float(d.get("quantity", 1) or 1),
         float(price or 0), d.get("comment", ""), d.get("status", "completed")))
    conn.commit()
    result = _record_with_relations(conn, cur.lastrowid)
    conn.close()
    return jsonify(result), 201


@app.put("/api/records/<int:rid>")
@auth.login_required
def records_update(rid):
    d = request.get_json(force=True) or {}
    conn = get_connection()
    conn.execute(
        "UPDATE service_records SET date=?, client_id=?, service_id=?, "
        "executor_id=?, quantity=?, price=?, comment=?, status=? WHERE id=?",
        (d.get("date"), d["client_id"], d["service_id"],
         d.get("executor_id") or g.current_user["id"],
         float(d.get("quantity", 1) or 1), float(d.get("price", 0) or 0),
         d.get("comment", ""), d.get("status", "completed"), rid))
    conn.commit()
    result = _record_with_relations(conn, rid)
    conn.close()
    if not result:
        return jsonify({"detail": "Запись не найдена"}), 404
    return jsonify(result)


@app.delete("/api/records/<int:rid>")
@auth.login_required
def records_delete(rid):
    conn = get_connection()
    conn.execute("DELETE FROM service_records WHERE id=?", (rid,))
    conn.commit()
    conn.close()
    return jsonify({"ok": True})


# ======================================================================
#  Отчётные формы
# ======================================================================
@app.get("/api/reports")
@auth.login_required
def reports_list():
    return jsonify(reports_logic.list_reports())


@app.post("/api/reports/preview")
@auth.login_required
def reports_preview():
    """Подбор записей об услугах для ручного выбора позиций отчёта."""
    d = request.get_json(force=True) or {}
    records = reports_logic.preview_records(
        d.get("client_id") or None, d.get("period_start"), d.get("period_end"))
    return jsonify(records)


@app.post("/api/reports")
@auth.login_required
def reports_create():
    d = request.get_json(force=True) or {}
    try:
        report_id = reports_logic.generate_report(
            kind=d.get("kind"), client_id=d.get("client_id") or None,
            period_start=d.get("period_start"), period_end=d.get("period_end"),
            author_id=g.current_user["id"],
            record_ids=d.get("record_ids") or None)
    except ValueError as ex:
        return jsonify({"detail": str(ex)}), 400
    return jsonify(reports_logic.get_report_full(report_id)), 201


@app.get("/api/reports/<int:rid>")
@auth.login_required
def reports_get(rid):
    report = reports_logic.get_report_full(rid)
    if not report:
        return jsonify({"detail": "Отчёт не найден"}), 404
    return jsonify(report)


@app.post("/api/reports/<int:rid>/payments")
@auth.login_required
def reports_add_payment(rid):
    """Регистрация оплаты по счёту."""
    d = request.get_json(force=True) or {}
    try:
        report = reports_logic.add_payment(
            rid, d.get("date", datetime.now().date().isoformat()),
            float(d.get("amount", 0) or 0), d.get("comment", ""))
    except ValueError as ex:
        return jsonify({"detail": str(ex)}), 400
    return jsonify(report), 201


@app.get("/api/debts")
@auth.login_required
def debts():
    """Сводка по дебиторской задолженности."""
    return jsonify(reports_logic.list_debts())


def _attachment(data: bytes, filename: str, mimetype: str):
    fn = urllib.parse.quote(filename)
    return send_file(io.BytesIO(data), mimetype=mimetype, as_attachment=True,
                     download_name=filename), 200, {
        "Content-Disposition": f"attachment; filename*=UTF-8''{fn}"}


@app.get("/api/reports/<int:rid>/pdf")
@auth.login_required
def reports_pdf(rid):
    report = reports_logic.get_report_full(rid)
    if not report:
        return jsonify({"detail": "Отчёт не найден"}), 404
    try:
        # Основной способ: рендеринг HTML системным браузером (надёжное
        # встраивание шрифтов, корректная кириллица во всех просмотрщиках).
        data = pdf_html.report_to_pdf(report)
    except Exception:
        # Резервный способ: генерация средствами reportlab.
        data = exporters.report_to_pdf(report)
    name = f"{report['title']}_{report['number']}.pdf".replace("/", "-")
    return send_file(io.BytesIO(data), mimetype="application/pdf",
                     as_attachment=True, download_name=name)


@app.get("/api/reports/<int:rid>/excel")
@auth.login_required
def reports_excel(rid):
    report = reports_logic.get_report_full(rid)
    if not report:
        return jsonify({"detail": "Отчёт не найден"}), 404
    data = exporters.report_to_excel(report)
    name = f"{report['title']}_{report['number']}.xlsx".replace("/", "-")
    return send_file(
        io.BytesIO(data),
        mimetype="application/vnd.openxmlformats-officedocument."
                 "spreadsheetml.sheet",
        as_attachment=True, download_name=name)


@app.delete("/api/reports/<int:rid>")
@auth.admin_required
def reports_delete(rid):
    conn = get_connection()
    conn.execute("DELETE FROM reports WHERE id=?", (rid,))
    conn.commit()
    conn.close()
    return jsonify({"ok": True})


# ======================================================================
#  Дашборд и пользователи
# ======================================================================
@app.get("/api/dashboard")
@auth.login_required
def dashboard():
    # Фильтры: период (period_start, period_end) и клиент (client_id).
    client_id = request.args.get("client_id", type=int)
    p_from = request.args.get("period_start") or None
    p_to = request.args.get("period_end") or None
    conn = get_connection()

    where, params = ["1=1"], []
    if client_id:
        where.append("r.client_id = ?"); params.append(client_id)
    if p_from:
        where.append("r.date >= ?"); params.append(p_from)
    if p_to:
        where.append("r.date <= ?"); params.append(p_to)
    wsql = " AND ".join(where)

    records = conn.execute(
        f"SELECT r.*, s.name AS service_name, c.name AS client_name "
        f"FROM service_records r "
        f"LEFT JOIN services s ON s.id=r.service_id "
        f"LEFT JOIN clients c ON c.id=r.client_id WHERE {wsql}", params).fetchall()

    total = sum((x["quantity"] or 0) * (x["price"] or 0) for x in records)
    now = datetime.utcnow()
    month = sum((x["quantity"] or 0) * (x["price"] or 0) for x in records
                if x["date"] and x["date"][:7] == f"{now.year}-{now.month:02d}")

    by_month, by_service, by_client = {}, {}, {}
    for x in records:
        amount = (x["quantity"] or 0) * (x["price"] or 0)
        if x["date"]:
            by_month[x["date"][:7]] = by_month.get(x["date"][:7], 0) + amount
        by_service[x["service_name"] or "—"] = \
            by_service.get(x["service_name"] or "—", 0) + amount
        by_client[x["client_name"] or "—"] = \
            by_client.get(x["client_name"] or "—", 0) + amount

    revenue_by_month = [{"month": k, "amount": round(v, 2)}
                        for k, v in sorted(by_month.items())][-6:]
    top_services = sorted(
        [{"name": k, "amount": round(v, 2)} for k, v in by_service.items()],
        key=lambda i: i["amount"], reverse=True)[:5]
    top_clients = sorted(
        [{"name": k, "amount": round(v, 2)} for k, v in by_client.items()],
        key=lambda i: i["amount"], reverse=True)[:5]

    recent = []
    for x in sorted(records, key=lambda r: r["id"], reverse=True)[:6]:
        d = dict(x)
        d["amount"] = round((d["quantity"] or 0) * (d["price"] or 0), 2)
        recent.append(d)

    debt = reports_logic.list_debts()
    conn.close()

    return jsonify({
        "clients_count": conn_count("clients"),
        "services_count": conn_count("services"),
        "records_count": len(records),
        "reports_count": conn_count("reports"),
        "total_amount": round(total, 2),
        "month_amount": round(month, 2),
        "total_debt": debt["total_debt"],
        "revenue_by_month": revenue_by_month,
        "top_services": top_services,
        "top_clients": top_clients,
        "recent_records": recent,
        "filtered": bool(client_id or p_from or p_to),
    })


def conn_count(table: str) -> int:
    c = get_connection()
    n = c.execute(f"SELECT COUNT(*) c FROM {table}").fetchone()["c"]
    c.close()
    return n


@app.get("/api/users")
@auth.admin_required
def users_list():
    conn = get_connection()
    rows = conn.execute(
        "SELECT id, full_name, email, role, position, is_active, created_at "
        "FROM users ORDER BY id").fetchall()
    conn.close()
    return jsonify(rows_to_list(rows))


# ======================================================================
#  Импорт справочников из CSV / Excel
# ======================================================================
@app.post("/api/import/<kind>")
@auth.login_required
def import_data(kind):
    if kind not in ("clients", "services"):
        return jsonify({"detail": "Неизвестный тип импорта"}), 400
    f = request.files.get("file")
    if not f:
        return jsonify({"detail": "Файл не передан"}), 400
    data = f.read()
    try:
        if kind == "clients":
            result = imports.import_clients(f.filename, data)
        else:
            result = imports.import_services(f.filename, data)
    except Exception as ex:
        return jsonify({"detail": f"Ошибка разбора файла: {ex}"}), 400
    return jsonify(result)


@app.get("/api/import/<kind>/template")
@auth.login_required
def import_template(kind):
    tpl = (imports.CLIENT_TEMPLATE if kind == "clients"
           else imports.SERVICE_TEMPLATE)
    name = f"Шаблон_импорта_{'клиентов' if kind == 'clients' else 'услуг'}.csv"
    # BOM для корректного открытия кириллицы в Excel.
    data = ("﻿" + tpl).encode("utf-8")
    return send_file(io.BytesIO(data), mimetype="text/csv",
                     as_attachment=True, download_name=name)


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "service": "ITReport API"})


if __name__ == "__main__":
    init_db()
    seed()
    app.run(host="127.0.0.1", port=8000, debug=False)
