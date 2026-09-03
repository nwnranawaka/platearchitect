"""Merge cover + body into the final deliverable PDF, normalize to A4, set metadata."""
from pypdf import PdfReader, PdfWriter

A4_W, A4_H = 595.28, 841.89

COVER = '/home/z/my-project/research/cover.pdf'
BODY = '/home/z/my-project/research/body.pdf'
OUT = '/home/z/my-project/download/Global_Nutrition_Apps_Deep_Research_Report_2026.pdf'


def normalize_page_to_a4(page):
    box = page.mediabox
    w, h = float(box.width), float(box.height)
    if abs(w - A4_W) > 0.3 or abs(h - A4_H) > 0.3:
        page.scale_to(A4_W, A4_H)
    return page


writer = PdfWriter()
cover_page = PdfReader(COVER).pages[0]
writer.add_page(normalize_page_to_a4(cover_page))
for page in PdfReader(BODY).pages:
    writer.add_page(normalize_page_to_a4(page))

writer.add_metadata({
    '/Title': 'Global Nutrition Apps Deep Research Report 2026',
    '/Author': 'Z.ai',
    '/Creator': 'Z.ai',
    '/Subject': 'Competitive intelligence report on global nutrition apps for AI Diet Architect',
})
with open(OUT, 'wb') as f:
    writer.write(f)

r = PdfReader(OUT)
print('Final PDF:', OUT)
print('Pages:', len(r.pages))
for i, p in enumerate(r.pages):
    print(f'  page {i+1}: {float(p.mediabox.width):.1f} x {float(p.mediabox.height):.1f}')
