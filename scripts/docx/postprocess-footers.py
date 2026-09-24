#!/usr/bin/env python3
"""Post-process the handover docx for WPS/Office compatibility (per toc.md):
1. Remove empty <w:pgNumType/> from the document (cover section).
2. Patch footer PAGE fields with explicit format switches:
   - footer referenced by the front-matter section (first footerReference) -> ROMAN
   - footer referenced by the body section (second footerReference)       -> arabic
"""
import zipfile, shutil, re, sys, os

DOC = "/home/z/my-project/download/AI_Diet_Architect_Handover_Master_Plan.docx"
TMP = DOC + ".tmp"

with zipfile.ZipFile(DOC, "r") as z:
    names = z.namelist()
    files = {n: z.read(n) for n in names}

doc = files["word/document.xml"].decode("utf-8")

# 1. strip empty pgNumType
doc_new = doc.replace("<w:pgNumType/>", "")

# 2. footerReference order in document.xml: first = front matter, second = body
refs = re.findall(r'<w:footerReference[^>]*r:id="(rId\d+)"', doc_new)
rels = files["word/_rels/document.xml.rels"].decode("utf-8")
id2target = dict(re.findall(r'Id="(rId\d+)"[^>]*Target="([^"]+)"', rels))
footer_files = [id2target[r].split("/")[-1] for r in refs if r in id2target]
print("footer refs in order:", list(zip(refs, footer_files)))

def patch_footer(xml_text, fmt):
    return re.sub(
        r'(<w:instrText[^>]*>)\s*PAGE\s*(</w:instrText>)',
        r'\g<1> PAGE \\* ' + fmt + r' \\* MERGEFORMAT \g<2>',
        xml_text,
    )

formats = ["ROMAN", "arabic"]
for i, fname in enumerate(footer_files[:2]):
    key = "word/" + fname
    if key in files:
        xml = files[key].decode("utf-8")
        patched = patch_footer(xml, formats[i])
        if patched != xml:
            files[key] = patched.encode("utf-8")
            print(f"patched {fname} -> {formats[i]}")
        else:
            print(f"warning: no bare PAGE field found in {fname}")

if doc_new != doc:
    print("removed empty pgNumType")
files["word/document.xml"] = doc_new.encode("utf-8")

with zipfile.ZipFile(TMP, "w", zipfile.ZIP_DEFLATED) as z:
    for n, data in files.items():
        z.writestr(n, data)
shutil.move(TMP, DOC)
print("post-process complete:", os.path.getsize(DOC), "bytes")
