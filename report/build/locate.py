# locate.py report.pdf lists.json pages.json — find the page of every contents/list entry.
import json, re, subprocess, sys
pdf, lists_file, out = sys.argv[1:4]
n = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", pdf], capture_output=True, text=True).stdout).group(1))
pages = [subprocess.run(["pdftotext", "-f", str(i), "-l", str(i), pdf, "-"], capture_output=True, text=True).stdout for i in range(1, n + 1)]
norm = lambda t: re.sub(r"\s+", " ", t).strip()
lines = [[norm(l) for l in p.splitlines() if l.strip()] for p in pages]
def first(pred, start=0):
    for i in range(start, n):
        if any(pred(l) for l in lines[i]): return i
    return None
roman = ["I","II","III","IV","V","VI","VII","VIII","IX","X"]
ack = first(lambda l: l == "ACKNOWLEDGEMENT")
lof = first(lambda l: l == "LIST OF FIGURES", ack + 1)
lot = first(lambda l: l == "LIST OF TABLES", lof + 1)
loa = first(lambda l: l == "LIST OF ABBREVIATIONS", lot + 1)
contents = first(lambda l: l == "CONTENTS", loa + 1)
res = {"roman:lof": roman[lof - ack], "roman:lot": roman[lot - ack], "roman:loa": roman[loa - ack]}
abstract = first(lambda l: l == "Abstract", contents + 1)
res["abstract"] = abstract - contents + 1
L = json.load(open(lists_file))
missing = []
for x in L["toc"] + L["lof"] + L["lot"]:
    k = x["key"]
    if k.startswith("ch:"):
        num = k[3:]; pred = lambda l, num=num: l == f"CHAPTER {num}"
    elif k.startswith("sec:"):
        num = k[4:]; head = norm(x["title"]).upper()[:14]; pred = lambda l, num=num, head=head: l.startswith(f"{num} {head}")
    elif k.startswith("app:"):
        pred = lambda l, a=k[4:]: l.startswith(f"APPENDIX {a}:")
    elif k.startswith("fig:"):
        pred = lambda l, num=k[4:]: l.startswith(f"Fig. {num}:")
    else:
        pred = lambda l, num=k[4:]: l.startswith(f"Table {num}:")
    p = first(pred, abstract)
    if p is None: missing.append(k); continue
    res[k] = p - contents + 1
json.dump(res, open(out, "w"), indent=1)
print("front pages before contents:", contents, "| last numbered page:", n - contents, "| missing:", missing)
