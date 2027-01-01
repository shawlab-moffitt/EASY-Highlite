"""Builds the tables behind the Gene features tab: data/genefeat_human.js, data/genefeat_mouse.js and data/depmap_lineage.js.

    pip install pandas pyarrow igraph
    python3 tools/make_gene_features.py DOWNLOADS

DOWNLOADS is a folder for the source files (about 2.5 GB). Files already there are not fetched again.

Sources
  Human transcripts  Ensembl 113 (GRCh38), read from the cdot 0.2.36 release. One transcript per gene: Ensembl's canonical one, MANE Select for nearly all coding genes.
  Mouse transcripts  Ensembl 96 (GRCm38), the GTF in the Pachter lab's kallisto index release. That release has no canonical flag, so one transcript is picked by this rule:
                     protein coding, then CCDS, then GENCODE basic, then with at least 60 untranslated bases, then longest coding sequence, then best transcript support level,
                     then longest transcript. Tried on the human genes, this gives the canonical transcript for 80% of them, and the values agree well (Spearman
                     correlation 0.996 for exons, 0.989 for the length before splicing, 0.956 after).
  Knockout           DepMap Public 24Q4 Chronos gene effect (CC BY 4.0), from the Parquet files of the DepMap-Explorer release data-24Q4-v2.
  Network            STRING v11 (CC BY 4.0), as filtered and named for the JUMPn program. Only centralities are stored here, not the links.
"""
import base64, collections, gzip, json, os, re, sys, tarfile, urllib.request
import igraph as ig, numpy as np, pandas as pd, pyarrow.parquet as pq

GH = 'https://github.com/'
SRC = {
    'human.json.gz': GH + 'SACGF/cdot/releases/download/data_v0.2.36/cdot-0.2.36.Homo_sapiens_GRCh38_Ensembl_113.gtf.json.gz',
    'mouse.tar.gz': GH + 'pachterlab/kallisto-transcriptome-indices/releases/download/ensembl-96/mus_musculus.tar.gz',
    'crispr.parquet': GH + 'codedbyusef/DepMap-Explorer/releases/download/data-24Q4-v2/crispr.parquet',
    'meta.parquet': GH + 'codedbyusef/DepMap-Explorer/releases/download/data-24Q4-v2/meta.parquet',
    'STRING_v11_human_v1.0.sif': 'https://raw.githubusercontent.com/VanderwallDavid/JUMPn_1.0.0/HEAD/execution/JUMPn_Helpers/database_dependencies/STRING_v11_human_v1.0.sif',
    'STRING_v11_mouse_v1.0.sif': 'https://raw.githubusercontent.com/VanderwallDavid/JUMPn_1.0.0/HEAD/execution/JUMPn_Helpers/database_dependencies/STRING_v11_mouse_v1.0.sif',
}
COLS = ['sym', 'tx', 'exons', 'post', 'pre', 'cds', 'canon', 'mane', 'coding', 'basic', 'ccds', 'tsl']
level = lambda v: int(str(v)[0]) if str(v or '')[:1].isdigit() else 9


def fetch(d):
    os.makedirs(d, exist_ok=True)
    for f, u in SRC.items():
        p = os.path.join(d, f)
        if not os.path.exists(p):
            print('downloading', f)
            urllib.request.urlretrieve(u, p + '.part'); os.replace(p + '.part', p)


def human(d):
    j = json.load(gzip.open(f'{d}/human.json.gz')); rows = []
    for tid, t in j['transcripts'].items():
        b, s = t['genome_builds'].get('GRCh38'), t.get('gene_name')
        if not b or not s or s.startswith('ENSG') or not b['contig'].startswith('NC_0000'): continue
        ex, tag = b['exons'], b.get('tag') or ''
        rows.append((s, tid, len(ex), sum(e[1] - e[0] for e in ex), max(e[1] for e in ex) - min(e[0] for e in ex), (t.get('stop_codon') or 0) - (t.get('start_codon') or 0),
                     'Ensembl_canonical' in tag, 'MANE_Select' in tag, 'protein_coding' in t['biotype'], 'gencode_basic' in tag, 'CCDS' in tag, level(b.get('transcript_support_level'))))
    T = pd.DataFrame(rows, columns=COLS)
    T = T[T.canon].sort_values(['coding', 'mane', 'cds', 'post', 'tx'], ascending=[False, False, False, False, True]).drop_duplicates('sym').set_index('sym')
    # earlier names of a gene that no gene has now and that point to one gene only
    old = collections.defaultdict(set)
    for g in j['genes'].values():
        s = g.get('gene_symbol')
        if s in T.index and T.coding[s]:
            for a in re.split(r',\s*', g.get('aliases') or ''):
                if a and a not in T.index and re.fullmatch(r'[\w.-]+', a): old[a].add(s)
    return T, {a: next(iter(s)) for a, s in old.items() if len(s) == 1}


def mouse(d):
    T, rx = {}, re.compile(r'(\w+) "([^"]*)"')
    with tarfile.open(f'{d}/mouse.tar.gz') as z:
        for m in z:
            if not m.name.endswith('.gtf'): continue
            for l in z.extractfile(m):
                p = l.decode().rstrip('\n').split('\t')
                if len(p) < 9 or p[2] not in ('transcript', 'exon', 'CDS') or not re.fullmatch(r'\d+|X|Y|MT', p[0]): continue
                a = rx.findall(p[8]); k = dict(a); t = k['transcript_id']
                if t not in T:
                    tags = {v for n, v in a if n == 'tag'}
                    T[t] = [k.get('gene_name'), t, 0, 0, 0, 0, False, False, k.get('transcript_biotype') == 'protein_coding', 'basic' in tags, 'CCDS' in tags, level(k.get('transcript_support_level'))]
                q, n = T[t], int(p[4]) - int(p[3]) + 1
                if p[2] == 'exon': q[2] += 1; q[3] += n
                elif p[2] == 'CDS': q[5] += n
                else: q[4] = n
            break
    T = pd.DataFrame(list(T.values()), columns=COLS)
    T['utr'] = T.post - T.cds >= 60
    return T[T.sym.notna()].sort_values(['coding', 'ccds', 'basic', 'utr', 'cds', 'tsl', 'post', 'tx'], ascending=[False, False, False, False, False, True, False, True]).drop_duplicates('sym').set_index('sym')


def network(d, sp, rename):
    e = pd.read_csv(f'{d}/STRING_v11_{sp}_v1.0.sif', sep=r'\s+', skiprows=1, header=None, names=['a', 'c', 'b'], dtype=str, keep_default_na=False, na_values=[])
    G = ig.Graph.TupleList(zip(e.a.map(rename), e.b.map(rename)), directed=False).simplify(); g = G.connected_components().giant(); n = g.vcount()
    N = pd.DataFrame({'degree': G.degree()}, index=G.vs['name'])
    C = pd.DataFrame({'between': np.array(g.betweenness()) / ((n - 1) * (n - 2) / 2), 'eigen': g.eigenvector_centrality()}, index=g.vs['name'])
    print(sp, 'network:', G.vcount(), 'genes,', G.ecount(), 'links; largest connected part', n)
    return N.join(C)


def depmap(d, rename):
    c, m = pq.read_table(f'{d}/crispr.parquet').to_pandas(), pq.read_table(f'{d}/meta.parquet').to_pandas()
    c['gene'] = c.gene_name.map(rename); lin = c.depmap_id.map(m.set_index('depmap_id').lineage); n = c.groupby(lin).depmap_id.nunique()
    A = pd.DataFrame({'kill': -c.groupby('gene').dependency.mean(), 'share': (c.dependency <= -.5).groupby(c.gene).mean()})
    keep = n[n >= 15].sort_values(ascending=False); W = -c[lin.isin(keep.index)].pivot_table(index='gene', columns=lin, values='dependency', aggfunc='mean')
    print('DepMap:', len(A), 'genes,', c.depmap_id.nunique(), 'cell lines,', len(keep), 'cancer types with at least 15')
    return A, W[keep.index], keep


num = lambda v, k: '' if v != v else k(v)
pack = lambda t: base64.b64encode(gzip.compress(t.encode(), 9, mtime=0)).decode()


def write(sp, T, A, N, old, note):
    F = T[['coding', 'exons', 'post', 'pre']].join(N, how='outer'); F = F.join(A, how='outer') if A is not None else F.assign(kill=np.nan, share=np.nan)
    i = lambda v: str(int(round(v)))
    L = ['\t'.join([g, num(r.coding, lambda v: '1' if v else '0') if pd.notna(r.coding) else '', num(r.exons, i), num(r.post, i), num(r.pre, i), num(r.kill, lambda v: f'{v:.3f}'), num(r.share, lambda v: f'{v:.3f}'.rstrip('0').rstrip('.')), num(r.degree, i), num(r.between, lambda v: f'{v:.3g}'), num(r.eigen, lambda v: f'{v:.3g}')]) for g, r in zip(F.index, F.itertuples(index=False)) if re.fullmatch(r'\S+', str(g))]
    with open(f'data/genefeat_{sp}.js', 'w') as o: o.write(f'// {note}\nEASY.genefeat("{sp}", "{pack(chr(10).join(L))}", "{pack(chr(10).join(a + chr(9) + s for a, s in sorted(old.items())))}");\n')
    print(sp, len(L), 'genes', {c: int(F[c].notna().sum()) for c in ('exons', 'kill', 'degree')}, os.path.getsize(f'data/genefeat_{sp}.js') // 1000, 'kB')


if __name__ == '__main__':
    d = sys.argv[1]; fetch(d); os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    H, old = human(d); M = mouse(d); new = lambda g: old.get(g, g) if g not in H.index else g
    A, W, n = depmap(d, new)
    write('human', H, A, network(d, 'human', new), old, 'Human gene features: Ensembl 113 canonical transcripts; DepMap Public 24Q4 (CC BY 4.0); centrality in STRING v11 (CC BY 4.0) as filtered for JUMPn. Made by tools/make_gene_features.py')
    write('mouse', M, None, network(d, 'mouse', lambda g: g), {}, 'Mouse gene features: one Ensembl 96 transcript per gene; centrality in STRING v11 (CC BY 4.0) as filtered for JUMPn. Made by tools/make_gene_features.py')
    t = '\n'.join(['\t'.join([''] + [f'{c}|{n[c]}' for c in W.columns])] + ['\t'.join([g] + [num(v, lambda q: str(int(round(q * 100)))) for v in r]) for g, r in zip(W.index, W.values)])
    with open('data/depmap_lineage.js', 'w') as o: o.write(f'// Mean loss of fitness on knockout in each cancer type (minus the Chronos gene effect, times 100), DepMap Public 24Q4, CC BY 4.0. Made by tools/make_gene_features.py\nEASY.lineage("{pack(t)}");\n')
    print('cancer types', W.shape, os.path.getsize('data/depmap_lineage.js') // 1000, 'kB')
