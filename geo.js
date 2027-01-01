// Rules for GEO series, without any network: which attached files can be tables, which to try first, and whether a series is single-cell.
const Geo = (() => {
  const TEXT = /\.(txt|csv|tsv|tab)(\.gz)?$/i, BOOK = /\.xls[xm]?(\.gz)?$/i, loadable = f => TEXT.test(f) || BOOK.test(f);
  // higher is tried first; below 0 are results, annotation and lists of cells, which are only opened when asked for
  const rank = f => (/count/i.test(f) ? 4 : 0) + (/raw/i.test(f) ? 1 : 0) + (/matrix|expr|fpkm|tpm|rpkm|norm/i.test(f) ? 2 : 0) - (/deg|diff|result|_vs_|barcode|meta|annot/i.test(f) ? 5 : 0) - (BOOK.test(f) ? .5 : 0);
  // "350M", "1.2G" -> bytes
  const bytes = s => { const m = /^([\d.]+)\s*([KMG]?)/i.exec(s || ''); return m ? +m[1] * { '': 1, K: 1e3, M: 1e6, G: 1e9 }[m[2].toUpperCase()] : 0; };
  // columns that hold a test result and not a sample
  const RESULT = /p[ ._-]?val|^p$|\bfdr\b|q[ ._-]?val|^q$|p[ ._-]?adj|adj[ ._-]?p|fold.?change|log2?[ ._-]?\(?(?:fc|fold)|^(?:log)?fc$|base.?mean|lfc.?se|^(?:stat|t|b|lods)$|ave.?expr/i;
  const CELL = /\bsingle[ -]?(?:cells?|nucle(?:us|i|ar))\b(?![ -]?(?:clon|deriv|suspens))|\bs[cn][ -]?rna|\bs[cn]atac|\b10x[ -]?(?:genomics|chromium|visium|3|5|v\d)|\bchromium\b|\bdrop-?seq\b|\bcite-?seq\b/i;
  const CFILE = /matrix\.mtx|barcodes?\.[ct]sv|features\.tsv|(?:^|[_.])genes\.tsv|\.h5(?:ad|seurat)?(?:\.gz)?$|filtered_(?:feature|gene)|raw_feature_bc|\.loom(?:\.gz)?$|cell_?ranger/i;
  // H: sample lines of the series matrix; head: its series lines; files: names of the attached files and of those inside the archive
  function cells(H, head = '', files = []) { const n = H.geo_accession?.[0]?.length || 0, rows = ['title', 'source_name_ch1', 'description', 'library_source', 'library_strategy', 'characteristics_ch1'].flatMap(k => H[k] || []); let of = 0; for (let i = 0; i < n; i++) if (rows.some(r => CELL.test(r[i] || ''))) of++;
    const F = files.filter(f => CFILE.test(f)), said = (head.match(/^!Series_(?:title|type)\t.*$/gm) || []).some(l => CELL.test(l)); return of || F.length || said ? { n: of, all: n, files: F, said } : null; }
  // cells as columns: many of them, named by a barcode of bases
  const barcodes = names => names.length > 50 && names.filter(s => /(?:^|[^A-Za-z])[ACGT]{10,}(?:$|[^A-Za-z])/.test(s)).length > names.length * .5;
  const parent = head => /SubSeries of: (GSE\d+)/.exec(head)?.[1] || '';
  function explain(id, c, up) { const some = c.n && c.n < c.all; return `${id} is single-cell RNA-seq${some ? ` in ${c.n} of its ${c.all} samples` : ''}${c.files.length ? `, with cell matrices such as ${c.files[0]}` : ''}. This page compares samples, with one column for each, so it cannot open it. A single-cell tool such as BERLIN can. If you add up the counts of the cells of one type in each sample (pseudobulk), that table loads here.${up ? ` The series is part of ${up}, which may also hold bulk data.` : ' Bulk or Ribo-seq data of the same paper usually have their own GSE number, listed in its data availability section.'}`; }
  return { TEXT, BOOK, RESULT, loadable, rank, bytes, cells, barcodes, parent, explain };
})();
