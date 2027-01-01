#!/usr/bin/env python3
"""Measured protein degradation, for the Protein Metrics tab.

  python3 make_degradation_table.py Savitski_halflives.csv zecha2018.csv measurements.csv ../data

  Savitski_halflives.csv  half-lives published by Mathieson et al. 2018 (PMID 29449567, CC BY 4.0), as deposited in https://zenodo.org/records/14827610 (CC BY 4.0)
  zecha2018.csv           Zecha et al. 2018 (PMID 29414762), and
  measurements.csv        Li et al. 2021 (PMID 34626566), both as curated in https://github.com/EdwardWang01/Protein-Half-life-webpage
Half-lives become rates: percent of the protein broken down per hour = 100 * ln(2) / half-life. Two replicates are averaged as
rates. A protein published with an endless half-life gets a rate of 0. Values of different studies are never averaged.
Li et al. blocked protein synthesis for 8 hours. They give a half-life only to proteins that fell enough, so a missing half-life
does not mean unknown. Here every quantified protein is used: how much was left after 8 hours, and whether any cell line called it short-lived.
"""
import base64, collections, csv, gzip, math, os, statistics as st, sys

F = [('deg_bcell', 'Bcells'), ('deg_nk', 'NK cells'), ('deg_mono', 'Monocytes'), ('deg_hep', 'Hepatocytes'), ('deg_neuron', 'Mouse Neurons')]
COL = [f for f, _ in F] + ['deg_hela', 'left_8h', 'short_lived']
def rate(v):
    try: h = float(v)
    except ValueError: return None
    return None if h != h or h <= 0 else 0.0 if math.isinf(h) else 100 * math.log(2) / h

def tables(mathieson, zecha, li):
    T = collections.defaultdict(dict)
    for r in csv.DictReader(open(mathieson, encoding='utf-8-sig')):
        g = r['gene_name'].split(';')[0].strip().upper()
        for c, name in F:
            v = [q for q in (rate(r[k]) for k in r if k.startswith(name) and k.endswith('half_life')) if q is not None]
            if g and v: T[g][c] = st.mean(v)
    best = {}
    for r in csv.DictReader(open(zecha)):      # one protein group per gene: the one with the most peptides
        v, g = rate(r['hl']), r['gene'].strip().upper()
        if g and v is not None and 'c' not in r['flags'] and int(r['npep'] or 0) > best.get(g, (-1,))[0]: best[g] = (int(r['npep'] or 0), v)
    for g, (_, v) in best.items(): T[g]['deg_hela'] = v
    L = collections.defaultdict(lambda: collections.defaultdict(list))
    for r in csv.DictReader(open(li)):         # canonical protein, not its isoforms
        if r['gene'].strip() and '-' not in r['acc']: L[r['gene'].strip().upper()][r['line']].append(r)
    for g, lines in L.items():
        R = [max(v, key=lambda r: int(r['npep'] or 0)) for v in lines.values()]
        left = [100 * float(r['rem8']) for r in R if r['rem8']]
        if left: T[g]['left_8h'] = st.median(left)
        T[g]['short_lived'] = int(any(r['sl'] == '1' for r in R))
    return T

if __name__ == '__main__':
    T = tables(*sys.argv[1:4]); short = lambda v: '' if v is None else str(v) if isinstance(v, int) else f'{v:.3g}'.replace('0.', '.', 1) if 0 < v < 1 else f'{v:.3g}' if v < 100 else f'{v:.0f}'
    t = '\n'.join(g + '\t' + '\t'.join(short(v.get(c)) for c in COL) for g, v in sorted(T.items()))
    n = {c: sum(c in v for v in T.values()) for c in COL}
    with open(os.path.join(sys.argv[4], 'degrade.js'), 'w') as h:
        h.write('// Protein degradation measured by Mathieson et al. 2018 (PMID 29449567), Zecha et al. 2018 (PMID 29414762) and Li et al. 2021 (PMID 34626566). Made by tools/make_degradation_table.py\n'
                f"EASY.degrade('{base64.b64encode(gzip.compress(t.encode(), 9, mtime=0)).decode()}');\n")
    print(len(T), 'genes', n)
