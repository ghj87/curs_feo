"""Бизнес-логика формирования отчётных форм.

Поддерживаются четыре типа отчётных форм:
    act      — акт выполненных работ;
    invoice  — счёт на оплату;
    summary  — сводный отчёт по услугам за период;
    registry — реестр оказанных услуг.
"""
from datetime import date

from db import get_connection

REPORT_TITLES = {
    "act": "Акт выполненных работ",
    "invoice": "Счёт на оплату",
    "summary": "Сводный отчёт по услугам",
    "registry": "Реестр оказанных услуг",
}
NUMBER_PREFIX = {"act": "А", "invoice": "С", "summary": "СВ", "registry": "Р"}


def preview_records(client_id, period_start: str, period_end: str) -> list:
    """Возвращает список завершённых записей об услугах, подходящих под
    клиента и период, — для ручного выбора позиций менеджером перед
    формированием отчёта."""
    conn = get_connection()
    try:
        sql = ("SELECT r.id, r.date, r.quantity, r.price, "
               "s.name AS service_name, s.unit AS unit, c.name AS client_name "
               "FROM service_records r "
               "JOIN services s ON s.id = r.service_id "
               "JOIN clients c ON c.id = r.client_id "
               "WHERE r.status = 'completed' AND r.date >= ? AND r.date <= ?")
        params = [period_start, period_end]
        if client_id:
            sql += " AND r.client_id = ?"
            params.append(client_id)
        sql += " ORDER BY r.date"
        rows = conn.execute(sql, params).fetchall()
        out = []
        for r in rows:
            d = dict(r)
            d["amount"] = round((d["quantity"] or 0) * (d["price"] or 0), 2)
            out.append(d)
        return out
    finally:
        conn.close()


def generate_report(kind: str, client_id, period_start: str,
                    period_end: str, author_id: int, record_ids=None) -> int:
    """Формирует отчётную форму по записям об оказанных услугах за период.

    Если передан список record_ids — в документ включаются только выбранные
    менеджером записи (ручной отбор). Иначе берутся все завершённые записи
    клиента за период. Возвращает id созданного отчёта; при отсутствии
    данных возбуждает ValueError.
    """
    if kind not in REPORT_TITLES:
        raise ValueError("Неизвестный тип отчётной формы")

    conn = get_connection()
    try:
        # Выборка завершённых записей за период (опционально по клиенту).
        sql = ("SELECT r.*, s.name AS service_name, s.unit AS unit "
               "FROM service_records r "
               "JOIN services s ON s.id = r.service_id "
               "WHERE r.status = 'completed' AND r.date >= ? AND r.date <= ?")
        params = [period_start, period_end]
        if client_id:
            sql += " AND r.client_id = ?"
            params.append(client_id)
        if record_ids:
            placeholders = ",".join("?" * len(record_ids))
            sql += f" AND r.id IN ({placeholders})"
            params.extend(record_ids)
        sql += " ORDER BY r.date"
        records = conn.execute(sql, params).fetchall()

        if not records:
            raise ValueError(
                "За выбранный период нет завершённых записей об услугах")

        # Формирование номера документа.
        prefix = NUMBER_PREFIX.get(kind, "Д")
        seq = conn.execute(
            "SELECT COUNT(*) AS c FROM reports WHERE kind = ?", (kind,)
        ).fetchone()["c"] + 1
        number = f"{prefix}-{seq:04d}/{date.today():%Y}"

        cur = conn.execute(
            "INSERT INTO reports (number, kind, client_id, author_id, "
            "period_start, period_end, total) VALUES (?,?,?,?,?,?,0)",
            (number, kind, client_id, author_id, period_start, period_end))
        report_id = cur.lastrowid

        total = 0.0
        if kind == "summary":
            # Сводный отчёт: агрегирование по наименованию услуги.
            agg = {}
            for r in records:
                amount = (r["quantity"] or 0) * (r["price"] or 0)
                e = agg.setdefault(r["service_name"],
                                   {"unit": r["unit"], "qty": 0.0,
                                    "amount": 0.0, "price": r["price"]})
                e["qty"] += r["quantity"] or 0
                e["amount"] += amount
            for name, e in agg.items():
                amount = round(e["amount"], 2)
                total += amount
                conn.execute(
                    "INSERT INTO report_items (report_id, service_name, unit, "
                    "quantity, price, amount) VALUES (?,?,?,?,?,?)",
                    (report_id, name, e["unit"], round(e["qty"], 2),
                     e["price"], amount))
        else:
            # Акт / счёт / реестр: построчно по каждой записи.
            for r in records:
                amount = round((r["quantity"] or 0) * (r["price"] or 0), 2)
                total += amount
                conn.execute(
                    "INSERT INTO report_items (report_id, record_id, "
                    "service_name, unit, quantity, price, amount) "
                    "VALUES (?,?,?,?,?,?,?)",
                    (report_id, r["id"], r["service_name"], r["unit"],
                     r["quantity"], r["price"], amount))

        conn.execute("UPDATE reports SET total = ? WHERE id = ?",
                     (round(total, 2), report_id))
        conn.commit()
        return report_id
    finally:
        conn.close()


# Человекочитаемые статусы оплаты счёта.
PAYMENT_STATUS = {
    "paid": "Оплачен",
    "partial": "Частично оплачен",
    "issued": "Выставлен",
}


def payment_summary(conn, report_id: int, total: float, kind: str) -> dict:
    """Считает оплаченную сумму, остаток и статус оплаты счёта.

    Учёт оплаты ведётся только для счетов на оплату (kind == 'invoice')."""
    paid = conn.execute(
        "SELECT COALESCE(SUM(amount), 0) AS s FROM payments WHERE report_id = ?",
        (report_id,)).fetchone()["s"] or 0
    paid = round(paid, 2)
    balance = round((total or 0) - paid, 2)
    if kind != "invoice":
        status = None
    elif balance <= 0.005:
        status = "paid"
    elif paid > 0:
        status = "partial"
    else:
        status = "issued"
    return {"paid": paid, "balance": max(balance, 0), "payment_status": status,
            "payable": kind == "invoice"}


def add_payment(report_id: int, date: str, amount: float, comment: str = ""):
    """Регистрирует оплату по счёту. Возвращает обновлённый отчёт."""
    conn = get_connection()
    try:
        rep = conn.execute("SELECT kind, total FROM reports WHERE id = ?",
                           (report_id,)).fetchone()
        if not rep:
            raise ValueError("Отчёт не найден")
        if rep["kind"] != "invoice":
            raise ValueError("Оплата возможна только по счёту на оплату")
        if not amount or amount <= 0:
            raise ValueError("Сумма оплаты должна быть положительной")
        conn.execute(
            "INSERT INTO payments (report_id, date, amount, comment) "
            "VALUES (?,?,?,?)", (report_id, date, round(float(amount), 2), comment))
        conn.commit()
    finally:
        conn.close()
    return get_report_full(report_id)


def list_debts():
    """Возвращает сводку по дебиторской задолженности: счета с остатком > 0,
    итоговую сумму долга и разбивку по клиентам."""
    conn = get_connection()
    try:
        invoices = conn.execute(
            "SELECT rep.*, c.name AS client_name FROM reports rep "
            "LEFT JOIN clients c ON c.id = rep.client_id "
            "WHERE rep.kind = 'invoice' ORDER BY rep.created_at DESC").fetchall()
        items, total_debt, total_paid, total_billed = [], 0.0, 0.0, 0.0
        by_client = {}
        for inv in invoices:
            d = dict(inv)
            ps = payment_summary(conn, d["id"], d["total"], "invoice")
            d.update(ps)
            d["title"] = REPORT_TITLES["invoice"]
            total_billed += d["total"] or 0
            total_paid += ps["paid"]
            if ps["balance"] > 0.005:
                total_debt += ps["balance"]
                cname = d["client_name"] or "Без клиента"
                by_client[cname] = by_client.get(cname, 0) + ps["balance"]
                items.append(d)
        debtors = sorted(
            [{"name": k, "amount": round(v, 2)} for k, v in by_client.items()],
            key=lambda x: x["amount"], reverse=True)
        return {
            "invoices": items,
            "total_debt": round(total_debt, 2),
            "total_paid": round(total_paid, 2),
            "total_billed": round(total_billed, 2),
            "debtors": debtors,
            "debtors_count": len(by_client),
        }
    finally:
        conn.close()


def get_report_full(report_id: int):
    """Возвращает отчёт вместе с позициями, клиентом, автором и оплатой."""
    conn = get_connection()
    try:
        report = conn.execute(
            "SELECT * FROM reports WHERE id = ?", (report_id,)).fetchone()
        if not report:
            return None
        report = dict(report)
        report["title"] = REPORT_TITLES.get(report["kind"], "Отчёт")
        report["items"] = [dict(x) for x in conn.execute(
            "SELECT * FROM report_items WHERE report_id = ? ORDER BY id",
            (report_id,)).fetchall()]
        report.update(payment_summary(conn, report_id, report["total"],
                                      report["kind"]))
        report["payments"] = [dict(x) for x in conn.execute(
            "SELECT * FROM payments WHERE report_id = ? ORDER BY date, id",
            (report_id,)).fetchall()]
        if report["client_id"]:
            c = conn.execute("SELECT * FROM clients WHERE id = ?",
                             (report["client_id"],)).fetchone()
            report["client"] = dict(c) if c else None
        else:
            report["client"] = None
        if report["author_id"]:
            a = conn.execute("SELECT * FROM users WHERE id = ?",
                             (report["author_id"],)).fetchone()
            report["author"] = (
                {"full_name": a["full_name"], "position": a["position"]}
                if a else None)
        else:
            report["author"] = None
        return report
    finally:
        conn.close()


def list_reports():
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT rep.*, c.name AS client_name, u.full_name AS author_name "
            "FROM reports rep "
            "LEFT JOIN clients c ON c.id = rep.client_id "
            "LEFT JOIN users u ON u.id = rep.author_id "
            "ORDER BY rep.created_at DESC, rep.id DESC").fetchall()
        result = []
        for r in rows:
            d = dict(r)
            d["title"] = REPORT_TITLES.get(d["kind"], "Отчёт")
            d.update(payment_summary(conn, d["id"], d["total"], d["kind"]))
            result.append(d)
        return result
    finally:
        conn.close()
