// Ribo-seq with matched RNA-seq: tells the two assays apart by name, pairs their samples, and sorts genes into the classes of deltaTE (Chothani et al. 2019, PMID 31763789).
const Ribo = (() => {
  const norm = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  // "ribo" alone counts, but not in ribo-zero, ribo-minus or ribo-depleted, which are RNA-seq
  const RIBO = /\b(?:ribo ?seq|ribo(?! ?(?:zero|minus|deplet|free|green|off|rna|nucle))|ribosom(?:e|al) ?(?:profil|footprint|protect)[a-z]*|rpfs?|footprints?)\d*\b/, RNA = /\b(?:(?:m|total ?|poly ?a ?|bulk ?)?rna(?: ?seq)?|input|transcriptomics?|transcriptome)\d*\b/, all = r => new RegExp(r.source, 'g');
  const kind = s => { const t = norm(s); return RIBO.test(t) ? 'ribo' : RNA.test(t) ? 'rna' : ''; };
  // the column that says which assay each sample is: both must be there, at least twice. A column with few values is preferred to titles
  function find(meta, samples = []) { let best = null; for (const [col, v] of [...Object.entries(meta), ['', samples]]) { const calls = v.map(kind), n = k => calls.filter(c => c === k).length, a = n('ribo'), b = n('rna'); if (a < 2 || b < 2 || a + b < v.length * .8) continue; const vals = new Set(v.filter(Boolean)).size; if (!best || vals < best.vals) best = { col, calls, vals }; } return best; }
  // "RPF1" keeps its 1, which is the replicate
  const digits = m => ` ${/\d*$/.exec(m)[0]} `;
  // sample names without the words for the assay, for pairing "WT_1_ribo" with "WT_1_RNA"
  const bare = s => norm(s).replace(all(RIBO), digits).replace(all(RNA), digits).replace(/\b(?:seq|counts?|reads?|rep|replicate|bam|sorted)(?=\d|\b)/g, ' ').replace(/ +/g, '');
  // each name of list -> index of its partner in base, or -1. A bare name that is not unique pairs with nobody
  function pair(list, base) { const at = new Map(); base.forEach((s, i) => { const k = bare(s); at.set(k, at.has(k) ? -1 : i); }); const used = new Set(); return list.map(s => { const i = base.indexOf(s), j = i >= 0 ? i : at.get(bare(s)) ?? -1; if (j < 0 || used.has(j)) return -1; used.add(j); return j; }); }
  const CLASSES = [['forwarded', 'Forwarded', 'RNA and ribosomes change together, and translation efficiency does not'], ['exclusive', 'Exclusive', 'ribosomes and translation efficiency change, and RNA does not'], ['intensified', 'Intensified', 'all change, and translation efficiency goes the same way as RNA'], ['buffered', 'Buffered', 'translation efficiency goes against the change in RNA'], ['one', 'One test only', 'a single one of the three tests passes, which is not enough to choose a class'], ['', 'No change', 'no test passes']];
  // te, ribo, rna: { lfc, p } of each gene; a missing P value leaves the gene without a class, as in the authors' script
  function classify(te, ribo, rna, cut) { return Array.from(te.lfc, (v, i) => { const P = [te.p[i], ribo.p[i], rna.p[i]]; if (P.some(p => p == null || isNaN(p))) return ''; const [t, r, m] = P.map(p => p < cut); return !t ? r && m ? 'forwarded' : r || m ? 'one' : '' : !m ? r ? 'exclusive' : 'one' : !r ? 'buffered' : v * rna.lfc[i] > 0 ? 'intensified' : 'buffered'; }); }
  // design rows for samples s with s.ribo and s.a (0 or 1) and extra columns. limma() tests column 1 minus column 2: the ribosome change minus the RNA change
  const limmaX = S => S.map(s => [+(s.ribo && s.a), +(!s.ribo && s.a), +s.ribo, +!s.ribo, ...s.x]);
  // for DESeq2 the tested coefficient comes last: the interaction of condition and assay
  const countX = S => S.map(s => [1, ...s.x, +s.a, +s.ribo, +(s.a && s.ribo)]);
  return { kind, find, bare, pair, CLASSES, NAME: Object.fromEntries(CLASSES.map(c => [c[0], c[1]])), classify, limmaX, countX };
})();
