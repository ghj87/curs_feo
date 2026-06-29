"""Наполнение базы данных демонстрационными данными при первом запуске."""
import random
from datetime import date, timedelta

from db import get_connection, init_db
from auth import hash_password


def seed():
    init_db()
    conn = get_connection()
    try:
        if conn.execute("SELECT COUNT(*) c FROM users").fetchone()["c"] > 0:
            return  # база уже наполнена

        # ---- Пользователи ----
        users = [
            ("Иванова Анна Сергеевна", "admin@itreport.ru", "admin123",
             "admin", "Руководитель отдела"),
            ("Петров Дмитрий Олегович", "manager@itreport.ru", "manager123",
             "manager", "Менеджер по сопровождению"),
            ("Соколов Игорь Васильевич", "engineer@itreport.ru", "engineer123",
             "manager", "Системный инженер"),
        ]
        user_ids = []
        for full_name, email, pwd, role, pos in users:
            cur = conn.execute(
                "INSERT INTO users (full_name, email, hashed_password, role, "
                "position) VALUES (?,?,?,?,?)",
                (full_name, email, hash_password(pwd), role, pos))
            user_ids.append(cur.lastrowid)

        # ---- Клиенты ----
        clients = [
            ("ООО «Альфа-Трейд»", "7701234567", "Кузнецов А.В.",
             "+7 (495) 110-22-33", "info@alfa-trade.ru",
             "г. Москва, ул. Тверская, 12"),
            ("АО «ТехноПром»", "7705556677", "Морозова Е.И.",
             "+7 (495) 220-33-44", "office@technoprom.ru",
             "г. Москва, пр. Мира, 45"),
            ("ООО «СтройГарант»", "7708889900", "Лебедев С.П.",
             "+7 (499) 330-44-55", "mail@stroygarant.ru",
             "г. Москва, ул. Ленина, 8"),
            ("ИП Фёдоров К.Н.", "770912345678", "Фёдоров К.Н.",
             "+7 (916) 440-55-66", "fedorov@mail.ru",
             "г. Химки, ул. Победы, 3"),
            ("ООО «МедиаЛайн»", "7710101010", "Громова О.А.",
             "+7 (495) 550-66-77", "hello@medialine.ru",
             "г. Москва, ул. Арбат, 21"),
        ]
        client_ids = []
        for name, inn, person, phone, email, addr in clients:
            cur = conn.execute(
                "INSERT INTO clients (name, inn, contact_person, phone, email, "
                "address) VALUES (?,?,?,?,?,?)",
                (name, inn, person, phone, email, addr))
            client_ids.append(cur.lastrowid)

        # ---- Каталог ИТ-услуг ----
        services = [
            ("Техническое обслуживание ПК и оргтехники", "Поддержка", "час", 1500),
            ("Настройка и администрирование сервера", "Поддержка", "час", 2500),
            ("Установка и настройка ПО", "Поддержка", "час", 1200),
            ("Разработка веб-сайта", "Разработка", "проект", 85000),
            ("Разработка мобильного приложения", "Разработка", "проект", 150000),
            ("Настройка локальной сети", "Инфраструктура", "час", 2000),
            ("Резервное копирование данных", "Инфраструктура", "месяц", 5000),
            ("Консультация по информационной безопасности", "Консалтинг", "час", 3000),
            ("Абонентское ИТ-сопровождение", "Поддержка", "месяц", 30000),
            ("Восстановление данных", "Поддержка", "час", 3500),
        ]
        service_rows = []
        for name, cat, unit, price in services:
            cur = conn.execute(
                "INSERT INTO services (name, category, unit, price, description) "
                "VALUES (?,?,?,?,?)",
                (name, cat, unit, price, f"Услуга «{name}»."))
            service_rows.append((cur.lastrowid, unit, price))

        # ---- Записи об оказанных услугах ----
        comments = ["Плановые работы", "По заявке заказчика",
                    "Внеплановое обращение", "Профилактика", "Аварийный выезд", ""]
        random.seed(42)
        today = date.today()
        for _ in range(60):
            rec_date = today - timedelta(days=random.randint(0, 150))
            sid, unit, price = random.choice(service_rows)
            qty = (random.randint(1, 8) if unit == "час"
                   else (1 if unit == "проект" else random.randint(1, 2)))
            conn.execute(
                "INSERT INTO service_records (date, client_id, service_id, "
                "executor_id, quantity, price, comment, status) "
                "VALUES (?,?,?,?,?,?,?, 'completed')",
                (rec_date.isoformat(), random.choice(client_ids),
                 sid, random.choice(user_ids), qty, price,
                 random.choice(comments)))

        conn.commit()

        # ---- Демонстрационные счета и оплаты (для дашборда долгов) ----
        import reports as reports_logic
        period_start = (today - timedelta(days=160)).isoformat()
        period_end = today.isoformat()
        admin_id = user_ids[0]
        # Счёт 1 — полностью оплачен; счёт 2 — частично; счёт 3 — не оплачен.
        plans = [(client_ids[0], "full"), (client_ids[1], "partial"),
                 (client_ids[2], "none")]
        for cid, mode in plans:
            try:
                rid = reports_logic.generate_report(
                    "invoice", cid, period_start, period_end, admin_id)
            except ValueError:
                continue
            rep = reports_logic.get_report_full(rid)
            total = rep["total"]
            pay_date = (today - timedelta(days=random.randint(1, 20))).isoformat()
            if mode == "full":
                reports_logic.add_payment(rid, pay_date, total, "Оплата по счёту")
            elif mode == "partial":
                reports_logic.add_payment(rid, pay_date, round(total * 0.4, 2),
                                          "Частичная оплата (аванс)")

        print("[seed] Демонстрационные данные успешно загружены.")
    finally:
        conn.close()


if __name__ == "__main__":
    seed()
