"""A4 listening bingo. Run from the repository root with python tools/promo/bingo.py.

Reuses poster.py's fonts and source art. Install its dependencies and pypdf.
The one-time Japanese font download is pinned by digest in output/pdf.
Use --check to validate an existing print master offline.
"""
from ast import literal_eval
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from urllib.request import urlopen

import cv2
import numpy as np
from fontTools import subset
from fontTools.ttLib import TTFont as Face
from fontTools.varLib.instancer import instantiateVariableFont
from pypdf import PdfReader, PdfWriter
from reportlab.graphics import renderPDF
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.lib.colors import HexColor, white
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

from kit import BASE
from poster import WIDTH, HEIGHT, ROOT, BLUE, MUTED, NAVY, register_fonts


OUT = ROOT / "output/pdf"
SITE = ROOT / "site"
MASTER = OUT / "열매스터디-소리빙고.pdf"
JP_FONT = "https://raw.githubusercontent.com/google/fonts/295d98a7a0c17c68f1341eaeea354e7960ea70d3/ofl/notosansjp/NotoSansJP%5Bwght%5D.ttf"
JP_SHA = "c2f3b4d463500a2ddcd3849cded1fceeb9fd6d1c32e6cbecd568453ba50fc68f"
# The two boards have no matching squares or three-of-four shared lines.
BOARDS = [
    [0, 14, 9, 2, 12, 5, 7, 13, 11, 8, 1, 4, 3, 15, 6, 10],
    [15, 10, 7, 1, 3, 13, 14, 2, 9, 11, 12, 6, 0, 5, 4, 8],
]
ORDERS = {
    "ko": [1, 8, 2, 13, 12, 3, 10, 9, 4, 7, 6, 15, 11, 0, 14, 5],
    "en": [8, 1, 7, 0, 13, 4, 15, 5, 6, 9, 10, 3, 12, 11, 2, 14],
    "ja": [0, 7, 10, 9, 5, 11, 12, 14, 15, 1, 3, 4, 8, 13, 6, 2],
}
LANG = {"ko": "한글", "en": "영어", "ja": "일본어"}
LINE = HexColor("#BBC9DF")
LEFT = 32
RIGHT = WIDTH - LEFT
QR = 98
QR_TOP = 712


def content():
    script = (SITE / "picture-cards.js").read_text("utf-8")
    source = script.split("const rows=", 1)[1].split("];", 1)[0]+"]"
    cards = literal_eval(source)
    assert [c[0] for c in cards] == [
        "butterfly", "hat", "umbrella", "sea", "lion", "hippo", "forehead", "wave",
        "book", "water", "bread", "milk", "apple", "chair", "school", "train",
    ]
    code = (SITE / "course-sounds.js").read_text("utf-8")
    clues, _ = json.JSONDecoder().raw_decode(code.split("window.StudyPictureRiddles=", 1)[1])
    assert len(clues) == 48
    for lang, order in ORDERS.items():
        assert sorted(order) == list(range(16))
        for i in order:
            card = cards[i]
            clue = clues[lang+"|"+card[0]]
            assert clue["file"] == f"picture-lines/riddle-{lang}-{card[0]}.mp3"
            assert (SITE / clue["file"]).stat().st_size > 1000
    return cards, clues


def check_boards():
    def lines(b):
        assert sorted(b) == list(range(16))
        return [b[4*i:4*i+4] for i in range(4)] + [b[i::4] for i in range(4)] + [b[::5], b[3:15:3]]

    a, b = [lines(row) for row in BOARDS]
    assert all(x != y for x, y in zip(*BOARDS))
    assert all(len(set(l).intersection(r)) < 3 for l in a for r in b)
    for lang, order in ORDERS.items():
        at = [min(max(order.index(n)+1 for n in line) for line in board) for board in [a, b]]
        assert at == {"ko": [9, 11], "en": [10, 8], "ja": [10, 10]}[lang]
        print("BINGO_FIRST_LINES", lang, at)


def jp_font(cards, clues):
    # Noto Sans JP, SIL OFL 1.1. Only glyphs needed in this PDF are embedded.
    path = OUT / "NotoSansJP.ttf"
    if not path.is_file():
        with urlopen(JP_FONT, timeout=30) as response:
            data = response.read(14_000_000)
        assert sha256(data).hexdigest() == JP_SHA, "Check the Noto font revision"
        path.write_bytes(data)
    assert sha256(path.read_bytes()).hexdigest() == JP_SHA
    face = Face(path)
    source = "".join(c[7]+c[8] for c in cards)
    source += "".join(v["spoken"]+v["reading"] for k, v in clues.items() if k.startswith("ja|"))
    assert set(map(ord, source)) <= set(face.getBestCmap())
    cutter = subset.Subsetter()
    cutter.populate(text=source)
    cutter.subset(face)
    face = instantiateVariableFont(face, {"wght": 560})
    data = BytesIO()
    face.save(data)
    data.seek(0)
    pdfmetrics.registerFont(TTFont("BingoJP", data))


def landing(lang):
    return BASE+f"?lang={lang}&utm_source=qr&utm_medium=print&utm_campaign=picture-{lang}#picturecards"


class Sheet:
    def __init__(self, path):
        c = self.canvas = Canvas(str(path), pagesize=(WIDTH, HEIGHT), pageCompression=1, invariant=1)
        c.setTitle("열매스터디 · 귤 탐정의 소리 빙고")
        c.setSubject("그림판 두 장과 한글·영어·일본어 수수께끼 48개")
        c.setAuthor("스튜디오열매")
        self.guide = ImageReader(str(SITE / "riddle-guide.webp"))
        self.sheets = [ImageReader(str(SITE / (name+".webp"))) for name in ["early-pictures", "word-pictures"]]

    def text(self, s, x, y, size=12, weight=650, ink=NAVY, width=None, align="left"):
        c = self.canvas
        font = "BingoJP" if weight == "JP" else f"SUIT{weight}"
        if width:
            size = min(size, width / pdfmetrics.stringWidth(s, font, 1))
        assert size >= 8.35, (s, size)
        w = pdfmetrics.stringWidth(s, font, size)
        if align == "center":
            x -= w/2
        elif align == "right":
            x -= w
        assert x >= 23 and x+w < WIDTH-23 and 20 < y < HEIGHT-20, s
        c.setFont(font, size)
        c.setFillColor(ink)
        c.drawString(x, HEIGHT-y, s)

    def box(self, x, y, w, h, color):
        self.canvas.setFillColor(color)
        self.canvas.rect(x, HEIGHT-y-h, w, h, fill=1, stroke=0)

    def art(self, slot, cx, cy, size):
        # Same 4 x 2 source regions as the web game. Clip on the page.
        sheet, tile = divmod(slot, 8)
        row, col = divmod(tile, 4)
        c = self.canvas
        c.saveState()
        path = c.beginPath()
        path.roundRect(cx-size/2, HEIGHT-cy-size/2, size, size, 10)
        c.clipPath(path, fill=0, stroke=0)
        stride = size * 1.015
        c.drawImage(self.sheets[sheet], cx-(col+.5)*stride, HEIGHT-cy-(1.5-row)*stride,
                    width=stride*4, height=stride*2, mask="auto")
        c.restoreState()

    def footer(self, page, lang, title, first, second):
        c = self.canvas
        self.box(LEFT, 706, RIGHT-LEFT, 1, LINE)
        self.text(title, LEFT, 736, 16, 800)
        self.text(first, LEFT, 757, 11.3, 650, NAVY, 421)
        self.text(second, LEFT, 776, 11.3, 650, NAVY, 421)
        self.text("열매스터디     study.studioyeolmae.com", LEFT, 803, 10.2, 650, MUTED)
        self.text(f"{page} / 5", RIGHT-QR-19, 803, 10.2, 650, MUTED, align="right")
        url = landing(lang)
        mark = QrCodeWidget(url, barLevel="M", barBorder=4)
        bounds = mark.getBounds()
        scale = QR/(bounds[2]-bounds[0])
        graphic = Drawing(QR, QR, transform=[scale, 0, 0, scale, 0, 0])
        graphic.add(mark)
        y = HEIGHT-QR_TOP-QR
        renderPDF.draw(graphic, c, RIGHT-QR, y)
        c.linkURL(url, (RIGHT-QR, y, RIGHT, y+QR), relative=0)
        c.showPage()

    def board(self, k):
        c = self.canvas
        self.text(["나비 판", "기차 판"][k], LEFT, 41, 14.4, 800, BLUE)
        self.text("귤 탐정의 소리 빙고", LEFT-1, 83, 34.5, 800)
        c.drawImage(self.guide, RIGHT-92, HEIGHT-104, width=88, height=88, mask="auto")
        self.text("수수께끼를 듣고 그림 옆 네모에 표시해요. 가로, 세로, 대각선으로 네 칸이 모이면 빙고!", LEFT, 118, 13, 650, NAVY, RIGHT-LEFT)
        side = RIGHT-LEFT
        cell = side / 4
        top = 141
        c.setLineWidth(1.8)
        c.setStrokeColor(NAVY)
        c.roundRect(LEFT, HEIGHT-top-side, side, side, 15, fill=0, stroke=1)
        c.setStrokeColor(LINE)
        c.setLineWidth(1)
        for i in range(1, 4):
            x = LEFT + cell*i
            y = HEIGHT-top-cell*i
            c.line(x, HEIGHT-top, x, HEIGHT-top-side)
            c.line(LEFT, y, RIGHT, y)
        for slot, n in enumerate(BOARDS[k]):
            row, col = divmod(slot, 4)
            x, y = LEFT+cell*(col+.5), top+cell*(row+.5)
            self.art(n, x-6, y+6, 92)
            c.acroForm.checkbox(name=f"board{k+1}_{slot+1}", tooltip=f"{k+1}번 판, 위에서 {row+1}번째 줄 왼쪽에서 {col+1}번째",
                                shape="square", buttonStyle="check", checked=False, size=22,
                                borderWidth=1, borderColor=MUTED, textColor=BLUE, fillColor=white,
                                x=x+38, y=HEIGHT-y+38, fieldFlags="")
        self.text("혼자라면 한 장만, 둘이라면 그림판을 한 장씩 쓰세요. PDF 양식에서도 체크할 수 있어요.", LEFT, 692, 11, 650, MUTED)
        self.footer(k+1, "ko", "문제는 3쪽 한글 · 4쪽 영어 · 5쪽 일본어",
                    "문제를 읽거나 PDF에서 재생 버튼을 눌러요. 같은 그림을 찾아 각자 표시하세요.",
                    "다음 판엔 문제 순서를 섞어 보세요. QR을 찍으면 한글 그림 놀이가 열려요.")

    def play(self, x, y, url):
        c = self.canvas
        c.setFillColor(BLUE)
        c.circle(x, HEIGHT-y, 10, fill=1, stroke=0)
        p = c.beginPath()
        p.moveTo(x-2.6, HEIGHT-y+4.5)
        p.lineTo(x+4.6, HEIGHT-y)
        p.lineTo(x-2.6, HEIGHT-y-4.5)
        p.close()
        c.setFillColor(white)
        c.drawPath(p, stroke=0, fill=1)
        c.linkURL(url, (x-14, HEIGHT-y-15, 434, HEIGHT-y+15), relative=0)

    def guide_page(self, index, lang, cards, clues):
        c = self.canvas
        jp = lang == "ja"
        fold = 442
        self.text("귤 탐정의 소리 빙고", LEFT, 41, 13, 800, BLUE)
        self.text(LANG[lang]+" 수수께끼", LEFT-1, 79, 31, 800)
        self.text("PDF에서 파란 버튼이나 문장을 눌러 들어 보세요.", 251, 54, 11.9, 650, NAVY, 309)
        self.text("종이로 풀 땐 오른쪽 답을 접고 한 줄씩 읽어 주세요.", 251, 74, 11.9, 650, NAVY, 309)
        self.box(LEFT, 96, RIGHT-LEFT, 25, NAVY)
        self.text("듣고 그림을 찾아요", LEFT+9, 113, 11.5, 800, white)
        self.text("정답", fold+13, 113, 11.5, 800, white)
        step = 35.8
        for slot, n in enumerate(ORDERS[lang]):
            key, _, _, ko, _, en, _, ja, kana, _ = cards[n]
            item = clues[lang+"|"+key]
            y = 121+step*slot
            cy = y+step/2
            if slot % 2:
                self.box(LEFT, y, RIGHT-LEFT, step, HexColor("#F3F7FE"))
            self.text(str(slot+1), LEFT+16, cy+3.7, 10.5, 650, MUTED, align="right")
            self.play(67, cy, BASE+item["file"])
            if jp:
                self.text(item["spoken"], 87, cy-1, 11.45, "JP", NAVY, fold-96)
                self.text(item["reading"], 87, cy+11, 9, "JP", MUTED, fold-96)
                self.text(ja, fold+12, cy-1, 11.4, "JP", BLUE, 96)
                self.text(kana, fold+12, cy+11, 9, "JP", MUTED, 59)
                self.text(ko, RIGHT-9, cy+11, 9.3, 650, MUTED, 32, "right")
            else:
                self.text(item["spoken"], 87, cy+4, 12.9, 650, NAVY, fold-96)
                if lang == "en":
                    self.text(en, fold+12, cy-1, 12.3, 800, BLUE, 96)
                    self.text(ko, fold+12, cy+11, 9.8, 650, MUTED, 96)
                else:
                    self.text(ko, fold+12, cy+4, 12.9, 800, BLUE)
        c.setStrokeColor(LINE)
        c.setLineWidth(.8)
        c.setDash([2, 2])
        c.line(fold, HEIGHT-121, fold, HEIGHT-121-step*16)
        c.setDash()
        self.footer(index, lang, "마지막으로 찾은 그림을 말로 설명해 볼까요?",
                    "이름은 비밀이에요. 듣는 사람이 그림을 찾으면 서로 역할을 바꿔요.",
                    "소리는 인터넷에 연결해 들어요. QR을 찍으면 "+LANG[lang]+" 그림 학습이 열려요.  ·  AI 합성 음성")


def verify_boards(reader, checked=()):
    fields = reader.get_fields()
    assert fields and len(fields) == 32
    for i, page in enumerate(reader.pages, 1):
        widgets = [a.get_object() for a in page.get("/Annots", []) if a.get_object()["/Subtype"] == "/Widget"]
        assert len(widgets) == (16 if i <= 2 else 0)
        for slot, widget in enumerate(widgets, 1):
            name = f"board{i}_{slot}"
            value = "/Yes" if name in checked else "/Off"
            assert widget["/T"] == name and widget["/FT"] == "/Btn"
            assert widget["/AS"] == widget["/V"] == fields[name]["/V"] == value
            assert {"/Yes", "/Off"} <= set(widget["/AP"]["/N"])
            x, y, x1, y1 = map(float, widget["/Rect"])
            assert x1-x >= 21.9 and y1-y >= 21.9 and LEFT < x < x1 < RIGHT


def mark_examples(pdf):
    writer = PdfWriter()
    writer.clone_document_from_reader(pdf)
    checked = {f"board{page}_{slot}" for page in (1, 2) for slot in (1, 6, 11, 16)}
    for i in range(2):
        writer.update_page_form_field_values(writer.pages[i], {name: "/Yes" for name in checked}, auto_regenerate=False)
    out = BytesIO()
    writer.write(out)
    out.seek(0)
    verify_boards(PdfReader(out), checked)
    print("BINGO_CHECKED", len(checked), "of 32 fields persisted in two independent boards")
    return out


def verify(path, cards, clues):
    pdf = PdfReader(path)
    assert len(pdf.pages) == 5 and not pdf.is_encrypted
    verify_boards(pdf)
    mark_examples(pdf)
    cv2.setNumThreads(1)
    with TemporaryDirectory(dir=OUT) as tmp:
        for number, (page, lang) in enumerate(zip(pdf.pages, ["ko", "ko", *ORDERS]), 1):
            assert abs(float(page.mediabox.width)-WIDTH) < .01 and abs(float(page.mediabox.height)-HEIGHT) < .01
            text = page.extract_text()
            assert "귤 탐정의 소리 빙고" in text
            links = [a.get_object() for a in page.get("/Annots", []) if a.get_object()["/Subtype"] == "/Link"]
            urls = [a["/A"]["/URI"] for a in links]
            expected = [landing(lang)]
            if number > 2:
                for i in ORDERS[lang]:
                    clue = clues[lang+"|"+cards[i][0]]
                    assert clue["spoken"] in text
                    expected.insert(-1, BASE+clue["file"])
            assert urls == expected, (number, urls)
            prefix = str(Path(tmp)/"proof")
            subprocess.run(["pdftoppm", "-f", str(number), "-l", str(number), "-singlefile",
                            "-png", "-r", "180", str(path), prefix], check=True)
            image = cv2.imdecode(np.fromfile(prefix+".png", dtype=np.uint8), cv2.IMREAD_GRAYSCALE)
            decoded, points, _ = cv2.QRCodeDetector().detectAndDecode(image)
            assert decoded == landing(lang) and points is not None, (number, decoded)
            print("BINGO_PAGE_OK", number, lang, len(urls), image.shape)
    print("BINGO_READY", path.name, path.stat().st_size, "bytes")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    cards, clues = content()
    check_boards()
    if sys.argv[1:] == ["--check"]:
        verify(ROOT / "docs/소리빙고.pdf", cards, clues)
        return
    register_fonts()
    jp_font(cards, clues)
    page = Sheet(MASTER)
    for i in range(2):
        page.board(i)
    for index, lang in enumerate(ORDERS, 3):
        page.guide_page(index, lang, cards, clues)
    page.canvas.save()
    verify(MASTER, cards, clues)


if __name__ == "__main__":
    main()
