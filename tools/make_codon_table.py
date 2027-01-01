#!/usr/bin/env python3
"""Codon counts and untranslated regions of every protein-coding gene, for the Protein Metrics tab.

  python3 make_codon_table.py human.fa.gz mouse.fa.gz ../data

Both files hold one transcript per gene, chosen by APPRIS from GENCODE, with the coding sequence marked in each header:
  human  https://github.com/CenikLab/TE_model, data/appris_human_v2_selected.fa.gz
  mouse  https://github.com/ribosomeprofiling/references_for_riboflow, transcriptome/mouse/v2/riboflow_annot_and_ref/appris_mouse_v2_selected.fa.gz (GENCODE vM39)
Writes codon_human.js and codon_mouse.js: one line per gene with the lengths and GC content of its parts, upstream AUGs and
reading frames, and the count of each of the 61 codons (stop codons are left out). Coding sequences that do not start with
ATG, are not a multiple of three, or hold a stop inside are left out. Upstream reading frames are AUGs in the 5'UTR with a
stop in frame before the end of the 5'UTR; those without one, out of frame with the gene, count as overlapping.
"""
import base64, gzip, os, re, sys

BASES = 'TCAG'
CODONS = [a + b + c for a in BASES for b in BASES for c in BASES]
STOP = {'TAA', 'TAG', 'TGA'}
SENSE = [c for c in CODONS if c not in STOP]

def records(path):
    name, seq = None, []
    with gzip.open(path, 'rt') as h:
        for l in h:
            if l[0] == '>':
                if name: yield name, ''.join(seq).upper()
                name, seq = l[1:].strip(), []
            else: seq.append(l.strip())
    if name: yield name, ''.join(seq).upper()

def gc(s): n = sum(s.count(b) for b in 'ACGT'); return round((s.count('G') + s.count('C')) / n, 4) if n else ''

def gene(head, s):
    f = head.split('|'); part = {m[1]: (int(m[2]) - 1, int(m[3])) for m in re.finditer(r'(UTR5|CDS|UTR3):(\d+)-(\d+)', head)}
    sym = next(f[i - 1] for i, q in enumerate(f) if i > 4 and q.isdigit())
    if 'CDS' not in part: return sym, None
    a, b = part['CDS']; cds = s[a:b]; u5 = s[:a]; u3 = s[b:]
    if len(cds) % 3 or not cds.startswith('ATG'): return sym, None
    T = [cds[i:i + 3] for i in range(0, len(cds), 3)]
    if T[-1] in STOP: T.pop()
    if not T or any(t in STOP for t in T): return sym, None
    n = dict.fromkeys(SENSE, 0)
    for t in T:
        if t in n: n[t] += 1
    up = [m.start() for m in re.finditer('(?=ATG)', u5)]; own = over = 0
    for p in up:
        if any(u5[q:q + 3] in STOP for q in range(p + 3, len(u5) - 2, 3)): own += 1
        elif (len(u5) - p) % 3: over += 1
    third = ''.join(t[2] for t in T[1:]) if len(T) > 30 else ''      # without the start codon
    return sym, [len(u5), len(cds), len(u3), gc(u5), gc(cds), gc(u3), gc(third), *([len(up), own, over] if u5 else ['', '', '']), *n.values()]

if __name__ == '__main__':
    out = sys.argv[3]
    for sp, path in (('human', sys.argv[1]), ('mouse', sys.argv[2])):
        G, bad = {}, 0
        for head, s in records(path):
            g, v = gene(head, s)
            if v is None: bad += 1; continue
            if g not in G or v[1] > G[g][1]: G[g] = v      # two genes with one symbol: the longer coding sequence
        L = [g + '\t' + '\t'.join(re.sub(r'^0\.', '.', str(x)) for x in v) for g, v in sorted(G.items())]
        t = base64.b64encode(gzip.compress('\n'.join(L).encode(), 9, mtime=0)).decode()
        with open(os.path.join(out, f'codon_{sp}.js'), 'w') as h:
            h.write(f"// Codon counts and untranslated regions of {len(G):,} {sp} genes, from the APPRIS transcripts of GENCODE. Made by tools/make_codon_table.py\nEASY.codons('{sp}', '{t}');\n")
        print(sp, len(G), 'genes,', bad, 'left out,', round(len(t) / 1e6, 1), 'MB')
