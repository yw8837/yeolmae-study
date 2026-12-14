"""Build the A4 launch poster and verify its printed QR payload.

Run from any directory: python tools/promo/poster.py
Dependencies: reportlab, fonttools[woff], pillow, opencv-python; Poppler pdftoppm.
No network requests, account access, or temporary font files are required.
"""
from io import BytesIO
from pathlib import Path
import shutil
import subprocess

import cv2
import numpy as np
from fontTools.ttLib import TTFont as FontFace
from fontTools.varLib.instancer import instantiateVariableFont
from reportlab.graphics import renderPDF
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "output" / "promo"
URL = "https://study.studioyeolmae.com/?utm_source=qr&utm_medium=print&utm_campaign=launch&utm_content=poster"
GREEN = HexColor("#173F35")
ORANGE = HexColor("#DA642C")
MUTED = HexColor("#5D7065")
PAPER = HexColor("#FFFEFA")
WIDTH, HEIGHT = A4


def register_fonts():
    for weight in (450, 650, 800):
        face = FontFace(ROOT / "site/fonts/SUIT-Variable.woff2")
        face = instantiateVariableFont(face, {"wght": weight})
        face.flavor = None
        # Give each static weight a distinct PostScript identity. Otherwise
        # ReportLab may reuse the first registered face for all three aliases.
        for name in face["name"].names:
            if name.nameID in (1, 4, 6):
                name.string = f"SUITPoster{weight}".encode(name.getEncoding())
        binary = BytesIO()
        face.save(binary)
        binary.seek(0)
        pdfmetrics.registerFont(TTFont(f"SUIT{weight}", binary))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    register_fonts()
    pdf = OUT / "poster-a4.pdf"
    c = Canvas(str(pdf), pagesize=A4, pageCompression=1)
    c.setTitle("열매스터디 | 오늘 만난 단어, 내일 다시 만나요")
    c.setAuthor("스튜디오열매")
    c.setSubject("한글·영어·일본어 학습 안내 / A4 세로 인쇄용")
    c.setFillColor(PAPER)
    c.rect(0, 0, WIDTH, HEIGHT, fill=1, stroke=0)

    def text(value, x, top, size=12, weight=450, color=GREEN):
        c.setFillColor(color)
        c.setFont(f"SUIT{weight}", size)
        c.drawString(x, HEIGHT-top-size*.82, value)

    def rect(x, top, width, height, color, radius=0):
        c.setFillColor(color)
        if radius:
            c.roundRect(x, HEIGHT-top-height, width, height, radius, fill=1, stroke=0)
        else:
            c.rect(x, HEIGHT-top-height, width, height, fill=1, stroke=0)

    # Small botanical signature, constructed as vectors.
    c.setFillColor(ORANGE)
    c.circle(47, HEIGHT-51, 6, fill=1, stroke=0)
    c.setFillColor(GREEN)
    c.ellipse(47, HEIGHT-43, 54, HEIGHT-38, fill=1, stroke=0)
    text("열매스터디", 62, 40, 22, 800)
    text("한글 · 영어 · 일본어", 421, 48, 10, 650)
    rect(40, 83, WIDTH-80, .7, HexColor("#DCE4DA"))

    text("오늘 만난 단어,", 40, 113, 42, 800)
    text("내일 다시 만나요.", 40, 166, 42, 800)
    text("보고, 듣고, 다시 익히는 우리들의 언어 공부", 42, 229, 14, 450, MUTED)

    # The source panorama contains the existing orange character in its center.
    c.drawImage(ImageReader(str(ROOT / "site/trip.webp")), 40, HEIGHT-434,
                width=WIDTH-80, height=(WIDTH-80)/3, mask="auto")

    text("나에게 맞는 속도로, 이렇게 시작해요", 42, 460, 12, 650, MUTED)
    columns = [(42, "01", "단어만", "가볍게 단어 만나기"),
               (219, "02", "다시 볼래요", "기억할 단어 골라두기"),
               (397, "03", "복습하기", "골라둔 단어 다시 익히기")]
    for x, number, title, caption in columns:
        text(number, x, 493, 11, 800, ORANGE)
        text(title, x, 515, 20, 800)
        text(caption, x, 547, 10.5, 450, MUTED)
    for x in (186, 364):
        c.setStrokeColor(HexColor("#B4C4B5"))
        c.setLineWidth(1.1)
        yy = HEIGHT-530
        c.line(x, yy, x+12, yy)
        c.line(x+8, yy+4, x+12, yy)
        c.line(x+8, yy-4, x+12, yy)

    rect(40, 596, WIDTH-80, 177, GREEN, 14)
    text("지금, 열매와", 62, 620, 24, 800, white)
    text("공부를 시작해요.", 62, 652, 24, 800, white)
    text("로그인 없이 바로 시작", 63, 705, 13, 650, HexColor("#E7EEDD"))
    text("휴대폰 카메라로 QR을 비춰주세요", 63, 733, 10, 450, HexColor("#D8E4D2"))

    # Vector QR, pure black on white, with a full four-module quiet zone.
    qr = QrCodeWidget(URL, barLevel="M", barBorder=4)
    bounds = qr.getBounds()
    size = 128
    scale = size/(bounds[2]-bounds[0])
    graphic = Drawing(size, size, transform=[scale, 0, 0, scale, 0, 0])
    graphic.add(qr)
    rect(399, 619, 136, 136, white, 5)
    renderPDF.draw(graphic, c, 403, HEIGHT-751)
    c.linkURL(URL, (399, HEIGHT-755, 535, HEIGHT-619), relative=0)

    text("study.studioyeolmae.com", 40, 795, 13, 650)
    text("STUDIO YEOLMAE", 459, 799, 8, 650, MUTED)
    c.showPage()
    c.save()

    renderer = shutil.which("pdftoppm")
    if not renderer:
        raise RuntimeError("Poppler pdftoppm is required to render the print proof")
    subprocess.run([renderer, "-png", "-r", "180", "-singlefile", str(pdf),
                    str(OUT / "poster-a4")], check=True, capture_output=True)
    png = OUT / "poster-a4.png"
    proof = cv2.imdecode(np.fromfile(str(png), dtype=np.uint8), cv2.IMREAD_COLOR)
    # Check the actual whole rendered poster rather than the generator's QR source.
    decoded, points, _ = cv2.QRCodeDetector().detectAndDecode(proof)
    assert decoded == URL, f"Printed QR payload mismatch: {decoded!r}"
    assert points is not None
    print(f"PASS: A4 portrait, 180 dpi proof {proof.shape[1]} x {proof.shape[0]} px")
    print(f"PASS: rendered poster QR decodes exactly to {decoded}")
    print(f"PDF: {pdf} ({pdf.stat().st_size:,} bytes)")
    print(f"PNG: {png} ({png.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
