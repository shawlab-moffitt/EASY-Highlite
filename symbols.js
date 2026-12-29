// Turns gene identifiers into gene symbols. Runs on every data set that is loaded, whatever its source.
// Order: a symbol inside the ID itself, GENCODE for Ensembl genes, the array's GEO table for probes, then MyGene.info for the rest.
const Symbols = (() => {
  const ENS = /ENS(?:MUS|RNO)?([GTP])\d{6,}/, REF = /(?:^|[^A-Za-z])([NX][MR]_\d+)/, UNI = /^(?:[OPQ]\d[A-Z0-9]{3}\d|[A-NR-Z]\d(?:[A-Z][A-Z0-9]{2}\d){1,2})(?:-\d+)?$/;
  // one identifier -> [kind, clean ID], or null when it is not a known type
  const id = v => { let m; if (m = ENS.exec(v)) return [m[1] === 'G' ? 'gene' : 'ens', m[0]]; if (m = REF.exec(v)) return ['ref', m[1]]; if (m = /^(?:GeneID:|LOC)?(\d+)(?:_at)?$/i.exec(v)) return ['num', m[1]]; if (UNI.test(v)) return ['uni', v.replace(/-\d+$/, '')]; return null; };
  const ok = s => s && /^[A-Za-z][A-Za-z0-9.@_-]*$/.test(s) && !/^(NA|NULL|NONE|control|unknown)$/i.test(s) ? s : '';
  // "ENSG00000141510.17_TP53", "TP53|7157", "TP53 (7157)"
  const inside = v => { let m; if (/^[A-Za-z][\w.-]*\|\d+$/.test(v) || /^[A-Za-z][\w.-]* ?\(\d+\)$/.test(v)) return v.split(/[|( ]/)[0]; if (ENS.test(v) && (m = v.replace(new RegExp(ENS.source + '(?:\\.\\d+)?', 'g'), ' ').split(/[|_:;, ]+/).filter(Boolean)).length) return ok(m.find(q => !/^\d+$/.test(q) && !REF.test(q))); return ''; };
  const share = (a, f) => a.length ? a.filter(f).length / a.length : 0;

  async function gencode(ids, T) { const mouse = /MUS/.test(ids[0]), t = await T.gzText(`https://recount-opendata.s3.amazonaws.com/recount3/release/${mouse ? 'mouse/annotations/gene_sums/mouse.gene_sums.M023' : 'human/annotations/gene_sums/human.gene_sums.G026'}.gtf.gz`), m = new Map(); for (const l of t.split('\n')) { const i = /gene_id "([^".]+)/.exec(l), n = /gene_name "([^"]+)/.exec(l); if (i && n) m.set(i[1], n[1]); } return m; }

  async function mygene(ids, T) { const u = [...new Set(ids)], out = new Map(), B = []; for (let i = 0; i < u.length; i += 1000) B.push(u.slice(i, i + 1000)); let done = 0, fail = 0;
    const one = async b => { for (let k = 0; ; k++) try { const j = await (await T.net('https://mygene.info/v3/query', { method: 'POST', body: new URLSearchParams({ q: b.join(','), scopes: 'ensembl.gene,ensembl.transcript,ensembl.protein,refseq,entrezgene,retired,uniprot', fields: 'symbol', species: 'human,mouse,rat', size: 1 }) })).json(); for (const r of j) if (r.symbol && !out.has(r.query)) out.set(r.query, r.symbol); break; } catch (e) { if (k === 2) { fail++; break; } await new Promise(r => setTimeout(r, 800 * (k + 1))); } T.say(`Finding gene symbols… ${Math.round(++done / B.length * 100)}%`); };
    await Promise.all([0, 1, 2, 3].map(async w => { for (let i = w; i < B.length; i += 4) await one(B[i]); })); if (fail === B.length) throw new Error('offline'); out.fail = fail; return out; }

  // The platform table from GEO, read as a stream because some are very large. Returns probe -> symbol, or probe -> identifier.
  async function platform(gpl, T) { const short = gpl.length > 6 ? gpl.slice(0, -3) : 'GPL';
    try { const t = await T.gzText(`https://ftp.ncbi.nlm.nih.gov/geo/platforms/${short}nnn/${gpl}/annot/${gpl}.annot.gz`), a = t.slice(t.indexOf('!platform_table_begin') + 22).split('\n'), k = a[0].split('\t').indexOf('Gene symbol'), m = new Map(a.slice(1).map(l => l.split('\t')).filter(r => r[k]).map(r => [r[0], r[k].split('///')[0].trim()])); if (m.size > 100) return { m, symbol: true }; } catch { }
    const r = await T.net(`https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=${gpl}&targ=self&form=text&view=data`), rd = r.body.pipeThrough(new TextDecoderStream()).getReader(), m = new Map(); let rest = '', hd = null, pick = null, buf = [], got = 0;
    const first = v => v.split(/\s*\/\/\/\s*|[;,|]\s*|\s+/)[0].trim(), WAYS = [
      { on: /^(gene[ _.]?symbols?|symbols?|ilmn_gene|hgnc[ _]?symbol|gene[ _]?names?|associated gene name|orf|gene)$/i, get: v => { const s = ok(first(v)); return s && !id(s) ? s : ''; }, symbol: true },
      { on: /^gene_?assignment/i, get: v => { for (const p of v.split('///')) { const s = ok((p.split('//')[1] || '').trim()); if (s && !/^OTTHUM/.test(s) && !(id(s) && id(s)[0] !== 'uni')) return s; } return ''; }, symbol: true },
      { on: /^spot_id|description|definition/i, get: v => ok((/\(([A-Za-z][\w.-]*)\),? (?:transcript variant|mRNA|non-coding|long non|microRNA|misc)/.exec(v) || [])[1]), symbol: true },
      { on: /entrez|gene_?id|locus|gb_|refseq|ensembl|accession|transcript|^ens|^orf$|^gene$|^spot_id|mrna|name/i, get: v => { for (const p of v.split(/[\s;,|/]+/)) { const q = id(p); if (q && (q[0] !== 'num' || v === p || /^\d+(\s*\/\/\/.*)?$/.test(v))) return q[1]; } return ''; } }];
    const choose = () => { let best = null; for (const w of WAYS) for (let j = 1; j < hd.length; j++) if (w.on.test(hd[j].trim())) { const s = share(buf, q => w.get(q[j] || '')); if (s > .25 && (!best || s > best.s + (best.symbol && !w.symbol ? .35 : 0))) best = { ...w, j, s }; } return best; };
    const add = q => { const v = pick.get(q[pick.j] || ''); if (v) m.set(q[0], v); };
    for (; ;) { const { value, done } = await rd.read(); if (value) { got += value.length; rest += value; T.say(`Reading the gene table of ${gpl}… ${(got / 1e6).toFixed(0)} MB`); } const L = rest.split(/\r?\n/); rest = done ? '' : L.pop();
      for (const l of L) { if (!l || /^[!^#]/.test(l)) continue; const q = l.split('\t'); if (!hd) { hd = q; continue; } if (pick) add(q); else if (buf.push(q) === 4000) { pick = choose(); if (!pick) { rd.cancel(); return null; } buf.forEach(add); buf = []; } }
      if (done) break; }
    if (!pick) { if (!hd || !(pick = choose())) return null; buf.forEach(add); } return { m, symbol: !!pick.symbol, col: hd[pick.j] }; }

  // ids: row names. Returns { map: old -> symbol, drop: leave out rows without a symbol, note } or null when nothing is needed.
  async function convert(ids, o, T) { const u = [...new Set(ids)], S = u.filter((_, i) => i % Math.ceil(u.length / 3000) === 0), n = v => Math.round(v * 100); let kind = q => id(q)?.[0];
    if (share(S, inside) > .5) { const m = new Map(u.map(v => [v, inside(v)]).filter(q => q[1])); return { map: m, note: 'Gene symbols were taken from the row names.' }; }
    const named = share(S, v => /^[A-Z][A-Za-z0-9]*(?:[-.][A-Za-z0-9]+)*$/.test(v) && (!id(v) || id(v)[0] === 'uni') && !/^(ILMN|AFFX|TC|CUST|PH_)/.test(v)) > .6 && share(S, v => kind(v) === 'uni') < .5; if (named && !o.gpl) return null;
    const direct = share(S, v => /^(gene|ens|ref)$/.test(kind(v)) || /^\d+_at$/.test(v)), num = share(S, v => kind(v) === 'num'), uni = share(S, v => kind(v) === 'uni'); let key = null, src = '', drop = false;
    if (direct <= .4 && o.gpl) { T.say(`Getting gene names for ${o.gpl}…`); let p = null; try { p = await platform(o.gpl, T); } catch { } if (p) { const hit = share(S, v => p.m.has(v)); if (hit > .2) { if (p.symbol) return { map: new Map(u.filter(v => p.m.has(v)).map(v => [v, p.m.get(v)])), drop: true, note: `Probes named by gene symbol from ${o.gpl}.` }; key = v => p.m.get(v); src = ` through ${o.gpl}`; drop = true; } } }
    if (!key) { if (direct > .4 || num > .8 || uni > .5) key = v => { const q = id(v); return q && (q[0] !== 'uni' || uni > .5) ? q[1] : ''; }; else if (named) return null; else if (o.gpl) return { map: new Map(), note: `No gene symbols were found for the probes of ${o.gpl}, so rows keep their probe IDs.`, failed: true }; else if (share(S, v => /_at$|^ILMN_|^A_\d+_P\d|^TC\d+.*\.hg/.test(v)) > .5) return { map: new Map(), note: 'Row names are array probes. Load the series by its GSE number so they can be turned into gene symbols, or use a file with symbols.', failed: true }; else return null; }
    const ks = new Map(u.map(v => [v, key(v)]).filter(q => q[1])), all = [...new Set(ks.values())], names = new Map(); T.say('Finding gene symbols…');
    const G = all.filter(k => /^ENS\w*G\d/.test(k)); let off = false; if (G.length) try { const g = await gencode(G, T); for (const k of G) if (g.has(k) && !ENS.test(g.get(k))) names.set(k, g.get(k)); } catch { off = true; }
    const left = all.filter(k => !names.has(k)); let part = 0; if (left.length && (left.length > all.length * .3 || !G.length)) try { const g = await mygene(left, T); part = g.fail; for (const [k, v] of g) names.set(k, v); } catch { off = true; }
    const map = new Map([...ks].filter(q => names.has(q[1])).map(q => [q[0], names.get(q[1])])), hit = map.size / u.length; if (num > .8 && !src && hit < .5) return { map: new Map(), note: 'Row names are numbers that do not match gene IDs, so they were kept.', failed: true };
    if (!map.size) return { map, note: off ? 'Row names are gene IDs. Turning them into symbols needs an online lookup, which is not possible here, so gene sets will not match.' : 'No gene symbols were found for these row names, so gene sets will not match.', failed: true };
    const types = { gene: 'Ensembl', ens: 'Ensembl transcript', ref: 'RefSeq', num: 'Entrez', uni: 'UniProt' }, c = {}; for (const k of all.slice(0, 2000)) { const q = kind(k); c[q] = (c[q] || 0) + 1; } const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
    return { map, drop, note: `${types[top] || 'Gene'} IDs were turned into gene symbols${src} (${n(hit)}% of rows)${drop || n(hit) === 100 ? '' : '; the others keep their ID'}.${part ? ' Some lookups failed, so loading again may name more genes.' : ''}` }; }
  return { convert, id, inside, platform };
})();
