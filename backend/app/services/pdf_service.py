
from io import BytesIO
from decimal import Decimal

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_RIGHT, TA_CENTER
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

from fastapi import HTTPException

from app.models.sale import Sale, SaleItem
from app.models.customer import Customer
from app.models.product import Product


def format_money(value):
    return f"INR {Decimal(str(value or 0)):,.2f}"


def generate_sales_invoice_pdf(db, sale_id: int) -> BytesIO:
    sale = (
        db.query(Sale)
        .filter(Sale.id == sale_id)
        .first()
    )

    if not sale:
        raise HTTPException(status_code=404, detail="Invoice not found")

    customer = (
        db.query(Customer)
        .filter(Customer.id == sale.customer_id)
        .first()
    )

    items = (
        db.query(SaleItem)
        .filter(SaleItem.sale_id == sale.id)
        .all()
    )

    if not items:
        raise HTTPException(
            status_code=400,
            detail="Cannot generate invoice without items"
        )

    product_ids = list({item.product_id for item in items})

    products = (
        db.query(Product)
        .filter(Product.id.in_(product_ids))
        .all()
    )

    product_map = {product.id: product for product in products}

    buffer = BytesIO()

    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "InvoiceTitle",
        parent=styles["Title"],
        fontSize=23,
        textColor=colors.HexColor("#16A085"),
        alignment=TA_RIGHT,
        spaceAfter=8,
    )

    heading_style = ParagraphStyle(
        "SectionHeading",
        parent=styles["Heading2"],
        fontSize=11,
        textColor=colors.HexColor("#16A085"),
        spaceAfter=6,
    )

    normal_style = styles["Normal"]

    story = []

    header = Table(
        [[
            Paragraph("<b>NEXUS ERP</b><br/>Business Management System", normal_style),
            Paragraph("SALES INVOICE", title_style),
        ]],
        colWidths=[85 * mm, 85 * mm],
    )

    header.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 15),
        ("LINEBELOW", (0, 0), (-1, -1), 1, colors.HexColor("#16A085")),
    ]))

    story.append(header)
    story.append(Spacer(1, 15))

    customer_name = customer.name if customer else "Customer"

    invoice_details = [
        ["Invoice Number", sale.invoice_number],
        ["Invoice Date", str(sale.sale_date)],
        ["Due Date", str(sale.due_date or "-")],
        ["Status", str(sale.status).upper()],
    ]

    customer_details = [
        ["Bill To", customer_name],
        ["Email", getattr(customer, "email", None) or "-" if customer else "-"],
        ["Phone", getattr(customer, "phone", None) or "-" if customer else "-"],
        ["Address", getattr(customer, "address", None) or "-" if customer else "-"],
    ]

    info_table = Table(
        [
            [
                Paragraph("<b>INVOICE DETAILS</b>", normal_style),
                Paragraph("<b>CUSTOMER DETAILS</b>", normal_style),
            ],
            [
                Table(invoice_details, colWidths=[30 * mm, 48 * mm]),
                Table(customer_details, colWidths=[25 * mm, 53 * mm]),
            ],
        ],
        colWidths=[85 * mm, 85 * mm],
    )

    info_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E8F8F5")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#D5E8E3")),
        ("INNERGRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#D5E8E3")),
        ("PADDING", (0, 0), (-1, -1), 8),
    ]))

    story.append(info_table)
    story.append(Spacer(1, 22))

    story.append(Paragraph("ITEM DETAILS", heading_style))

    table_data = [[
        "Product",
        "Quantity",
        "Unit Price",
        "Tax %",
        "Line Total",
    ]]

    for item in items:
        product = product_map.get(item.product_id)
        product_name = product.name if product else f"Product #{item.product_id}"

        table_data.append([
            product_name,
            str(item.quantity),
            format_money(item.unit_price),
            f"{item.tax_rate}%",
            format_money(item.line_total),
        ])

    items_table = Table(
        table_data,
        colWidths=[55 * mm, 23 * mm, 32 * mm, 20 * mm, 35 * mm],
        repeatRows=1,
    )

    items_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#123B35")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#D5E8E3")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [
            colors.white,
            colors.HexColor("#F4FAF8"),
        ]),
        ("ALIGN", (1, 1), (-1, -1), "RIGHT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 9),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 9),
    ]))

    story.append(items_table)
    story.append(Spacer(1, 18))

    totals_data = [
        ["Subtotal", format_money(sale.subtotal)],
        ["Tax Amount", format_money(sale.tax_amount)],
        ["Grand Total", format_money(sale.total_amount)],
    ]

    totals_table = Table(
        totals_data,
        colWidths=[40 * mm, 40 * mm],
        hAlign="RIGHT",
    )

    totals_table.setStyle(TableStyle([
        ("ALIGN", (1, 0), (1, -1), "RIGHT"),
        ("FONTNAME", (0, 0), (-1, -1), "Helvetica"),
        ("FONTNAME", (0, 2), (-1, 2), "Helvetica-Bold"),
        ("BACKGROUND", (0, 2), (-1, 2), colors.HexColor("#E8F8F5")),
        ("TEXTCOLOR", (0, 2), (-1, 2), colors.HexColor("#087F5B")),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#D5E8E3")),
        ("PADDING", (0, 0), (-1, -1), 9),
    ]))

    story.append(totals_table)
    story.append(Spacer(1, 35))

    story.append(Paragraph(
        f"Notes: {sale.notes or 'Thank you for your business!'}",
        normal_style,
    ))

    story.append(Spacer(1, 30))

    footer = ParagraphStyle(
        "Footer",
        parent=normal_style,
        alignment=TA_CENTER,
        textColor=colors.grey,
        fontSize=8,
    )

    story.append(Paragraph(
        "Generated by NEXUS ERP | This is a system-generated invoice.",
        footer,
    ))

    document.build(story)

    buffer.seek(0)
    return buffer
