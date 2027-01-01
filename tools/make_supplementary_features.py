#!/usr/bin/env python3
"""Packs the supplementary gene features for EASY-Highlite.

  python3 make_supplementary_features.py gene_features.csv data_dictionary.csv ../data

gene_features.csv and data_dictionary.csv come from build_gene_features.py (one row per human protein-coding gene).
Readable names and scales are in supplementary_names.tsv, checked papers in supplementary_references.tsv.
Writes genefeat_more_list.js (what each feature is, its source, papers and license) and genefeat_more.js (the values).
Values are keyed by gene symbol and kept to 4 significant digits. Genes without a symbol are left out. Where two genes
share a symbol, the one annotated as protein coding with more values is kept.
"""
import base64, csv, gzip, json, os, sys

table, dictionary, out = sys.argv[1:4]
here = os.path.dirname(os.path.abspath(__file__))
tsv = lambda f: list(csv.DictReader(open(os.path.join(here, f), encoding='utf-8'), delimiter='\t'))
names = {r['column']: r for r in tsv('supplementary_names.tsv')}
papers = tsv('supplementary_references.tsv')
at = {r['doi'].lower(): i for i, r in enumerate(papers)}
rows = list(csv.DictReader(open(table, encoding='utf-8')))
meta = [r for r in csv.DictReader(open(dictionary, encoding='utf-8')) if r['in_table'] == 'yes' and r['column'] in names]
assert {r['column'] for r in meta} == set(names), set(names) ^ {r['column'] for r in meta}

best = {}
for r in rows:
    g = r['gene_symbol']
    if not g: continue
    score = (r['gene_set_status'] == 'protein_coding', sum(r[c] != '' for c in names))
    if g not in best or score > best[g][0]: best[g] = (score, r)
genes = sorted(best)

def short(v):
    if v == '': return ''
    x = float(v)
    s = f'{x:.4g}' if abs(x) < 1e4 or x != int(x) else str(int(float(f'{x:.4g}')))
    s = s.replace('e-0', 'e-').replace('e+0', 'e')
    return s[1:] if s.startswith('0.') else '-' + s[2:] if s.startswith('-0.') else s

CATS = ['Gene structure', 'Sequence composition', 'Genomic context', 'Evolution and constraint', 'Regulation', 'Expression', 'Protein', 'Network and function', 'Disease and translation']
NATURAL = ['chr%s' % c for c in [*range(1, 23), 'X', 'Y', 'M']]
LABEL = {'Cellular_organisms': 'All cells', 'Euk_Archaea': 'Euk + Archaea', 'Euk+Bac': 'Euk + Bacteria', 'Eukaryota': 'Eukaryotes', 'Opisthokonta': 'Opisthokonts', 'Eumetazoa': 'Animals', 'Vertebrata': 'Vertebrates', 'Mammalia': 'Mammals'}
L, V = [], []
for r in sorted(meta, key=lambda r: CATS.index(r['category'] if r['category'] in CATS else 'Genomic context')):
    c, n = r['column'], names[r['column']]
    f = {'id': c, 'name': n['name'], 'cat': r['category'] if r['category'] in CATS else 'Genomic context', 'unit': r['unit'], 'desc': r['description'], 'src': r['source_version'] or r['primary_source'], 'lic': r['license'], 'refs': [at[q.strip().lower()] for q in r['doi'].split(';') if q.strip()]}
    v = [best[g][1][c] for g in genes]
    if n['scale'] == 'log': f['log'] = 1
    if n['scale'].startswith('order:') or n['scale'] == 'text':
        lv = n['scale'][6:].split(',') if n['scale'] != 'text' else NATURAL if c == 'chrom' else sorted({q for q in v if q})
        assert {q for q in v if q} <= set(lv), c
        f['levels'] = [LABEL.get(q, q) for q in lv]; f['kind'] = 'text' if n['scale'] == 'text' else 'order'
        v = [str(lv.index(q)) if q else '' for q in v]
    else: v = [short(q) for q in v]
    f['n'] = sum(q != '' for q in v)
    L.append(f); V.append('\t'.join(v))

pack = lambda t: base64.b64encode(gzip.compress(t.encode(), 9, mtime=0)).decode()
with open(os.path.join(out, 'genefeat_more_list.js'), 'w', encoding='utf-8') as h:
    h.write('// Supplementary gene features: names, sources, papers and licenses. Made by tools/make_supplementary_features.py\nEASY.genefeatList(' + json.dumps({'features': L, 'papers': papers}, ensure_ascii=False, separators=(',', ':')) + ');\n')
with open(os.path.join(out, 'genefeat_more.js'), 'w', encoding='utf-8') as h:
    h.write('// Supplementary gene features of human protein-coding genes; sources and licenses are in genefeat_more_list.js. Made by tools/make_supplementary_features.py\nEASY.genefeatMore("' + pack('\n'.join(['\t'.join(genes), *V])) + '");\n')
print(len(genes), 'genes,', len(L), 'features,', {c: sum(f['cat'] == c for f in L) for c in CATS})
