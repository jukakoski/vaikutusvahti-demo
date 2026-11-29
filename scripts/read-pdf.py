"""Extract configured local PDF pages into the parent process, without writing an index."""
import json
import sys
from pypdf import PdfReader

pages = []
for doc, path in zip((1, 4), sys.argv[1:]):
    for i, page in enumerate(PdfReader(path).pages, start=1):
        text = (page.extract_text() or "").replace("-\n", "").strip()
        if text:
            pages.append({"doc": doc, "page": i, "text": text})
print(json.dumps(pages))
