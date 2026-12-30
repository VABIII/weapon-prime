import gzip
import re
import sys

path = sys.argv[1] if len(sys.argv) > 1 else r"C:\Users\tbeng\AppData\Local\Temp\Catalog.gz"
data = gzip.open(path, "rb").read().decode("utf-8", "replace")

patterns = [
    r"https?://[^<\s\"']+PERCCLI[^<\s\"']+",
    r"FOLDER[0-9]+M/1/PERCCLI[^<\s\"']+",
    r"PERCCLI_7\.3208[^<\s\"']+",
    r"PERCCLI_7\.2616[^<\s\"']+",
]
seen = set()
for pat in patterns:
    for hit in re.findall(pat, data, re.I):
        seen.add(hit)

for hit in sorted(seen):
    print(hit)
print(f"total={len(seen)}", file=sys.stderr)
