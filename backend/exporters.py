"""Формирование печатных форм отчётов в форматах PDF и Excel."""
import io

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer)
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.enums import TA_CENTER, TA_RIGHT

from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, Border, Side, PatternFill

# Регистрация шрифта с поддержкой кириллицы. Обязательно регистрируется
# семейство шрифтов (registerFontFamily), чтобы выделение <b> использовало
# полужирное начертание DejaVu, а не стандартный Helvetica без кириллицы.
_FONT, _FONT_BOLD = "Helvetica", "Helvetica-Bold"
_FONT_DIRS = (
    "/usr/share/fonts/truetype/dejavu/",
    "/usr/share/fonts/dejavu/",
)
for _dir in _FONT_DIRS:
    try:
        pdfmetrics.registerFont(TTFont("DejaVu", _dir + "DejaVuSans.ttf"))
        pdfmetrics.registerFont(TTFont("DejaVu-Bold", _dir + "DejaVuSans-Bold.ttf"))
        pdfmetrics.registerFont(TTFont("DejaVu-Italic", _dir + "DejaVuSans-Oblique.ttf"))
        pdfmetrics.registerFont(
            TTFont("DejaVu-BoldItalic", _dir + "DejaVuSans-BoldOblique.ttf"))
        pdfmetrics.registerFontFamily(
            "DejaVu", normal="DejaVu", bold="DejaVu-Bold",
            italic="DejaVu-Italic", boldItalic="DejaVu-BoldItalic")
        _FONT, _FONT_BOLD = "DejaVu", "DejaVu-Bold"
        break
    except Exception:
        continue


def _money(v) -> str:
    return f"{(v or 0):,.2f}".replace(",", " ").replace(".", ",")


def _d(s) -> str:
    """Дата ISO (YYYY-MM-DD) → формат ДД.ММ.ГГГГ."""
    try:
        y, m, d = str(s)[:10].split("-")
        return f"{d}.{m}.{y}"
    except Exception:
        return str(s or "")


def _b(text) -> str:
    """Полужирный фрагмент явно встроенным шрифтом (без отката на Helvetica)."""
    return f'<font name="{_FONT_BOLD}">{text}</font>'


def report_to_pdf(report: dict) -> bytes:
    # Стили строятся без getSampleStyleSheet, чтобы исключить любые ссылки на
    # шрифт Helvetica, не содержащий кириллицы.
    base = ParagraphStyle("base", fontName=_FONT, fontSize=9, leading=12)
    title = ParagraphStyle("title", fontName=_FONT_BOLD, fontSize=14,
                           alignment=TA_CENTER, spaceAfter=6, leading=17)
    sub = ParagraphStyle("sub", fontName=_FONT, alignment=TA_CENTER,
                         fontSize=10, leading=13)
    cell = ParagraphStyle("cell", fontName=_FONT, fontSize=8, leading=10)

    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, topMargin=18 * mm,
                            bottomMargin=18 * mm, leftMargin=18 * mm,
                            rightMargin=14 * mm)
    e = []
    e.append(Paragraph("ООО «АйТи Сервис»", sub))
    e.append(Paragraph("Автоматизированная система отчётных форм ИТ-услуг", sub))
    e.append(Spacer(1, 8 * mm))
    e.append(Paragraph(f"{report['title']} № {report['number']}", title))
    e.append(Paragraph(
        f"за период с {_d(report['period_start'])} по {_d(report['period_end'])}", sub))
    e.append(Spacer(1, 4 * mm))

    client = report.get("client")
    if client:
        line = f"{_b('Заказчик:')} {client['name']}"
        if client.get("inn"):
            line += f", ИНН {client['inn']}"
        e.append(Paragraph(line, base))
        if client.get("address"):
            e.append(Paragraph(f"{_b('Адрес:')} {client['address']}", base))
    e.append(Paragraph(
        f"{_b('Исполнитель:')} ООО «АйТи Сервис», ИНН 7700000000", base))
    e.append(Spacer(1, 5 * mm))

    head = ["№", "Наименование услуги", "Ед.", "Кол-во", "Цена, ₽", "Сумма, ₽"]
    data = [head]
    for i, it in enumerate(report["items"], 1):
        data.append([str(i), Paragraph(it["service_name"], cell), it["unit"],
                     _money(it["quantity"]), _money(it["price"]),
                     _money(it["amount"])])
    data.append(["", Paragraph(_b("ИТОГО:"), cell), "", "", "",
                 _money(report["total"])])

    table = Table(data, colWidths=[10 * mm, 78 * mm, 14 * mm, 18 * mm,
                                   25 * mm, 28 * mm], repeatRows=1)
    table.setStyle(TableStyle([
        ("FONTNAME", (0, 0), (-1, -1), _FONT),
        ("FONTNAME", (0, 0), (-1, 0), _FONT_BOLD),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#3F6A57")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("ALIGN", (0, 0), (0, -1), "CENTER"),
        ("ALIGN", (2, 0), (-1, -1), "CENTER"),
        ("ALIGN", (4, 1), (5, -1), "RIGHT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#94A3B8")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -2),
         [colors.white, colors.HexColor("#F1F5F9")]),
        ("BACKGROUND", (0, -1), (-1, -1), colors.HexColor("#E3ECE6")),
        ("FONTNAME", (0, -1), (-1, -1), _FONT_BOLD),
        ("SPAN", (1, -1), (4, -1)),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    e.append(table)
    e.append(Spacer(1, 6 * mm))
    e.append(Paragraph(
        f"Всего оказано услуг на сумму {_b(_money(report['total']) + ' ₽')}", base))
    if report["kind"] == "invoice":
        e.append(Paragraph(
            "Счёт действителен к оплате в течение 5 банковских дней.", base))
    e.append(Spacer(1, 12 * mm))

    sign = Table([
        ["Исполнитель ______________ / ____________",
         "Заказчик ______________ / ____________"],
        ["(подпись)            (Ф.И.О.)", "(подпись)            (Ф.И.О.)"],
    ], colWidths=[90 * mm, 90 * mm])
    sign.setStyle(TableStyle([
        ("FONTNAME", (0, 0), (-1, -1), _FONT),
        ("FONTSIZE", (0, 0), (-1, 0), 9),
        ("FONTSIZE", (0, 1), (-1, 1), 7),
        ("TEXTCOLOR", (0, 1), (-1, 1), colors.HexColor("#64748B")),
        ("TOPPADDING", (0, 0), (-1, -1), 2),
    ]))
    e.append(sign)

    doc.build(e)
    return buf.getvalue()


def report_to_excel(report: dict) -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.title = "Отчёт"

    thin = Side(style="thin", color="94A3B8")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)
    header_fill = PatternFill("solid", fgColor="3F6A57")
    total_fill = PatternFill("solid", fgColor="E3ECE6")
    center = Alignment(horizontal="center", vertical="center", wrap_text=True)
    right = Alignment(horizontal="right", vertical="center")

    ws.merge_cells("A1:F1")
    ws["A1"] = f"{report['title']} № {report['number']}"
    ws["A1"].font = Font(bold=True, size=14)
    ws["A1"].alignment = center
    ws.merge_cells("A2:F2")
    ws["A2"] = f"за период с {_d(report['period_start'])} по {_d(report['period_end'])}"
    ws["A2"].alignment = center

    if report.get("client"):
        ws["A4"] = "Заказчик:"
        ws["A4"].font = Font(bold=True)
        ws["B4"] = report["client"]["name"]
    ws["A5"] = "Исполнитель:"
    ws["A5"].font = Font(bold=True)
    ws["B5"] = "ООО «АйТи Сервис»"

    head = ["№", "Наименование услуги", "Ед.", "Кол-во", "Цена, ₽", "Сумма, ₽"]
    row0 = 7
    for c, h in enumerate(head, 1):
        cl = ws.cell(row=row0, column=c, value=h)
        cl.font = Font(bold=True, color="FFFFFF")
        cl.fill = header_fill
        cl.alignment = center
        cl.border = border

    r = row0 + 1
    for i, it in enumerate(report["items"], 1):
        for c, v in enumerate(
                [i, it["service_name"], it["unit"], it["quantity"],
                 it["price"], it["amount"]], 1):
            cl = ws.cell(row=r, column=c, value=v)
            cl.border = border
            if c in (1, 3):
                cl.alignment = center
            if c in (5, 6):
                cl.number_format = "#,##0.00"
                cl.alignment = right
        r += 1

    ws.cell(row=r, column=1, value="ИТОГО:").font = Font(bold=True)
    ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=5)
    ws.cell(row=r, column=1).alignment = right
    tc = ws.cell(row=r, column=6, value=report["total"])
    tc.font = Font(bold=True)
    tc.number_format = "#,##0.00"
    tc.alignment = right
    for c in range(1, 7):
        ws.cell(row=r, column=c).fill = total_fill
        ws.cell(row=r, column=c).border = border

    for c, w in zip("ABCDEF", [5, 48, 8, 10, 14, 16]):
        ws.column_dimensions[c].width = w

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()
