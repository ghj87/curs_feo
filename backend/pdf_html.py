"""Формирование PDF-форм отчётов через рендеринг HTML системным браузером
(Google Chrome / Chromium / Microsoft Edge) в режиме --headless --print-to-pdf.

Такой способ обеспечивает корректное встраивание шрифтов (CID TrueType,
Identity-H) и гарантированно правильное отображение кириллицы во всех
программах просмотра PDF, включая Google Chrome, Adobe Acrobat и встроенные
просмотрщики операционных систем.
"""
import os
import shutil
import subprocess
import tempfile

from reports import REPORT_TITLES


def _money(v) -> str:
    return f"{(v or 0):,.2f}".replace(",", " ").replace(".", ",")


def _d(s) -> str:
    try:
        y, m, d = str(s)[:10].split("-")
        return f"{d}.{m}.{y}"
    except Exception:
        return str(s or "")


def _esc(s) -> str:
    return (str(s or "").replace("&", "&amp;").replace("<", "&lt;")
            .replace(">", "&gt;"))


# Список возможных путей к браузеру для разных операционных систем.
_BROWSER_CANDIDATES = [
    os.environ.get("ITREPORT_BROWSER"),
    "google-chrome", "google-chrome-stable", "chromium", "chromium-browser",
    "chrome", "microsoft-edge", "msedge",
    "/opt/pw-browsers/chromium-1194/chrome-linux/chrome",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
]


def find_browser():
    """Находит исполняемый файл браузера в системе или возвращает None."""
    for cand in _BROWSER_CANDIDATES:
        if not cand:
            continue
        if os.path.isfile(cand):
            return cand
        found = shutil.which(cand)
        if found:
            return found
    return None


def build_html(report: dict) -> str:
    """Формирует HTML-представление отчётной формы."""
    title = report.get("title") or REPORT_TITLES.get(report["kind"], "Отчёт")
    client = report.get("client")

    rows = ""
    for i, it in enumerate(report["items"], 1):
        rows += (
            f"<tr><td class='c'>{i}</td><td>{_esc(it['service_name'])}</td>"
            f"<td class='c'>{_esc(it['unit'])}</td>"
            f"<td class='c'>{_money(it['quantity'])}</td>"
            f"<td class='r'>{_money(it['price'])}</td>"
            f"<td class='r'>{_money(it['amount'])}</td></tr>")

    client_block = ""
    if client:
        inn = f", ИНН {_esc(client.get('inn'))}" if client.get("inn") else ""
        client_block = f"<p><b>Заказчик:</b> {_esc(client['name'])}{inn}</p>"
        if client.get("address"):
            client_block += f"<p><b>Адрес:</b> {_esc(client['address'])}</p>"

    note = ""
    if report["kind"] == "invoice":
        note = ("<p class='note'>Счёт действителен к оплате в течение "
                "5 банковских дней.</p>")

    return f"""<!DOCTYPE html>
<html lang="ru"><head><meta charset="utf-8">
<style>
  @page {{ size: A4; margin: 18mm 14mm; }}
  * {{ box-sizing: border-box; }}
  body {{ font-family: 'DejaVu Sans', 'Liberation Sans', Arial, sans-serif;
         color: #111; font-size: 11pt; margin: 0; }}
  .org {{ text-align: center; color: #444; font-size: 10pt; line-height: 1.4; }}
  h1 {{ text-align: center; font-size: 16pt; margin: 16px 0 2px; }}
  .period {{ text-align: center; color: #555; margin-bottom: 14px; }}
  p {{ margin: 3px 0; }}
  table {{ width: 100%; border-collapse: collapse; margin: 14px 0; }}
  th {{ background: #3f6a57; color: #fff; padding: 7px 8px; font-size: 10pt;
       border: 1px solid #3f6a57; }}
  td {{ padding: 6px 8px; border: 1px solid #94a3b8; font-size: 10pt; }}
  tbody tr:nth-child(even) td {{ background: #f1f5f9; }}
  .c {{ text-align: center; }}
  .r {{ text-align: right; }}
  .total td {{ background: #e3ece6 !important; font-weight: bold; }}
  .sum {{ margin-top: 10px; }}
  .note {{ color: #555; }}
  .sign {{ display: flex; justify-content: space-between; margin-top: 36px;
          font-size: 10pt; color: #333; }}
  .sign small {{ color: #777; font-size: 8pt; }}
</style></head><body>
  <div class="org">ООО «АйТи Сервис»<br>
    Автоматизированная система отчётных форм ИТ-услуг</div>
  <h1>{_esc(title)} № {_esc(report['number'])}</h1>
  <div class="period">за период с {_d(report['period_start'])}
    по {_d(report['period_end'])}</div>
  {client_block}
  <p><b>Исполнитель:</b> ООО «АйТи Сервис», ИНН 7700000000</p>
  <table>
    <thead><tr><th>№</th><th>Наименование услуги</th><th>Ед.</th>
      <th>Кол-во</th><th>Цена, ₽</th><th>Сумма, ₽</th></tr></thead>
    <tbody>{rows}
      <tr class="total"><td colspan="5" class="r">ИТОГО:</td>
        <td class="r">{_money(report['total'])}</td></tr>
    </tbody>
  </table>
  <p class="sum">Всего оказано услуг на сумму <b>{_money(report['total'])} ₽</b></p>
  {note}
  <div class="sign">
    <div>Исполнитель ______________ / ____________<br>
      <small>(подпись)&nbsp;&nbsp;&nbsp;(Ф.И.О.)</small></div>
    <div>Заказчик ______________ / ____________<br>
      <small>(подпись)&nbsp;&nbsp;&nbsp;(Ф.И.О.)</small></div>
  </div>
</body></html>"""


def report_to_pdf(report: dict) -> bytes:
    """Рендерит отчёт в PDF через браузер. Возбуждает RuntimeError, если
    браузер в системе не найден (тогда вызывающий код использует резервный
    генератор на reportlab)."""
    browser = find_browser()
    if not browser:
        raise RuntimeError("Браузер для рендеринга PDF не найден")

    html = build_html(report)
    with tempfile.TemporaryDirectory() as tmp:
        html_path = os.path.join(tmp, "report.html")
        pdf_path = os.path.join(tmp, "report.pdf")
        with open(html_path, "w", encoding="utf-8") as f:
            f.write(html)
        subprocess.run(
            [browser, "--headless=new", "--no-sandbox", "--disable-gpu",
             "--no-pdf-header-footer", f"--print-to-pdf={pdf_path}",
             "file://" + html_path],
            check=True, capture_output=True, timeout=60)
        with open(pdf_path, "rb") as f:
            return f.read()
