#!/usr/bin/env python3
"""Builds data/uniprot_<species>.js, the table EASY-highlite uses to turn UniProt accessions into gene symbols.

Two kinds of UniProt file work, both from
https://ftp.uniprot.org/pub/databases/uniprot/current_release/knowledgebase/idmapping/by_organism/

  MOUSE_10090_idmapping.dat.gz           holds gene names, nothing else is needed:
      python3 tools/make_uniprot_table.py mouse MOUSE_10090_idmapping.dat.gz

  HUMAN_9606_idmapping_selected.tab.gz   holds Ensembl and Entrez gene IDs but no gene names, so it needs a
                                         tab-separated table with the columns ensgene, entrez, symbol:
      python3 tools/make_uniprot_table.py human HUMAN_9606_idmapping_selected.tab.gz genes.tsv

Keep the UniProt files themselves out of the repository: they are large and the page does not read them.
UniProt data are licensed CC BY 4.0. Please cite UniProt (PMID 39552041).
"""
import base64, collections, datetime, gzip, os, re, sys

def written(path):  # the time stored inside a .gz file is when UniProt made it; copying does not change it
    with open(path, 'rb') as f: h = f.read(8)
    t = int.from_bytes(h[4:8], 'little') if h[:2] == b'\x1f\x8b' else 0
    return t or os.path.getmtime(path)

def main():
    if len(sys.argv) < 3 or sys.argv[1] not in ("human", "mouse"): sys.exit(__doc__)
    species, path = sys.argv[1:3]; op = gzip.open if path.endswith(".gz") else open
    sym, rows, how = {}, 0, collections.Counter(); good = re.compile(r"^[A-Za-z][A-Za-z0-9.@_-]*$")
    if "selected" in os.path.basename(path):
        if len(sys.argv) < 4: sys.exit("This file has no gene names. Give a table with ensgene, entrez and symbol as well, or use the idmapping.dat.gz file.")
        ens, ent = {}, {}
        with open(sys.argv[3]) as f:
            h = f.readline().rstrip("\n").split("\t"); a, b, c = (h.index(k) for k in ("ensgene", "entrez", "symbol"))
            for l in f:
                r = l.rstrip("\n").split("\t"); s = r[c]
                if not good.match(s) or s in ("NA", "NULL"): continue
                ens.setdefault(r[a], s)
                if r[b] not in ("", "NA"): ent.setdefault(r[b], []).append(s)
        with op(path, "rt") as f:
            for l in f:
                r = l.rstrip("\n").split("\t"); rows += 1; acc, e, g = r[0], r[2], r[18]
                E = [ens[q] for q in (v.split(".")[0] for v in g.split("; ")) if q in ens]; N = [s for q in e.split("; ") if q in ent for s in ent[q]]
                both = [s for s in E if s in N]; pick = both or E or N   # where the two disagree, a name both support wins, then Ensembl
                if pick: sym[acc] = pick[0]; how["both" if both else "Ensembl" if E else "Entrez"] += 1
    else:
        with op(path, "rt") as f:
            seen = set()
            for l in f:
                acc, k, v = l.rstrip("\n").split("\t")[:3]
                if "-" in acc: continue
                if acc not in seen: seen.add(acc); rows += 1
                if k == "Gene_Name" and acc not in sym and good.match(v): sym[acc] = v; how["Gene_Name"] += 1
    by = collections.defaultdict(list)
    for a, s in sym.items(): by[s].append(a)
    text = "\n".join(s + " " + " ".join(sorted(v)) for s, v in sorted(by.items())); day = datetime.date.fromtimestamp(written(path)).isoformat()
    out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", f"uniprot_{species}.js"); os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w") as f:
        f.write(f"// UniProt accessions and their gene symbols, {species}: {len(sym):,} accessions of {len(by):,} genes. Made by tools/make_uniprot_table.py from {os.path.basename(path)}, file date {day}.\n"
                "// UniProt data are licensed CC BY 4.0, https://www.uniprot.org/help/license, not under the license of the code. Cite: UniProt Consortium (2025) Nucleic Acids Res 53:D609-D617, PMID 39552041.\n"
                f"// Changes made: only the accession and one gene symbol are kept.\n")
        f.write(f'EASY.uniprot("{species}","{day}","{base64.b64encode(gzip.compress(text.encode(), 9, mtime=0)).decode()}");\n')
    print(f"{out}: {len(sym):,} of {rows:,} accessions have a symbol, {len(by):,} genes, {os.path.getsize(out) / 1e6:.1f} MB", dict(how))

main()
