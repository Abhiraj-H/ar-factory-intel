# blanks.py report.pdf blanks.json — add a blank before any chapter that starts on an even (back) page.
import json, re, subprocess, sys, os
pdf, f = sys.argv[1:3]
n = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", pdf], capture_output=True, text=True).stdout).group(1))
blanks = json.load(open(f)) if os.path.exists(f) else []
starts = {}
for i in range(1, n + 1):
    t = subprocess.run(["pdftotext", "-f", str(i), "-l", str(i), pdf, "-"], capture_output=True, text=True).stdout
    m = re.search(r"^CHAPTER (\d+)$", t, re.M)
    if m: starts[int(m.group(1))] = i
bad = [c for c, p in sorted(starts.items()) if p % 2 == 0]
print("chapter pdf pages:", starts, "| on back side:", bad)
if bad:
    # Fix only the first one; later pages shift by one, so re-check after rebuilding.
    blanks = sorted(set(blanks) | {bad[0]})
    json.dump(blanks, open(f, "w"))
sys.exit(1 if bad else 0)
