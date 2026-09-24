"""
Global Nutrition Apps Deep Research Report - body PDF generator (ReportLab).
Follows skills/pdf/briefs/report.md + typesetting rules.
Cover is generated separately (Template 07 Crystal Blue, html2poster.js) and merged via pypdf.
"""
import os
import sys
import hashlib

sys.path.insert(0, '/home/z/my-project/skills/pdf/scripts')

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import inch
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_JUSTIFY
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase.pdfmetrics import registerFontFamily
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, PageBreak,
                                Table, TableStyle, KeepTogether, CondPageBreak, Image)
from reportlab.platypus.tableofcontents import TableOfContents
from PIL import Image as PILImage

# ------------------------------------------------------------------
# Fonts (allowed set only)
# ------------------------------------------------------------------
FONT_DIR = '/usr/share/fonts'
pdfmetrics.registerFont(TTFont('NotoSerifSC', f'{FONT_DIR}/truetype/noto-serif-sc/NotoSerifSC-Regular.ttf'))
pdfmetrics.registerFont(TTFont('NotoSerifSC-Bold', f'{FONT_DIR}/truetype/noto-serif-sc/NotoSerifSC-Bold.ttf'))
pdfmetrics.registerFont(TTFont('FreeSerif', f'{FONT_DIR}/truetype/freefont/FreeSerif.ttf'))
pdfmetrics.registerFont(TTFont('FreeSerif-Bold', f'{FONT_DIR}/truetype/freefont/FreeSerifBold.ttf'))
pdfmetrics.registerFont(TTFont('FreeSerif-Italic', f'{FONT_DIR}/truetype/freefont/FreeSerifItalic.ttf'))
pdfmetrics.registerFont(TTFont('FreeSerif-BoldItalic', f'{FONT_DIR}/truetype/freefont/FreeSerifBoldItalic.ttf'))
pdfmetrics.registerFont(TTFont('DejaVuSans', f'{FONT_DIR}/truetype/dejavu/DejaVuSansMono.ttf'))

registerFontFamily('NotoSerifSC', normal='NotoSerifSC', bold='NotoSerifSC-Bold')
registerFontFamily('FreeSerif', normal='FreeSerif', bold='FreeSerif-Bold',
                   italic='FreeSerif-Italic', boldItalic='FreeSerif-BoldItalic')
registerFontFamily('DejaVuSans', normal='DejaVuSans', bold='DejaVuSans')

from pdf import install_font_fallback
install_font_fallback()

# ------------------------------------------------------------------
# Palette - Template 07 Crystal Blue body subset (fixed per typesetting/cover.md)
# ------------------------------------------------------------------
PAGE_BG       = colors.HexColor('#f5f8fc')
SECTION_BG    = colors.HexColor('#edf2f9')
CARD_BG       = colors.HexColor('#e4ecf5')
TABLE_STRIPE  = colors.HexColor('#eef3fa')
HEADER_FILL   = colors.HexColor('#1a4a7a')
BORDER        = colors.HexColor('#c0d0e2')
ACCENT        = colors.HexColor('#2d7ab3')
ACCENT_LIGHT  = colors.HexColor('#4da8da')
TEXT_PRIMARY  = colors.HexColor('#142840')
TEXT_MUTED    = colors.HexColor('#5a7a96')

TABLE_HEADER_COLOR = HEADER_FILL
TABLE_HEADER_TEXT  = colors.white
TABLE_ROW_EVEN     = colors.white
TABLE_ROW_ODD      = TABLE_STRIPE

# ------------------------------------------------------------------
# Page geometry
# ------------------------------------------------------------------
MARGIN = 0.9 * inch
PAGE_W, PAGE_H = A4
AVAIL_W = PAGE_W - 2 * MARGIN
AVAIL_H = PAGE_H - 2 * MARGIN
H1_ORPHAN_THRESHOLD = AVAIL_H * 0.25
MAX_KEEP_HEIGHT = PAGE_H * 0.4

OUT = '/home/z/my-project/research/body.pdf'
DOC_TITLE = 'Global Nutrition Apps Deep Research Report 2026'

# ------------------------------------------------------------------
# Styles
# ------------------------------------------------------------------
body_style = ParagraphStyle('Body', fontName='FreeSerif', fontSize=10.5, leading=16.5,
                            alignment=TA_JUSTIFY, textColor=TEXT_PRIMARY,
                            spaceBefore=0, spaceAfter=9)
lead_style = ParagraphStyle('Lead', parent=body_style, fontSize=11, leading=17.5,
                            textColor=TEXT_PRIMARY, spaceAfter=10)
h1_style = ParagraphStyle('H1', fontName='FreeSerif', fontSize=20, leading=26,
                          textColor=HEADER_FILL, spaceBefore=16, spaceAfter=10)
h2_style = ParagraphStyle('H2', fontName='FreeSerif', fontSize=14.5, leading=20,
                          textColor=HEADER_FILL, spaceBefore=14, spaceAfter=7)
h3_style = ParagraphStyle('H3', fontName='FreeSerif', fontSize=11.5, leading=16,
                          textColor=TEXT_PRIMARY, spaceBefore=10, spaceAfter=6)
bullet_style = ParagraphStyle('Bullet', parent=body_style, alignment=TA_LEFT,
                              leftIndent=16, bulletIndent=4, spaceAfter=5)
num_style = ParagraphStyle('Numbered', parent=body_style, alignment=TA_LEFT,
                           leftIndent=20, firstLineIndent=-14, spaceAfter=6)
caption_style = ParagraphStyle('Caption', fontName='FreeSerif', fontSize=8.5, leading=12,
                               alignment=TA_CENTER, textColor=TEXT_MUTED,
                               spaceBefore=3, spaceAfter=6)
quote_style = ParagraphStyle('Quote', fontName='FreeSerif-Italic', fontSize=10.5,
                             leading=16, leftIndent=24, textColor=TEXT_PRIMARY,
                             alignment=TA_LEFT, spaceBefore=6, spaceAfter=9)
bib_style = ParagraphStyle('Bib', fontName='FreeSerif', fontSize=9.5, leading=14,
                           alignment=TA_LEFT, leftIndent=24, firstLineIndent=-24,
                           textColor=TEXT_PRIMARY, spaceAfter=5)
toc_title_style = ParagraphStyle('TOCTitle', fontName='FreeSerif', fontSize=20,
                                 leading=26, textColor=HEADER_FILL, spaceAfter=14)
toc_l0 = ParagraphStyle('TOCH1', fontName='FreeSerif', fontSize=11.5, leading=20,
                        leftIndent=6, textColor=TEXT_PRIMARY)

# Table cell styles
th_style = ParagraphStyle('TH', fontName='FreeSerif', fontSize=9.5, leading=12.5,
                          textColor=colors.white, alignment=TA_CENTER)
td_style = ParagraphStyle('TD', fontName='FreeSerif', fontSize=9, leading=12.5,
                          textColor=TEXT_PRIMARY, alignment=TA_LEFT)
td_c_style = ParagraphStyle('TDC', parent=td_style, alignment=TA_CENTER)
td_b_style = ParagraphStyle('TDB', parent=td_style, fontName='FreeSerif-Bold')

stat_big = ParagraphStyle('StatBig', fontName='FreeSerif', fontSize=19, leading=23,
                          textColor=ACCENT, alignment=TA_CENTER)
stat_lbl = ParagraphStyle('StatLabel', fontName='FreeSerif', fontSize=8, leading=11,
                          textColor=TEXT_MUTED, alignment=TA_CENTER)

# ------------------------------------------------------------------
# Helpers
# ------------------------------------------------------------------
class TocDocTemplate(SimpleDocTemplate):
    def afterFlowable(self, flowable):
        if hasattr(flowable, 'bookmark_name'):
            level = getattr(flowable, 'bookmark_level', 0)
            text = getattr(flowable, 'bookmark_text', '')
            key = getattr(flowable, 'bookmark_key', '')
            # Use the DISPLAYED page number (body resets to 1 after TOC front matter)
            display_page = max(1, self.page - TOC_PAGES)
            self.notify('TOCEntry', (level, text, display_page, key))


def add_heading(text, style, level=0):
    key = 'h_%s' % hashlib.md5(text.encode()).hexdigest()[:8]
    p = Paragraph('<a name="%s"/><b>%s</b>' % (key, text), style)
    p.bookmark_name = key
    p.bookmark_level = level
    p.bookmark_text = text
    p.bookmark_key = key
    return p


def safe_keep_together(elements):
    total_h = 0
    for el in elements:
        w, h = el.wrap(AVAIL_W, PAGE_H)
        total_h += h
    if total_h <= MAX_KEEP_HEIGHT:
        return [KeepTogether(elements)]
    elif len(elements) >= 2:
        return [KeepTogether(elements[:2])] + list(elements[2:])
    return list(elements)


def h1(story, text):
    story.append(CondPageBreak(H1_ORPHAN_THRESHOLD))
    story.append(add_heading(text, h1_style, level=0))


def h2(story, text, first_para=None):
    hd = Paragraph('<b>%s</b>' % text, h2_style)
    if first_para is not None:
        story.extend(safe_keep_together([hd, first_para]))
    else:
        story.append(hd)


def h3(story, text, first_para=None):
    hd = Paragraph('<b>%s</b>' % text, h3_style)
    if first_para is not None:
        story.extend(safe_keep_together([hd, first_para]))
    else:
        story.append(hd)


def para(story, text, style=None):
    story.append(Paragraph(text, style or body_style))


def bullets(story, items):
    for it in items:
        story.append(Paragraph(it, bullet_style, bulletText='\u2022'))
    story.append(Spacer(1, 4))


def stat_row(story, stats):
    """Row of 3-4 metric callout cards. stats = [(value, label), ...]"""
    n = len(stats)
    gap = 8
    card_w = (AVAIL_W - gap * (n - 1)) / n
    cells = []
    for val, lbl in stats:
        inner = Table([[Paragraph('<b>%s</b>' % val, stat_big)],
                       [Paragraph(lbl, stat_lbl)]], colWidths=[card_w - 12])
        inner.setStyle(TableStyle([
            ('TOPPADDING', (0, 0), (-1, 0), 8),
            ('BOTTOMPADDING', (0, -1), (-1, -1), 8),
            ('TOPPADDING', (0, 1), (-1, 1), 2),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 2),
            ('LEFTPADDING', (0, 0), (-1, -1), 2),
            ('RIGHTPADDING', (0, 0), (-1, -1), 2),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ]))
        cells.append(inner)
    row = Table([cells], colWidths=[card_w] * n, hAlign='CENTER')
    style_cmds = [
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('LEFTPADDING', (0, 0), (-1, -1), 0),
        ('RIGHTPADDING', (0, 0), (-1, -1), 0),
        ('TOPPADDING', (0, 0), (-1, -1), 0),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
    ]
    for i in range(n):
        style_cmds.append(('BACKGROUND', (i, 0), (i, 0), CARD_BG))
        style_cmds.append(('BOX', (i, 0), (i, 0), 0.8, ACCENT))
        style_cmds.append(('LINEABOVE', (i, 0), (i, 0), 2, ACCENT_LIGHT))
    row.setStyle(TableStyle(style_cmds))
    story.append(Spacer(1, 6))
    story.append(row)
    story.append(Spacer(1, 12))


def callout(story, text):
    tbl = Table([[Paragraph(text, ParagraphStyle('CalloutTxt', parent=body_style,
                                                 alignment=TA_LEFT, spaceAfter=0))]],
                colWidths=[AVAIL_W * 0.96], hAlign='CENTER')
    tbl.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), SECTION_BG),
        ('LINEBEFORE', (0, 0), (0, -1), 3, ACCENT),
        ('TOPPADDING', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 9),
        ('LEFTPADDING', (0, 0), (-1, -1), 12),
        ('RIGHTPADDING', (0, 0), (-1, -1), 12),
    ]))
    story.append(Spacer(1, 6))
    story.append(tbl)
    story.append(Spacer(1, 10))


def make_table(story, header, rows, ratios, caption=None, align_center_cols=None, font_size=9):
    """Standard striped table. All cells wrapped in Paragraph. Centered on page."""
    assert abs(sum(ratios) - 1.0) < 0.01, 'ratios must sum to 1'
    col_widths = [r * AVAIL_W for r in ratios]
    assert sum(col_widths) <= AVAIL_W + 0.5
    align_center_cols = align_center_cols or []
    th_s = ParagraphStyle('THx%s' % font_size, parent=th_style, fontSize=font_size + 0.5,
                          leading=font_size + 3.5)
    td_s = ParagraphStyle('TDx%s' % font_size, parent=td_style, fontSize=font_size,
                          leading=font_size + 3.5)
    td_bc = ParagraphStyle('TDBx%s' % font_size, parent=td_s, fontName='FreeSerif-Bold')

    data = [[Paragraph('<b>%s</b>' % htxt, th_s) for htxt in header]]
    for row in rows:
        cells = []
        for ci, cell in enumerate(row):
            st = td_s if ci in align_center_cols else td_s
            if ci == 0:
                st = td_bc
            cells.append(Paragraph(str(cell), st))
        data.append(cells)

    tbl = Table(data, colWidths=col_widths, hAlign='CENTER', repeatRows=1)
    cmds = [
        ('BACKGROUND', (0, 0), (-1, 0), TABLE_HEADER_COLOR),
        ('TEXTCOLOR', (0, 0), (-1, 0), TABLE_HEADER_TEXT),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('GRID', (0, 0), (-1, -1), 0.5, BORDER),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ]
    for i in range(1, len(data)):
        bg = TABLE_ROW_ODD if i % 2 == 1 else TABLE_ROW_EVEN
        cmds.append(('BACKGROUND', (0, i), (-1, i), bg))
    tbl.setStyle(TableStyle(cmds))

    story.append(Spacer(1, 12))
    if caption and len(rows) <= 15:
        cap = Paragraph(caption, caption_style)
        story.extend(safe_keep_together([tbl, cap]))
    elif caption:
        story.append(tbl)
        story.append(Paragraph(caption, caption_style))
    else:
        story.append(tbl)
    story.append(Spacer(1, 12))


def embed_chart(story, path, caption, max_height=250):
    pil = PILImage.open(path)
    ow, oh = pil.size
    max_w = AVAIL_W * 0.94
    ratio = min(max_w / ow, max_height / oh, 1.0)
    img = Image(path, width=ow * ratio, height=oh * ratio)
    cap = Paragraph(caption, caption_style)
    story.append(Spacer(1, 14))
    story.extend(safe_keep_together([img, cap]))
    story.append(Spacer(1, 14))


# ------------------------------------------------------------------
# Header / footer
# ------------------------------------------------------------------
ROMAN = {1: 'i', 2: 'ii', 3: 'iii', 4: 'iv', 5: 'v'}
TOC_PAGES = 1  # TOC occupies one page in the body PDF


def on_page(canvas, doc):
    canvas.saveState()
    # Header: title left + accent rule (year omitted so TOC-page header cannot parse as entry)
    canvas.setFont('FreeSerif', 7.5)
    canvas.setFillColor(TEXT_MUTED)
    canvas.drawString(MARGIN, PAGE_H - 0.55 * inch, 'Global Nutrition Apps Deep Research Report')
    canvas.setStrokeColor(ACCENT)
    canvas.setLineWidth(1.2)
    canvas.line(MARGIN, PAGE_H - 0.62 * inch, PAGE_W - MARGIN, PAGE_H - 0.62 * inch)
    # Footer: light rule + author left, page number right
    canvas.setStrokeColor(BORDER)
    canvas.setLineWidth(0.5)
    canvas.line(MARGIN, 0.62 * inch, PAGE_W - MARGIN, 0.62 * inch)
    canvas.setFont('FreeSerif', 7.5)
    canvas.setFillColor(TEXT_MUTED)
    canvas.drawString(MARGIN, 0.45 * inch, 'AI Diet Architect - Product Strategy Division')
    if doc.page <= TOC_PAGES:
        num = ROMAN.get(doc.page, str(doc.page))
    else:
        num = str(doc.page - TOC_PAGES)
    canvas.drawRightString(PAGE_W - MARGIN, 0.45 * inch, num)
    canvas.restoreState()


story = []

# ------------------------------------------------------------------
# TOC page
# ------------------------------------------------------------------
story.append(Paragraph('<b>Table of Contents</b>', toc_title_style))
toc = TableOfContents()
toc.levelStyles = [toc_l0]
story.append(toc)
story.append(PageBreak())

# ==================================================================
# CHAPTER 1 - EXECUTIVE SUMMARY
# ==================================================================
h1(story, '1. Executive Summary')
para(story, 'This report presents a deep competitive intelligence study of the global nutrition '
     'and diet app market as of September 2026. It profiles the applications that dominate the '
     'category, dissects the structural reasons behind their dominance, benchmarks their '
     'monetization mechanics, and maps the data infrastructure required to build an app whose '
     'nutrition numbers are provably correct rather than crowd-sourced guesses. All figures are '
     'drawn from published revenue statistics, app-store intelligence estimates, peer-reviewed '
     'studies, and vendor benchmarks; the full source list appears in Chapter 10.', lead_style)
para(story, 'The headline conclusion is that the market has split into three winning archetypes. '
     'First, the incumbent data giant: MyFitnessPal monetizes the largest food-logging network '
     'ever assembled, generating $310 million in 2025 from 220 million registered accounts. '
     'Second, the specialist: Cronometer and MacroFactor win devoted premium audiences by '
     'out-engineering the incumbent on data verification and adaptive algorithmic coaching, '
     'proving that paid-only products can thrive. Third, the AI-native disruptor: Cal AI, built '
     'by two teenagers around photo-first logging and relentless paywall experimentation, '
     'reached 15 million downloads and more than $30 million in annualized revenue in under two '
     'years - and was acquired by MyFitnessPal in early 2026, confirming that AI-native logging '
     'is now the primary axis of competition.')
stat_row(story, [
    ('$310M', 'MyFitnessPal revenue in 2025'),
    ('220M', 'MyFitnessPal registered users'),
    ('$4.6B', 'Market forecast by 2030 (Grand View)'),
    ('15M', 'Cal AI downloads in under 2 years'),
])
para(story, 'Seven findings matter most for the AI Diet Architect build:')
bullets(story, [
    '<b>1. Accuracy is a moat, not a feature.</b> Cronometer\'s growth is built on verified '
    'sources (USDA FoodData Central and NCCDB) while MyFitnessPal suffers chronic complaints '
    'about user-entered "random guess" entries. Trust in numbers is the single most defensible '
    'premium proposition.',
    '<b>2. Paid-only works in the premium segment.</b> MacroFactor (no free tier) generates an '
    'estimated $3M per month from roughly 100K monthly downloads; the lesson is that a '
    'well-differentiated paid product does not need a freemium funnel.',
    '<b>3. AI photo logging became table stakes.</b> Yazio rebranded its app "AI Calorie '
    'Counter"; SnapCalorie offers photo logging with no scan cap; Cal AI built an entire '
    'business on it.',
    '<b>4. Paywall engineering is a measurable science.</b> Two-product paywalls convert 61% '
    'better than single-product walls (Superwall, 32M interactions); premium price points '
    'achieve 9.8% trial-to-paid versus 4.3% for cheap plans (ArpuBrothers); annual plans cut '
    'churn by up to 50%.',
    '<b>5. GLP-1 is the new platform wave.</b> Medication users reduce caloric intake by 16-39% '
    'and show measurable protein deficiencies; an entire tracker sub-category (Shotsy, SNAQ, '
    'MyNetDiary GLP-1 dashboards) formed within 24 months.',
    '<b>6. Personalization is moving from questionnaires to biology.</b> ZOE validated '
    'algorithmic, response-based nutrition advice in Nature Medicine (2024) - but at high cost '
    'and with expert criticism, leaving a gap for science-styled personalization without lab '
    'tests.',
    '<b>7. Context remains an open white space.</b> No dominant app combines local-country '
    'ingredients, live weather-adaptive meal choices, menstrual-cycle nutrition syncing, and '
    'NASM-grade macro math in one product - the exact intersection AI Diet Architect targets.',
])
para(story, 'Chapters 2 through 8 present the evidence; Chapter 9 converts the evidence into a '
     'concrete strategic playbook, including the verified-data architecture that guarantees the '
     '"correct real data" requirement.')

# ==================================================================
# CHAPTER 2 - MARKET LANDSCAPE
# ==================================================================
h1(story, '2. Market Landscape and Growth Data')
h2(story, '2.1 Market size: large, fast-growing, and differently measured',
   Paragraph('The diet and nutrition app market is growing at double-digit rates, although '
   'research houses disagree on its absolute size because they draw category boundaries '
   'differently - some count only dedicated nutrition trackers while others fold in weight-loss '
   'programs and wellness coaching. The consistent signal across sources is a 12-18% compound '
   'annual growth rate through 2030, driven by GLP-1 medication ecosystems, AI personalization, '
   'and preventive-health spending. For a product strategist the spread matters less than the '
   'direction: every credible forecast shows the category more than doubling within five years.', body_style))
make_table(story,
    ['Source', 'Baseline estimate', 'Forecast', 'CAGR'],
    [
        ['Grand View Research', '$2.1B (2024)', '$4.6B by 2030', '13.4%'],
        ['Mordor Intelligence', '$5.76B (2025)', '$10.15B by 2030', '11.97%'],
        ['Towards Healthcare', '$5.95B (2025)', '16.64% CAGR path', '16.64%'],
        ['Market.us', '$4.9B (2023)', '$25.9B by 2033', '18.0%'],
        ['Dataintelo (meal planning)', '$1.8B (2025)', '$5.2B by 2034', '12.5%'],
    ],
    [0.28, 0.26, 0.26, 0.20],
    caption='Table 2-1: Diet and nutrition app market estimates and forecasts by research house.',
    align_center_cols=[1, 2, 3])
embed_chart(story, '/home/z/my-project/research/charts/chart_market.png',
            'Figure 2-1: Diet and nutrition apps market size forecast, USD billions '
            '(Grand View Research, 2025-2030).')
h2(story, '2.2 What is driving growth',
   Paragraph('Four forces compound each other. The GLP-1 medication wave (Ozempic, Wegovy, '
   'Mounjaro, Zepbound) created millions of users with new nutritional priorities - protein '
   'adequacy, muscle preservation, micronutrient density - that generic calorie counters were '
   'never designed for. AI personalization moved from marketing language to genuine capability: '
   'large language models now generate meal plans, and computer-vision models estimate portion '
   'sizes from a single photo. Wearable integration became an expectation rather than a luxury, '
   'with Apple Health and Health Connect acting as aggregation hubs for 30+ device families. '
   'Finally, consumer prevention spending keeps rising as health systems push lifestyle '
   'intervention upstream, which benefits subscription products that can demonstrate measured '
   'outcomes.', body_style))
h2(story, '2.3 Consolidation has begun',
   Paragraph('The most strategically significant event of the period is MyFitnessPal\'s '
   'acquisition of Cal AI in March 2026. Cal AI was built by two Gen-Z founders while still in '
   'high school, crossed $1M revenue within four months of launch, reached roughly $1.4M in '
   'monthly gross profit, and compounded to 15M downloads and more than $30M in annual revenue '
   'before its acquirer stepped in. When the category\'s 220-million-user incumbent pays to '
   'absorb an AI photo-logging upstart instead of building the feature itself, the market '
   'has effectively declared that AI-native interaction - not database size - is the next '
   'battleground. MyFitnessPal has simultaneously teased a fully revamped app with an AI coach '
   'that consumes phone and watch data, confirming the same direction from the inside.', body_style))

# ==================================================================
# CHAPTER 3 - THE DOMINANT PLAYERS
# ==================================================================
h1(story, '3. The Dominant Players: Deep Profiles')
para(story, 'This chapter profiles the eight products that define competitive reality in 2026. '
     'Each profile states the scale, the core reason for dominance, and the exploitable '
     'weakness. The profiles are based on company disclosures, Business of Apps statistics, '
     'SensorTower estimates, and documented user-community evidence.', lead_style)

h2(story, '3.1 MyFitnessPal - the default giant', Paragraph(
    'MyFitnessPal remains the most popular health and weight-loss app on earth: over 200 '
    'million downloads, 220 million registered users, more than 30 million monthly actives, and '
    '$310 million of 2025 revenue - a 5.7% year-on-year decline, suggesting maturity rather '
    'than decay. Its dominance is structural: seventeen years of accumulated food logs created '
    'the largest nutrition database in private hands, and food logging is a network-good '
    'category where the biggest database usually wins the default position. Under Armour bought '
    'it for $475M in 2015; Francisco Partners bought it back for $345M in 2020 and drove the '
    'premium subscription model that now produces revenue peaks of $2.8M per week.', body_style))
para(story, 'Its weaknesses are equally documented. The database is user-generated, so values '
    'are frequently duplicated, inaccurate, or suspiciously optimistic - Hacker News users '
    'describe "random guesses with a bias towards lowball, guilt-assuaging numbers." The 2022 '
    'decision to move barcode scanning behind the premium paywall triggered a lasting trust '
    'backlash among its most engaged users. The 2018 breach of 150 million accounts still '
    'surfaces in privacy discussions. The company is responding with machine-learning features '
    '(Winter 2025 release), GLP-1 nutrition support, and the Cal AI acquisition, but the '
    'accuracy perception problem has not been fixed at the root: the data model itself.')

h2(story, '3.2 Noom - the psychology engine', Paragraph(
    'Noom dominates by refusing to compete on food databases. It sells cognitive-behavioral '
    'therapy: a structured psychology curriculum, human coaches, and daily micro-lessons that '
    'attack the behavioral causes of overeating. At roughly $59 per month it is among the most '
    'expensive mainstream products, and its published outcome data justifies the price to the '
    'right audience - a 2023 peer-reviewed follow-up found 75% of participants maintained at '
    'least 5% weight loss after one year. US News currently ranks its diet among the better '
    'commercial programs for sustainable behavior change.', body_style))
para(story, 'The weaknesses: price excludes much of the market, manual logging is comparatively '
    'heavy, and user reviews repeatedly cite coaching quality variance and aggressive renewal '
    'flows. Noom\'s GLP-1 pivot (medication plus coaching) shows where management sees the '
    'category heading - behavior science layered on pharmacology - but it also dilutes the '
    'brand\'s "psychology not drugs" origin story.')

h2(story, '3.3 Cronometer - the accuracy king', Paragraph(
    'Cronometer is the community\'s reference answer to "which app has correct data." Its '
    'database is curated around verified sources - USDA FoodData Central and the Nutrition '
    'Coordinating Center (NCCDB) - with user-entered entries clearly flagged. Free accounts '
    'track up to 84 nutrients; Gold tracks up to 95. This is why micronutrient-focused users, '
    'clinicians, and dietitians consistently rank it first in accuracy comparisons, and why '
    'Reddit nutrition communities recommend it as the default serious tracker.', body_style))
para(story, 'Weaknesses are the mirror of its strengths: the interface is denser, logging is '
    'slower than photo-first AI apps, and non-US regional coverage is thinner because NCCDB and '
    'USDA are American datasets. Cronometer proves the accuracy moat exists - and also proves '
    'that accuracy alone, wrapped in a utilitarian experience, leaves the mainstream emotional '
    'market open to competitors.')

h2(story, '3.4 MacroFactor - the paid-only algorithm coach', Paragraph(
    'MacroFactor, from Stronger by Science, is the proof that a paid-only, no-ads nutrition '
    'product can thrive. Its signature is a dynamic expenditure algorithm that recalculates '
    'your calorie and macro targets every week from actual body-weight and intake data - '
    'coaching behavior without a human coach. SensorTower estimates roughly 100K downloads and '
    '$3M revenue per month, an annualized run-rate near $36M. It also leads on interaction '
    'speed: the company publishes its own FLSI (Food Logging Speed Index) benchmark, where it '
    'scores 24 in default speed mode - the fastest tracked.', body_style))
para(story, 'Its weaknesses: the food database is smaller and community reviews flag occasional '
    'barcode mismatch issues; the science-first tone limits mass-market appeal; and the weekly '
    'weigh-in discipline it presumes suits committed users more than casual ones. '
    'Strategically, MacroFactor is the closest pricing analogue to AI Diet Architect: it '
    'demonstrates that "no free tier + genuinely better algorithm" is a viable commercial '
    'position in 2026.')

h2(story, '3.5 Cal AI - the Gen Z disruptor', Paragraph(
    'Cal AI is the case study in modern mobile distribution. Two teenage founders wrapped '
    'competent AI photo-estimation models in a deliberately viral TikTok aesthetic, kept '
    'logging to under ten seconds, and ran continuous paywall experiments through Superwall. '
    'The results: $28K first month, $115K by month two, roughly $1.4M monthly gross profit at '
    'peak, 15M+ downloads, $30M+ annualized revenue - and trial-to-paid conversion improved by '
    '31% while revenue tripled across ten months of systematic A/B testing. MyFitnessPal '
    'acquired the company in March 2026.', body_style))
para(story, 'Weaknesses follow from the growth model: photo estimation is inherently approximate, '
    'the database is thin compared to incumbents, retention beyond the vanity-growth cohort is '
    'unproven, and the app offers little for users who need clinical-grade numbers. Cal AI '
    'answers "how do you acquire a generation" but not "how do you keep an accuracy-driven '
    'subscriber for years."')

h2(story, '3.6 Yazio and Lifesum - the European volume players', Paragraph(
    'Yazio (recently rebranded "AI Calorie Counter by Yazio") and Lifesum win on product '
    'design and pricing accessibility. Yazio PRO at roughly $30-50 per year unlocks meal '
    'plans, 3,000+ recipes, and the built-in intermittent fasting timers (16:8, 5:2, 6:1) that '
    'Lifesum treats as structured programs. Both apps demonstrate that beautifully designed, '
    'affordable annual products can hold tens of millions of European and emerging-market '
    'users, and both are steadily bolting AI features onto a classic tracking core.', body_style))
para(story, 'Their limits: neither offers adaptive algorithmic coaching on the MacroFactor '
    'level, neither has clinically validated personalization like ZOE, and their regional food '
    'databases - while broad - are not verified to the Cronometer standard. They are the value '
    'tier that a $5/month AI Diet Architect must out-position on intelligence rather than price.')

h2(story, '3.7 ZOE - the science bet', Paragraph(
    'ZOE attacked the market from the research side: at-home CGM and blood-fat tests plus gut '
    'microbiome sequencing feed a proprietary algorithm that scores every food for your '
    'predicted responses. The scientific anchor is real - the PREDICT program measured 1,106 '
    'people over 14 days, and the 2024 Nature Medicine paper on the personalized program has '
    'over 185 citations. ZOE 2.0 now predicts glucose and blood-fat responses from carefully '
    'selected health questions, removing much of the original test burden.', body_style))
para(story, 'But The Guardian and academic critics argue CGM-driven advice for non-diabetics '
    'overreaches the evidence, the subscription plus testing costs are high, and the '
    'mass-market onboarding is heavy. ZOE\'s lesson for AI Diet Architect is twofold: '
    'response-based personalization is scientifically defensible and marketable - and a '
    'questionnaire-only approximation (the ZOE 2.0 direction) is exactly the affordable '
    'version of it that the mass premium segment wants.')

h2(story, '3.8 SnapCalorie and SNAQ - the AI-native logging frontier', Paragraph(
    'Beyond the headline apps, an AI-native tier is forming. SnapCalorie (founded by former '
    'Google AI researchers) estimates calories, macros, and 100+ nutrients from a photo or '
    'voice note and is the notable app with no scan cap on its free tier. SNAQ pairs photo '
    'logging with CGM integrations (Dexcom, FreeStyle Libre) and positions itself explicitly '
    'for GLP-1 users whose appetite - and therefore logging patterns - have changed. These '
    'products matter less for their current scale than for confirming the direction: logging '
    'friction is collapsing toward zero, and estimation accuracy is improving with every model '
    'generation.', body_style))

embed_chart(story, '/home/z/my-project/research/charts/chart_revenue.png',
            'Figure 3-1: Estimated annual revenue of selected leaders. Sources: Business of Apps '
            '(MyFitnessPal, 2025); SensorTower estimate (MacroFactor run-rate, 2026); company '
            'coverage (Cal AI annualized, 2026).', max_height=220)

# ==================================================================
# CHAPTER 4 - FEATURE AND CAPABILITY MATRIX
# ==================================================================
h1(story, '4. Feature and Capability Matrix')
para(story, 'The matrix below condenses the profiles of Chapter 3 into a single comparative '
     'view across the capability dimensions that decide purchases: data quality, AI logging, '
     'adaptive targets, micronutrient depth, human or algorithmic coaching, ecosystem '
     'integration, and price positioning. Empty capability cells indicate the capability is '
     'absent or materially weaker than the market leaders.', lead_style)
make_table(story,
    ['App', 'Data quality', 'AI logging', 'Adaptive targets', 'Nutrient depth', 'Coaching', 'Wearables / CGM', 'Price model'],
    [
        ['MyFitness<br/>Pal', 'User-generated, mixed', 'ML + AI coach (new)', 'Static + weight trends', 'Basic', 'None (content)', 'Apple Health, Garmin', 'Freemium + Premium'],
        ['Noom', 'Third-party', 'Partial', 'Static + lessons', 'Basic', 'Human coaches + CBT', 'Basic', '~$59/mo program'],
        ['Cronometer', 'Verified (USDA, NCCDB)', 'Partial', 'Static targets', '84-95 nutrients', 'Nutritionist support', 'Strong', 'Freemium + Gold'],
        ['Macro<br/>Factor', 'Curated, smaller', 'Fast logger (FLSI 24)', 'Dynamic weekly TDEE', '54 nutrients', 'Algorithm coach', 'Strong', 'Paid-only'],
        ['Cal AI', 'AI-estimated', 'Photo-first', 'Static', 'Basic', 'None', 'Basic', 'Paid subscription'],
        ['Yazio', 'Licensed, broad', 'AI rebrand (2026)', 'Plan-based', 'Moderate', 'None', 'Good', '~$30-50/yr PRO'],
        ['Lifesum', 'Licensed, broad', 'Partial', 'Plan-based', 'Basic', 'None', 'Good', 'Freemium + Premium'],
        ['ZOE', 'Research-grade', 'Partial', 'Response predictions', 'Advanced scores', 'Algorithm + content', 'CGM in program', 'Tests + membership'],
        ['SnapCalorie', 'AI-estimated', 'Photo + voice, no scan cap', 'None', '100+ nutrients', 'None', 'Basic', 'Freemium'],
    ],
    [0.14, 0.15, 0.125, 0.12, 0.11, 0.105, 0.125, 0.125],
    caption='Table 4-1: Capability matrix of the dominant nutrition apps, September 2026.',
    align_center_cols=[], font_size=8.5)
para(story, 'Two readings of the matrix matter. Read vertically, no product occupies the '
     'top-right quadrant of verified data plus AI-native interaction plus adaptive targets: '
     'Cronometer owns data quality but not AI-first UX; Cal AI owns AI-first UX but not data '
     'quality; MacroFactor owns adaptivity but not breadth. Read horizontally, every product '
     'has at least one visible compromise a challenger can attack. The intersection of '
     '"verified numbers + zero-friction AI logging + weekly-adaptive targets + contextual '
     'intelligence (weather, cycle, locality)" is genuinely unoccupied as of September 2026.')

# ==================================================================
# CHAPTER 5 - WHY THEY DOMINATE: THE SEVEN MOATS
# ==================================================================
h1(story, '5. Why They Dominate: The Seven Moats')
para(story, 'Feature lists explain what the leaders ship; moats explain why they keep winning. '
     'Seven structural advantages recur across the category, and each one is reproducible - or '
     'neutralizable - by a well-funded challenger that understands the mechanism.', lead_style)

h2(story, '5.1 Data network effects', Paragraph(
    'MyFitnessPal\'s fundamental advantage is that seventeen years of logs make its database '
    'the largest, which attracts users, whose logging deepens the database. Every new entrant '
    'faces this cold-start problem. The neutralizing strategies are visible in the market: '
    'license existing datasets (USDA, branded-food providers), substitute AI estimation for '
    'database lookup (Cal AI, SnapCalorie), or narrow the domain until coverage is achievable '
    '(Cronometer\'s verified core; regional cuisines). A challenger does not need the biggest '
    'database - it needs a database that is provably correct for the meals its audience '
    'actually eats.', body_style))

h2(story, '5.2 Verified data accuracy', Paragraph(
    'Cronometer\'s entire brand rests on a single sentence in its positioning: the database is '
    'built around high-quality, verified nutrition data, with user-contributed values flagged. '
    'A peer-reviewed Dutch study of barcode-scanner database quality (Maringer et al., 2018) '
    'documented how much labeled-product values vary across popular apps, and Cronometer\'s '
    'USDA/NCCDB foundation consistently wins independent accuracy tests. The commercial lesson '
    'is that accuracy converts trust into willingness to pay for a narrow but loyal premium '
    'segment - and that "where does this number come from" is a product question, not a '
    'footnote.', body_style))

h2(story, '5.3 Behavioral psychology and coaching', Paragraph(
    'Noom demonstrates that outcomes, not features, justify premium pricing. Its '
    'cognitive-behavioral curriculum plus human coaching produced one-year maintenance of at '
    'least 5% weight loss in 75% of a studied cohort - the kind of number that convinces '
    'employers, insurers, and users\' future selves. The moat is the curriculum\'s accumulated '
    'iteration and the coach network behind it. For an AI-first challenger the equivalent move '
    'is an AI coach that delivers the same behavioral scaffolding (daily check-ins, identity '
    'framing, obstacle planning) at a fraction of Noom\'s $59/month cost.', body_style))

h2(story, '5.4 Algorithmic personalization', Paragraph(
    'MacroFactor\'s weekly-recalculated expenditure model and ZOE\'s response-prediction '
    'algorithm represent the same moat in two price tiers: the product itself is the '
    'algorithm, and the algorithm improves with every user\'s data. MacroFactor publishes '
    'algorithm-accuracy methodology and frames targets as measured, not guessed. ZOE went '
    'further and validated its approach in Nature Medicine (Bermingham et al., 2024). The '
    'reproducible core: make the adaptation loop visible to the user ("your targets changed '
    'because your data says X"), and personalization becomes a felt experience rather than a '
    'marketing claim.', body_style))

h2(story, '5.5 Frictionless AI logging', Paragraph(
    'Cal AI and SnapCalorie prove that the strongest short-term growth lever is removing '
    'seconds from the logging loop: photo in, estimate out, confirm once. MacroFactor '
    'engineers the same goal through keyboard and search speed, holding the top score on its '
    'published FLSI benchmark. The reason this is a moat rather than a feature is habit '
    'economics: the app that wins the first ten seconds of every meal wins the daily streak, '
    'and the daily streak is what sustains subscription retention. Estimation error is the '
    'trade-off, which is why the accuracy moat of section 5.2 and the friction moat must '
    'eventually be combined rather than chosen between.', body_style))

h2(story, '5.6 Clinical validation and scientific branding', Paragraph(
    'Every leader invests in evidence artifacts: Noom\'s peer-reviewed maintenance studies, '
    'ZOE\'s Nature Medicine publication, MacroFactor\'s open algorithm documentation, '
    'Cronometer\'s cited data sources. Scientific branding raises switching costs because it '
    'reframes the purchase from entertainment to health intervention. The reproducible '
    'version for a challenger is transparent methodology pages, citable formulas (the NASM '
    'and Mifflin-St Jeor standards), and - over time - an outcomes study of its own cohort, '
    'even a small one.', body_style))

h2(story, '5.7 Ecosystem lock-in', Paragraph(
    'The leaders integrate with the devices users already wear: Apple Health and Google\'s '
    'Health Connect aggregate Garmin, Fitbit, Whoop, Oura, and watch families, while Dexcom '
    'and FreeStyle Libre feed continuous glucose data into apps like SNAQ and ZOE. '
    'Third-party aggregation platforms (Terra and similar) now make 30+ device integrations '
    'a commodity. The moat is not the integration plumbing itself but the position it creates: '
    'once expenditure, sleep, and activity from a watch calibrate a user\'s calorie targets, '
    'switching apps means re-teaching the system. A challenger should treat HealthKit and '
    'Health Connect as day-one infrastructure, not a roadmap item.', body_style))

callout(story, '<b>The meta-lesson:</b> each moat is individually reproducible with 2026 '
        'technology. The reason no product combines them is organizational - incumbents defend '
        'freemium funnels, specialists defend depth, and AI upstarts defer accuracy. A product '
        'designed from day one for "verified data + AI interaction + adaptive targets + '
        'contextual intelligence" is not out-executing the leaders; it is playing a '
        'intersection they structurally cannot enter quickly.')

# ==================================================================
# CHAPTER 6 - THE DATA BACKBONE
# ==================================================================
h1(story, '6. The Data Backbone: Building Correct Real Data')
para(story, 'The user-facing promise "world\'s most advanced and accurate app with correct real '
     'data" is won or lost in the data layer. This chapter maps the authoritative sources, '
     'documents how incumbents fail accuracy, and specifies a layered architecture - including '
     'a verification loop for AI-generated meal plans - that makes correct numbers a '
     'system property rather than a hope.', lead_style)

h2(story, '6.1 How incumbents get numbers wrong', Paragraph(
    'Three documented failure patterns recur. First, user-generated entries: MyFitnessPal\'s '
    'open contribution model produces duplicate and mis-scaled foods; long-time users on '
    'Hacker News describe values as "random guesses, with a bias towards lowball" numbers. '
    'Second, barcode database gaps: the peer-reviewed Dutch study by Maringer et al. (2018) '
    'measured substantial quality variation in the labeled-product databases underlying '
    'popular scanner apps, and MacroFactor users still report mis-scans on community forums. '
    'Third, clean-number fallbacks: when lookups fail, apps silently substitute typical '
    'values that appear as suspiciously round figures - exactly 100 kcal, exactly 10 g '
    'protein - which real packaged foods almost never produce. Each failure is individually '
    'small; together they destroy the credibility that premium nutrition products sell.', body_style))

h2(story, '6.2 The authoritative sources', Paragraph(
    'A correct-data architecture begins by standing on public and commercial datasets with '
    'documented provenance. The table below compares the sources that matter in 2026 and '
    'their appropriate role in a production stack.', body_style))
make_table(story,
    ['Source', 'Coverage', 'Cost', 'Strengths', 'Watch-outs', 'Recommended role'],
    [
        ['USDA FoodData Central', 'Largest public US dataset; Foundation, SR Legacy, FNDDS, Branded', 'Free, unlimited API', 'Gold-standard methodology; per-100g verified profiles', 'US-centric; branded tile has gaps', 'Primary reference for every core ingredient'],
        ['NCCDB (via Cronometer model)', 'Curated foods', 'Not directly licensable', 'Demonstrates the verified-curation standard', 'Proprietary', 'Aspiration model for curation policy'],
        ['Open Food Facts', '4M+ packaged products, crowd-sourced', 'Free, open', 'Global barcode coverage; Nutri-Score data', 'Crowd quality varies; needs freshness flags', 'Barcode layer with confidence scoring'],
        ['Edamam', '615K+ UPCs, 10K generic foods', 'From $299/mo', 'Commercial nutrition analysis APIs; recipe analysis', 'Cost scales with volume', 'Fallback analysis + recipe computation'],
        ['Nutritionix', 'Strong restaurant and fast-food coverage', 'Commercial', 'Best chain-restaurant data', 'US-focused', 'Dining-out layer'],
        ['FatSecret Platform', 'Broad multi-country foods', 'Freemium commercial', 'Regional breadth', 'Mixed provenance', 'Regional supplement, low confidence tier'],
        ['Spoonacular', 'Recipes + ingredient analysis', 'Commercial tiers', 'Recipe metadata and meal-planning scaffolds', 'Nutrition values less rigorous', 'Recipe discovery, never final numbers'],
    ],
    [0.14, 0.185, 0.105, 0.19, 0.16, 0.22],
    caption='Table 6-1: Nutrition data sources compared, with production roles for a '
            'verified-data app.',
    align_center_cols=[2])

h2(story, '6.3 Recommended four-layer architecture', Paragraph(
    'The correct stack is layered by trust, with every layer tagged by confidence and '
    'provenance so the UI can display where each number came from - turning data honesty '
    'into a visible feature, as Cronometer does.', body_style))
bullets(story, [
    '<b>Layer 1 - Verified core (highest trust).</b> Every generic ingredient in the meal '
    'database resolves to a USDA FoodData Central entry (per-100g, FDC ID stored). Regional '
    'and cultural staples (the Supabase global recipe library) are entered as per-100g '
    'profiles whose macros are checked against the closest USDA analog before publication.',
    '<b>Layer 2 - Branded barcode layer.</b> Open Food Facts with quality and completeness '
    'scoring; Edamam as commercial fallback; Nutritionix for restaurants. Missing or '
    'low-confidence fields are surfaced to users rather than silently filled.',
    '<b>Layer 3 - AI estimation layer.</b> Photo and voice logging produce estimates that are '
    'always labeled as estimates, with a one-tap correction loop that feeds the correction '
    'back into model evaluation sets.',
    '<b>Layer 4 - Recipe and meal layer.</b> AI-generated meals are constructed from Layer 1 '
    'and 2 ingredients only, so every meal\'s macros are computed deterministically from '
    'verified components.',
])
h2(story, '6.4 The AI plan verification loop (RAG-guardrail)', Paragraph(
    'The decisive mechanism that most AI meal-plan apps skip: never display AI-computed '
    'nutrition numbers. Instead, run generation and verification as separate steps. The '
    'language model proposes meals and quantities from the user\'s profile (NASM-standard '
    'targets, cuisine and country constraints, weather and cycle context). A deterministic '
    'service then resolves every proposed ingredient to a Layer 1-2 database entry, recomputes '
    'totals per meal and per day, and compares them to the plan\'s targets. Plans pass only '
    'within tolerance (for example, calories within 5% and protein within 10% of target per '
    'day); failing meals are regenerated or substituted from the verified recipe library '
    'before the user ever sees them. This turns "the AI said so" into "the AI composed it, '
    'the database proves it" - a claim none of the dominant apps currently makes.', body_style))

h2(story, '6.5 The NASM-grade math engine', Paragraph(
    'Targets must be computed with transparent, citable formulas rather than inferred by the '
    'language model. The NASM calculator and mainstream clinical practice both use the '
    'Mifflin-St Jeor equation for basal metabolic rate: for men, BMR = (10 x weight in kg) + '
    '(6.25 x height in cm) - (5 x age in years) + 5; for women, the same formula minus 161. '
    'NASM\'s own resources note the alternatives (Harris-Benedict, Katch-McArdle, Cunningham) '
    'and the role of body-composition data. From BMR, activity multipliers produce total '
    'daily energy expenditure; goal adjustments apply the standard deficit or surplus bands; '
    'protein lands in the evidence-based 1.6-2.2 g/kg range for active users with higher '
    'intakes during aggressive deficits or GLP-1 co-therapy. Publishing the formula and its '
    'parameters in-app converts the math engine itself into a trust artifact.', body_style))

# ==================================================================
# CHAPTER 7 - MONETIZATION AND PAYWALL BENCHMARKS
# ==================================================================
h1(story, '7. Monetization and Paywall Benchmarks')
para(story, 'Subscription infrastructure companies now publish conversion data at a scale that '
     'turns paywall design into an engineering discipline. This chapter consolidates the '
     '2025-2026 benchmarks that a paid-only challenger should treat as its minimum performance '
     'floor, and interprets them for a $5/month founder-priced product.', lead_style)

h2(story, '7.1 The benchmark numbers', Paragraph(
    'RevenueCat\'s State of Subscription Apps 2025 (drawing on its cross-app billing '
    'panel) reports a median Day-35 install-to-paid conversion of 2.7% for higher-priced '
    'apps versus 1.5% for low-priced ones - a counterintuitive finding that higher price '
    'points, with stronger perceived value, convert better. ArpuBrothers\' paywall analysis '
    'reaches the same conclusion from the trial side: apps with premium price points achieved '
    '9.8% trial-to-paid conversion versus 4.3% for lower-priced apps. Superwall\'s paywall '
    'telemetry across 32M+ interactions shows two-product walls outperforming single-product '
    'walls by 61%. On plan structure, industry pricing analyses find annual plans absorbing '
    '20-30% of subscribers while cutting churn by up to 50%, with 3-7 day trials outperforming '
    'both shorter and longer trial windows. Cal AI\'s documented Superwall program - revenue '
    'tripling in ten months with trial-to-paid up 31% - is the category\'s public proof that '
    'relentless paywall iteration is worth an engineering sprint of its own.', body_style))
make_table(story,
    ['Benchmark', 'Value', 'Source', 'Implication for AI Diet Architect'],
    [
        ['Median install-to-paid (Day 35), higher-priced apps', '2.7%', 'RevenueCat SOSA 2025',
         'Floor target; below this, rework onboarding or pricing'],
        ['Trial-to-paid, premium price points', '9.8%', 'ArpuBrothers',
         'Stretch target with 7-day trial'],
        ['Two-product paywall vs one', '+61% conversion', 'Superwall (32M+ interactions)',
         'Ship monthly + annual from day one'],
        ['Annual share of subscribers', '20-30%', 'Industry pricing analyses',
         'Anchor annual as default selected option'],
        ['Churn reduction from annual plans', 'Up to -50%', 'Industry pricing analyses',
         'Design retention for annual cohort first'],
        ['Optimal trial length', '3-7 days', 'Industry pricing analyses',
         'Use 7-day trial covering first full plan cycle'],
        ['Paywall A/B iteration payoff', 'Revenue 3x in 10 months', 'Superwall x Cal AI case study',
         'Budget an experimentation tool from launch'],
    ],
    [0.30, 0.15, 0.22, 0.33],
    caption='Table 7-1: Subscription conversion benchmarks and their design implications.',
    align_center_cols=[1])

h2(story, '7.2 Competitive price positioning', Paragraph(
    'The competitive ladder in 2026 spans an order of magnitude: Noom\'s coached program sits '
    'near $59/month; ZOE attaches a membership to expensive biomarker testing; MyFitnessPal '
    'monetizes premium subscriptions on top of a huge free funnel; Cronometer and MacroFactor '
    'occupy the serious-enthusiast tier; Yazio and Lifesum compress to $30-50 per year for '
    'design-led volume. A $5/month founder price (with the scarcity framing of an 80% '
    'discount from a nominal $25) enters below the serious-enthusiast tier while delivering '
    'an intelligence level none of the value-tier products offer. The pricing psychology '
    'requirements are precise: the $25 nominal anchor must be visible (it justifies the '
    'urgency), the founding cohort must be genuinely capped (durable scarcity, not a fake '
    'counter), and the annual option - around $39-49 per year - should be positioned to '
    'capture the 20-30% annual mix the benchmarks predict.', body_style))

h2(story, '7.3 The endowment onboarding as conversion engine', Paragraph(
    'The 15-question questionnaire plus "Generating your plan" sequence is not mere '
    'theater - it is the same investment-then-reveal mechanic that makes ZOE\'s testing flow '
    'convert at premium prices, reproduced at software cost. The design requirements follow '
    'directly from the benchmarks: the questionnaire must produce a visible artifact (the '
    'computed BMR, TDEE, and macro targets from the Chapter 6 math engine) before the '
    'paywall, so the user is choosing to keep something already theirs; the generation '
    'sequence should surface the verification loop ("matching 1,842 verified ingredients") '
    'to make the wait feel like diligence; and the paywall itself should carry two plans '
    '(monthly anchor, annual default), the founder discount with a live counter, and '
    'Apple Pay / Google Pay one-tap payment to remove the final friction. Every element of '
    'this flow maps to a measured lever in Table 7-1 rather than to taste.', body_style))

# ==================================================================
# CHAPTER 8 - EMERGING TRENDS 2025-2026
# ==================================================================
h1(story, '8. Emerging Trends 2025-2026')
para(story, 'Five trend waves are reshaping the category faster than the incumbent feature '
     'cycles. Each creates either a threat to plan for or a differentiator to claim.', lead_style)

h2(story, '8.1 The GLP-1 ecosystem', Paragraph(
    'GLP-1 receptor agonists are the largest shock to nutrition science since macronutrient '
    'tracking went mainstream. Research published in the American Journal of Clinical '
    'Nutrition (Mozaffarian et al., 2025) documents caloric reductions of 16-39% among '
    'medication users - which makes protein adequacy, micronutrient density, and muscle '
    'preservation the central nutritional problems of this cohort. AI-based monitoring '
    'already surfaced measurable protein deficiencies in GLP-1 users tracking with a leading '
    'app (April 2026 reporting). A parallel product layer formed within two years: Shotsy '
    'for dose and trend tracking, SNAQ for photo logging with glucose context, MyNetDiary\'s '
    'GLP-1 dashboard, and Noom\'s medication-plus-coaching pivot. MyFitnessPal publishes its '
    'own GLP-1 guidance. For a challenger, GLP-1 support is becoming a positioning wedge '
    'rather than a niche: protein-first targets, symptom-aware meal suggestions, and '
    'smaller-portion recipes with verified density numbers.', body_style))

h2(story, '8.2 Continuous glucose monitors and biowearables', Paragraph(
    'CGMs are escaping the diabetic population: ZOE built its program on them, SNAQ '
    'integrates Dexcom and FreeStyle Libre directly, and Dexcom\'s G7 now streams to Apple '
    'Watch without a phone. At the same time, Apple Health and Health Connect have become '
    'the de facto aggregation layer through which Garmin, Fitbit, Whoop, Oura, and watch '
    'platforms feed expenditure, sleep, and training-load data into nutrition apps - '
    'community threads document both the power and the double-counting pitfalls of these '
    'pipes. The design conclusion for 2026: read everything through the two health hubs '
    'first, integrate deeply with one or two high-signal sources later, and never trust a '
    'single device\'s calorie burn without reconciliation against intake and body-weight '
    'trends.', body_style))

h2(story, '8.3 AI-native logging becomes the default expectation', Paragraph(
    'The logging interaction model has flipped in eighteen months. Yazio - a classic '
    'database-tracker - rebranded its store presence as "AI Calorie Counter by Yazio." '
    'SnapCalorie removed scan caps on photo logging. Cal AI\'s entire growth story was '
    'photo-first simplicity, and its acquisition validated the strategy at the incumbent '
    'level. MyFitnessPal\'s Winter 2025 release leans on machine learning across the '
    'logging surface. The strategic meaning: AI logging is no longer differentiating - '
    'estimation quality, correction loops, and honest confidence labeling now are, and '
    'those are exactly the dimensions where the verified-data architecture of Chapter 6 '
    'compounds.', body_style))

h2(story, '8.4 Women\'s hormonal health and cycle syncing', Paragraph(
    'Cycle-based nutrition has moved from wellness blogs into clinical and product '
    'mainstream. The Cleveland Clinic published guidance on matching diet and exercise to '
    'the four menstrual phases (2026), and Alisa Vitti\'s MyFLO app - the official Cycle '
    'Syncing product - packages phase-specific meal plans, recipes, and training guidance, '
    'while Flo invested in medically-reviewed health literacy at platform scale. '
    'Mainstream nutrition trackers still treat the cycle as a data type to log rather than '
    'a control input for targets and meal selection. A product that adjusts macro emphasis, '
    'food temperature character, and training recommendations by cycle phase - with an '
    'opt-in, respectful UX - addresses a documented behavior pattern that none of the '
    'dominant eight serves structurally.', body_style))

h2(story, '8.5 Contextual and seasonal eating', Paragraph(
    'The remaining untapped context is environmental. Ayurvedic and traditional-medicine '
    'frameworks have long prescribed warming foods in cold weather and cooling, hydrating '
    'foods in heat - cucumber, coconut water, melons, fennel and coriander in summer; warm, '
    'digestible stews in winter - and seasonal-eating content consistently earns engagement '
    'across wellness media. No major tracker operationalizes this: weather data is absent '
    'from every dominant app\'s recommendation logic, and local-ingredient intelligence '
    'stops at regionally broad food databases. A product that reads the user\'s country, '
    'local market staples, and live weather to bias the daily plan toward warming or '
    'cooling, seasonal, locally available meals converts a centuries-old heuristic into a '
    'daily-feeling personalization feature that competitors do not ship.', body_style))

# ==================================================================
# CHAPTER 9 - STRATEGIC PLAYBOOK
# ==================================================================
h1(story, '9. Strategic Playbook for AI Diet Architect')
para(story, 'This chapter converts the evidence into decisions. It defines the white space, '
     'the product principles that follow from it, the prioritized feature stack, and the '
     'launch KPIs that make success measurable against the benchmarks of Chapter 7.', lead_style)

h2(story, '9.1 The white space, stated precisely', Paragraph(
    'The intersection no dominant product occupies: verified-data accuracy (Cronometer\'s '
    'moat) combined with AI-native interaction (Cal AI\'s moat), weekly-adaptive targets '
    '(MacroFactor\'s moat), and contextual intelligence - country-specific local '
    'ingredients, live weather adaptation, and menstrual-cycle syncing (unoccupied). Each '
    'individual moat is defended by a different company with a different constraint set, '
    'which is why the combination has not shipped: the incumbent cannot abandon freemium, '
    'the specialists cannot rebuild AI-first UX quickly, and the AI upstarts cannot '
    'retrofit data verification. The 15-question onboarding is the product surface that '
    'binds the combination together: it captures the inputs (goal, country, weather '
    'preference, diet pattern, allergies, training frequency, sleep and stress, cycle, '
    'macro preference, cooking time, and the remaining profile dimensions) that the '
    'engine needs to act on all four moats simultaneously.', body_style))

h2(story, '9.2 Ten product commandments', Paragraph(
    'Each commandment traces to a chapter of evidence in this report.', body_style))
bullets(story, [
    '<b>1. Compute targets transparently.</b> Mifflin-St Jeor BMR, activity multipliers, '
    'and published adjustment bands; show the formula (Ch. 6.5).',
    '<b>2. Never display AI-computed numbers.</b> Every plan passes the database '
    'verification loop before rendering (Ch. 6.4).',
    '<b>3. Label provenance.</b> Every food shows its source tier - verified, branded, or '
    'estimated (Ch. 6.3).',
    '<b>4. Win the first ten seconds.</b> Photo and voice logging with one-tap '
    'confirmation and correction feedback (Ch. 5.5).',
    '<b>5. Adapt weekly.</b> Reconcile logged intake and weigh-ins into target updates '
    'the user can see and understand (Ch. 5.4).',
    '<b>6. Personalize by context.</b> Country staples, seasonal produce, live weather, '
    'and cycle phase as first-class plan inputs (Ch. 8.4, 8.5).',
    '<b>7. Build GLP-1-ready from day one.</b> Protein-first safeguards, smaller-portion '
    'verified recipes, symptom-tolerant plans (Ch. 8.1).',
    '<b>8. Integrate through the health hubs.</b> HealthKit and Health Connect first; '
    'reconcile device expenditure against intake and weight trends (Ch. 5.7, 8.2).',
    '<b>9. Engineer the paywall.</b> Two plans, annual default, 7-day trial, founder '
    'scarcity with a real counter, one-tap wallet payment, continuous A/B testing (Ch. 7).',
    '<b>10. Publish the evidence.</b> A methodology page, cited formulas, and - at '
    'cohort scale - your own outcomes data (Ch. 5.6).',
])

h2(story, '9.3 Feature priority matrix', Paragraph(
    'Priorities balance impact against build cost, benchmarked to what competitors '
    'actually ship.', body_style))
make_table(story,
    ['Capability', 'Best-in-market reference', 'Priority', 'Rationale'],
    [
        ['15-question onboarding + endowment reveal', 'ZOE testing flow (at software cost)', 'P0',
         'Captures all engine inputs; converts via investment effect'],
        ['Verified ingredient core + verification loop', 'Cronometer', 'P0',
         'The accuracy claim is the brand; no one combines it with AI UX'],
        ['NASM-standard target engine', 'NASM calculator standards', 'P0',
         'Transparent, citable math for every target shown'],
        ['7-day plan generation with weather + local bias', 'None (unoccupied)', 'P0',
         'The visible differentiator the questionnaire promises'],
        ['Paywall: monthly + annual, founder counter, wallet pay', 'Cal AI / Superwall benchmarks', 'P0',
         'Direct application of measured conversion levers'],
        ['Photo + voice logging with correction loop', 'Cal AI, SnapCalorie', 'P1',
         'Table stakes for Gen Z and habit retention'],
        ['Weekly adaptive target updates', 'MacroFactor', 'P1',
         'Retention moat; requires only intake + weigh-in data'],
        ['Cycle-phase nutrition syncing', 'MyFLO (niche), mainstream absent', 'P1',
         'Documented demand, zero structural competition in trackers'],
        ['GLP-1 dashboard and protein safeguards', 'Shotsy, SNAQ, MyNetDiary', 'P2',
         'Fast-growing cohort; wedge into medication ecosystems'],
        ['Wearables via HealthKit / Health Connect', 'All leaders', 'P2',
         'Expected infrastructure; commodity via health hubs'],
        ['Micronutrient depth (84+ nutrients)', 'Cronometer', 'P2',
         'Premium trust signal once core loop is proven'],
    ],
    [0.28, 0.23, 0.12, 0.37],
    caption='Table 9-1: Prioritized capability stack for AI Diet Architect.',
    align_center_cols=[2])

h2(story, '9.4 Launch KPIs', Paragraph(
    'Success should be declared only against the published benchmarks. The launch targets: '
    'install-to-paid conversion at or above 2.7% by Day 35 (RevenueCat median for '
    'higher-priced apps, with $25 anchored pricing); trial-to-paid at or above 9.8% on the '
    '7-day trial (ArpuBrothers premium tier); annual plan share of new subscribers between '
    '20% and 30% (industry pricing analyses); weekly adaptive-target engagement above 60% '
    'of active users by week four; and a plan-verification pass rate above 95% without '
    'manual intervention - the operational metric that keeps the "correct real data" '
    'promise true at scale. Each KPI has a named owner metric in the product analytics '
    'from day one, and each paywall iteration ships as an experiment with a pre-registered '
    'success threshold, because Cal AI\'s compounding came from iteration velocity, not '
    'from a single perfect wall.', body_style))

# ==================================================================
# CHAPTER 10 - SOURCES AND METHODOLOGY
# ==================================================================
h1(story, '10. Sources and Methodology')
h2(story, 'Methodology', Paragraph(
    'Research was conducted in September 2026 through structured web research across '
    'business-statistics trackers, app-store intelligence platforms, peer-reviewed '
    'literature, vendor benchmark reports, and primary company pages. Revenue and user '
    'figures are company-disclosed where available and third-party estimates otherwise; '
    'estimates are labeled as such in the text and captions. Feature claims are grounded '
    'in product documentation and store listings current as of the research date. Market '
    'size figures from different research houses are reported side by side rather than '
    'averaged, because category boundaries differ. No figure in this report is generated, '
    'extrapolated, or inferred beyond what a named source supports.', body_style))
h2(story, 'Sources')
sources = [
    'Business of Apps (2026). MyFitnessPal Revenue and Usage Statistics (2026). '
    'businessofapps.com/data/myfitnesspal-statistics.',
    'CNBC (2025). Cal AI: How a teenage CEO built a fast-growing calorie-tracking app. cnbc.com.',
    'Yahoo Finance / Cybernews coverage (2026). MyFitnessPal acquires Cal AI; 15M downloads and '
    '$30M+ annual revenue figures.',
    'Superwall (2026). Case study: How Cal AI scaled paywall experimentation - revenue growth 3x '
    'in 10 months, trial-to-paid +31%. superwall.com.',
    'SensorTower (2026). App performance overviews: MyFitnessPal, MacroFactor, Cal AI. '
    'app.sensortower.com.',
    'Grand View Research (2025). Diet and Nutrition Apps Market Size Report, 2025-2030. '
    'grandviewresearch.com.',
    'Mordor Intelligence (2025). Diet and Nutrition Apps Market - 2030 forecast. '
    'mordorintelligence.com.',
    'Towards Healthcare (2026). Diet and Nutrition Apps Market sizing and CAGR. '
    'towardshealthcare.com.',
    'Market.us (2026). Diet and Nutrition Apps Statistics and Facts. media.market.us.',
    'RevenueCat (2025). State of Subscription Apps 2025. revenuecat.com.',
    'ArpuBrothers via Product Marketing Alliance (2025). Paywall conversion benchmarks. '
    'productmarketingalliance.com.',
    'Foundry / BuiltByFoundry (2026). Subscription pricing strategies: annual mix and churn '
    'effects. builtbyfoundry.com.',
    'Adapty (2026). In-app subscription benchmarks for Health and Fitness apps. adapty.io.',
    'Cronometer (2023-2026). 7 Tips for Getting the Most Accurate Nutrition Data; product '
    'documentation on USDA/NCCDB sourcing and nutrient counts. cronometer.com.',
    'MacroFactor (2025-2026). Algorithm accuracy methodology; MacroFactor vs MyFitnessPal; '
    'Food Logging Speed Index 2025. macrofactor.com.',
    'Noom (2026). Product and program pages; US News Diet Review (2026).',
    'May CN et al. (2023). Weight loss maintenance after a digital commercial behavior change '
    'program. PMC10551118.',
    'Bermingham KM et al. (2024). Effects of a personalized nutrition program on cardiometabolic '
    'health. Nature Medicine. nature.com.',
    'The Guardian (2024). The trouble with the Zoe nutrition app. theguardian.com.',
    'ZOE (2026). ZOE 2.0 science and Our Studies (PREDICT program). zoe.com.',
    'Maringer M et al. (2018). Food identification by barcode scanning in the Netherlands. '
    'PMC10260744.',
    'USDA Agricultural Research Service (2026). FoodData Central API Guide. fdc.nal.usda.gov.',
    'Open Food Facts (2025-2026). Database and data-quality documentation. openfoodfacts.org.',
    'Edamam (2026). Food Database and Nutrition API documentation and pricing. edamam.com.',
    'Spike API (2025). Top Nutrition APIs for App Developers 2026. spikeapi.com.',
    'Mozaffarian D et al. (2025). Nutritional priorities to support GLP-1 therapy for obesity. '
    'American Journal of Clinical Nutrition. sciencedirect.com.',
    'Medical Xpress (2026). AI-based monitoring reveals protein deficiencies in people taking '
    'GLP-1 receptor agonists.',
    'Cleveland Clinic (2026). Nutrition and Exercise Throughout Your Menstrual Cycle. '
    'health.clevelandclinic.org.',
    'FLO Living (2026). MyFLO - the official Cycle Syncing app. floliving.com.',
    'NASM (2026). NASM Calorie Calculator; Resting Metabolic Rate: How to Calculate and '
    'Understand Yours. nasm.org.',
    'Garage Gym Reviews (2026); Fortune (2026). Best calorie counter apps, RD-reviewed '
    'comparisons.',
    'Nutrola (2026); NutriScan (2026); Fuel Nutrition (2026). Comparative reviews of calorie '
    'tracking apps 2026.',
]
for s in sources:
    story.append(Paragraph(s, bib_style))
story.append(Spacer(1, 10))
para(story, 'Report prepared for the AI Diet Architect product team as competitive-intelligence '
     'input to architecture and go-to-market planning. Figures should be re-validated before '
     'external publication, as subscription-market estimates revise quarterly.', quote_style)

# ------------------------------------------------------------------
# Build
# ------------------------------------------------------------------
doc = TocDocTemplate(
    OUT, pagesize=A4,
    leftMargin=MARGIN, rightMargin=MARGIN,
    topMargin=MARGIN, bottomMargin=MARGIN,
    title=DOC_TITLE, author='Z.ai', creator='Z.ai',
    subject='Competitive intelligence report on global nutrition apps for AI Diet Architect')
doc.multiBuild(story, onFirstPage=on_page, onLaterPages=on_page)
print('Body PDF built:', OUT)

