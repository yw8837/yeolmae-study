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
NAVY = HexColor("#10213E")
BLUE = HexColor("#184BC6")
MUTED = HexColor("#51617F")
PAPER = white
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
    c = Canvas(str(pdf), pagesize=A4, pageCompression=1, invariant=1)
    c.setTitle("열매스터디 | 어느 잔을 건넬까요?")
    c.setAuthor("스튜디오열매")
    c.setSubject("한글·영어·일본어 학습 안내 / A4 세로 인쇄용")
    c.setFillColor(PAPER)
    c.rect(0, 0, WIDTH, HEIGHT, fill=1, stroke=0)

    def text(value, x, top, size=12, weight=450, color=NAVY):
        c.setFillColor(color)
        c.setFont(f"SUIT{weight}", size)
        c.drawString(x, HEIGHT-top-size*.82, value)

    def rect(x, top, width, height, color, radius=0):
        c.setFillColor(color)
        if radius:
            c.roundRect(x, HEIGHT-top-height, width, height, radius, fill=1, stroke=0)
        else:
            c.rect(x, HEIGHT-top-height, width, height, fill=1, stroke=0)

    # The picture shows the same three cups and the same order as the lesson.
    c.drawImage(ImageReader(str(ROOT / "site/icon-192.png")), 39, HEIGHT-62,
                width=29, height=29, mask="auto")
    text("열매스터디", 74, 38, 22, 800)
    text("한글 · 영어 · 일본어", 441, 45, 12, 650)
    rect(40, 79, WIDTH-80, .8, HexColor("#D6E0EF"))
    text("어느 잔을 건넬까요?", 38, 101, 46, 800)
    text("“차 한 잔이요. 아, 우유로 바꿀게요.”", 39, 167, 23, 650, BLUE)
    c.drawImage(ImageReader(str(ROOT / "site/counter-day.webp")), 40, HEIGHT-554,
                width=WIDTH-80, height=(WIDTH-80)*2/3, mask="auto")
    for i, word in enumerate(("물", "차", "우유")):
        c.setFillColor(NAVY)
        c.setFont("SUIT800", 16)
        c.drawCentredString(40+(WIDTH-80)*(.5 + .27*(i-1)), HEIGHT-578, word)

    rect(40, 596, WIDTH-80, 177, NAVY, 14)
    text("이번엔 일본어로", 62, 619, 25, 800, white)
    text("주문을 받아 볼래요?", 62, 651, 25, 800, white)
    text("일본어 → 듣고 풀기 → 귤 카페에서 주문 받기", 63, 701, 14, 650, HexColor("#FFCE61"))
    text("QR을 비추면 가입 없이 시작할 수 있어요.", 63, 733, 12, 450, white)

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
