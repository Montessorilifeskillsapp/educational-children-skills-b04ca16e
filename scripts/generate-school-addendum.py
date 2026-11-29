"""Prebuild the public English review PDF; no browser PDF dependency is shipped."""
from pathlib import Path
import subprocess
from html import escape
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'src/content/legal/schoolPrivacyAddendum.md'
OUTPUT = ROOT / 'public/downloads/School_Student_Data_Privacy_Addendum_Draft.pdf'

for name, query in [('LegalSans', 'DejaVu Sans'), ('LegalSansBold', 'DejaVu Sans:bold')]:
    font = subprocess.check_output(['fc-match', '-f', '%{file}', query], text=True).strip()
    pdfmetrics.registerFont(TTFont(name, font))
styles = getSampleStyleSheet()
for key in ['Normal', 'Title', 'Heading2']:
    styles[key].fontName = 'LegalSansBold' if key != 'Normal' else 'LegalSans'
styles['Normal'].fontSize = 9
styles['Normal'].leading = 13
styles['Normal'].spaceAfter = 8
styles['Heading2'].fontSize = 11
styles['Heading2'].leading = 15
styles['Heading2'].spaceBefore = 10
styles['Heading2'].spaceAfter = 6
styles['Title'].fontSize = 20
styles['Title'].leading = 25

def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont('LegalSans', 8)
    canvas.drawString(42, 26, 'REVIEW DRAFT • Not signed / not effective • November 29, 2026')
    canvas.drawRightString(A4[0] - 42, 26, str(doc.page))
    canvas.restoreState()

content = []
for block in SOURCE.read_text().strip().split('\n\n'):
    if block.startswith('# '):
        content.append(Paragraph(escape(block[2:]), styles['Title']))
        content.append(Spacer(1, 10))
    elif block.startswith('## '):
        content.append(Paragraph(escape(block[3:]), styles['Heading2']))
    else:
        content.append(Paragraph(escape(block).replace('\n', '<br/>'), styles['Normal']))
OUTPUT.parent.mkdir(parents=True, exist_ok=True)
SimpleDocTemplate(str(OUTPUT), pagesize=A4, leftMargin=42, rightMargin=42,
                  topMargin=40, bottomMargin=48, title='School Student Data Privacy Addendum — Review Draft',
                  author='Montessori Life Skills').build(content, onFirstPage=footer, onLaterPages=footer)
print(OUTPUT.relative_to(ROOT))