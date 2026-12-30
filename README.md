# EASY-Highlite

A browser-only version of [EASY](https://github.com/shawlab-moffitt/Easy-App) for gene expression analysis, with an AI chat beside the page that can run the analyses, find public data and explain results. No server is needed.

To publish it, push this repository and choose Settings, Pages, Deploy from a branch, `main`, `/ (root)`. The page will be at https://shawlab-moffitt.github.io/EASY-Highlite/. Opening `index.html` from a folder also works, but online lookups may not.

- `index.html` page, `app.js` interface, `stats.js` statistics, `symbols.js` gene symbols, `excel.js` Excel files, `figures.js` SVG, PDF and PNG files, `pathmap.js` pathway maps, `methods.js` Methods page and references, `refs.js` PubMed checks, `report.js` Word and web page reports, `highlite.js` chat assistant (no libraries)
- `data/` example data and gene sets; each file loads only when chosen
- `tools/get_kegg_maps.R` optional R script that downloads KEGG maps for your own use

## EASY-highlite, the chat beside the page

The summary on the Highlite tab uses fixed rules in the browser and no AI. The chat needs a model:

- on your own site, each visitor connects one with the Model button. OpenAI is preset (`gpt-6-luna`, Chat Completions with reasoning off), so only an API key is needed. "Reason between steps" switches to OpenAI's Responses API. Claude, or an OpenAI-compatible server such as Ollama, also works. The service and model are remembered in the browser; the key never is. A local server must allow requests from the page's address; for Ollama set `OLLAMA_ORIGINS`. The model must support tool calls.
- inside Claude, it uses the viewer's own Claude account.

The chat sits on the right in a wide window. Drag its edge to resize it, or use the button at its top to move it to the bottom; it opens at the bottom in windows under 900 pixels. The browser remembers the choice.

| It can | How |
|---|---|
| Run analyses | choose the comparison, limma or DESeq2, normalization, filters, subsets, covariates and cutoffs; build groups from sample titles; GSEA, pathways, gene set scores, immune scores, RNA age, scatter plots, pathway maps, correlations; open any plot |
| Find and load data | search GEO; load GEO series, author count tables, recount3 projects and TCGA studies; use recount3 when a GEO series has no readable table |
| Look things up | papers (Europe PMC), gene functions (MyGene.info), interactions (STRING), drugs and diseases (Open Targets), ClinicalTrials.gov, Enrichr |
| Search the web | Claude only, off by default; Anthropic bills it separately |

Loading data or looking things up online needs the page to be on a website. Inside Claude, only web search works.

**What leaves the browser.** The model receives group names, column names, gene names and summary statistics, never the expression matrix. Sample names and sample details are sent only for the examples and public data sets, not for uploaded files. Database lookups send search words and gene names to those services. The page asks before replacing data someone uploaded.

**Checks on answers.** PMID, GSE and NCT numbers that no search returned are marked as not confirmed. "What was sent and run" under each answer shows every step. Answers can still be wrong.

**Never put an API key in these files:** everything on GitHub Pages is public.

## Opening data from a link

The page accepts the same links as the EASY URL app, so shared data opens directly:

```
https://shawlab-moffitt.github.io/EASY-Highlite/?expr=EXPRESSION_URL&meta=SAMPLE_TABLE_URL&feature=CellType&proj=NAME
```

| Parameter | Meaning |
|---|---|
| `expr`, `meta` | https addresses of the expression matrix and the sample table (.txt, .tsv, .csv, .gz or .zip) |
| `gseid` or `recount` | a GEO series, or an SRA project or TCGA code, instead of `expr` and `meta` |
| `feature` | sample table column to compare by |
| `a`, `b` | the two groups to compare (new here) |
| `subset` | column to offer under Subset samples |
| `proj` | name to show |
| `mouse` | mark the data as mouse; otherwise worked out from the gene names |

GitHub links work in any form (`raw`, `blob` or raw.githubusercontent.com), including Git LFS. Other sites work only if they allow other pages to read their files. If an address contains `&` or `+`, encode it as `%26` or `%2B`.

## Gene symbols

Every data set gets gene symbols when it loads. `symbols.js` uses a symbol already in the row name, GENCODE for Ensembl genes, the platform table from GEO for array probes, and MyGene.info for RefSeq, Entrez, Ensembl transcript and UniProt IDs. Rows sharing a symbol are merged by their maximum. Array probes without a symbol are left out; other rows keep their ID. The note under Data says what was done. For IDs that need MyGene.info, only the IDs are sent.

## RNA age

The RNA age tab runs [RNAAgeCalc](https://github.com/reese3928/RNAAgeCalc) (Ren and Kuan, PLOS ONE 2020, PMID 32750074): 26 tissues and an all-tissue model, eight gene signatures, all donors or Caucasian donors. It shows the score against any sample table column and tests it against all of them. With a chronological age for more than 30 samples it also gives age acceleration, the residual from the fitted line.

Counts are turned into FPKM with the package's gene lengths. Genes missing from the data get the sample's average, as in the package; when a gene was renamed, its newer symbol is tried first. The models were trained on normal GTEx tissue, so tumors, cell lines, arrays and other pipelines shift the numbers. Compare samples rather than reading them as true ages. Human data only.

## Pathway maps

The Pathway map tab draws a pathway as a graph and puts colored boxes beside each gene. It starts with one box, the log2 fold change of group A against group B from limma or DESeq2, and suits any two-group comparison. It can also show one box per group of any sample table column (subtype, treatment, dose, time) or per sample. Only a numbered series such as 0h, 2h, 8h starts with one box per group. Dark arrows activate, flat red bars inhibit, and grey arrows modify or convert (a direction without a stated effect, such as a phosphorylation in KEGG). Crossed boxes were not measured. Four sources:

- **WikiPathways**: 950 human pathways with their original layout, in `data/wpmaps.js`. The tab lists those with the most changed genes. An ID that is not included is fetched from wikipathways.org.
- **Links among my genes**: a gene list, connected by the directed links drawn in those 950 pathways. Hover a link, or save the Excel file, to see which pathways it comes from. Arrows from one loose list of genes to another are left out, because they say nothing about single pairs.
- **A network I type**: `PDPK1 -> AKT1`, `TBK1 -| AKT1`, `AKT = AKT1, AKT2` for a boxed group. It is laid out automatically.
- **KEGG, or my own files**: the list holds 13 KEGG maps that the Bioconductor package [KEGGgraph](https://github.com/Accio/KEGGgraph) carries as examples (PMID 19307239). They are read from that package's repository when opened and are not stored here. Eleven of them date from 2008 or 2009, and the year is shown on the map. For current KEGG maps, open your own KGML files, several at once or as a zip; `tools/get_kegg_maps.R` downloads a list of them for academic users. KEGG does not allow other web pages to fetch its maps, its download service is for academic use, and it asks academic users who provide services with KEGG to get a license, so do not add KEGG files to this repository. WikiPathways .gpml files open the same way. Gene IDs that are not in the built-in table are looked up at MyGene.info.

For boxes by group or by sample, colors are a z-score against all samples shown, the change from the reference group, or low to high within each gene. Up to two more tables (protein, phosphosites, kinase activity) add rows of boxes; their columns are sample names or group names. When a gene has several rows in such a table, the most variable one is used and named on hover.

Colors show the data, but arrows come from the pathway. An arrow does not mean that the data show activation.

WikiPathways sometimes gives a gene its nickname's other gene. 48 nodes in 35 pathways were corrected after checking what they are linked to: PDK1 to PDPK1 next to AKT and PI3K, MST1 to STK4 in Hippo pathways, and p38, MEK1, TAK1, ASK1, p53, GR, ER, AR and PSA in single pathways. Others may remain; hovering a gene shows which symbol its values come from.

The Heatmap tab can draw the same genes. It has a green, black and red palette, and separates row clusters with dashed lines.

## Report

Every section has an **Add to report** button: under each figure, beside the gene table and the Highlite overview, and under each chat answer. The chat can also add a view when asked. Each part brings its figure, caption, main table and methods. Adding the same part again updates it. Parts from different comparisons or data sets can sit in one report, and each is labeled.

The Report tab collects them. Parts can be moved, removed and given a note. The summary is written with fixed rules from the parts added; it can be edited, or rewritten by the model connected in the chat. That sends the captions, tables and notes in the report, not the expression matrix. Numbers in a rewritten summary that are not in the results are pointed out, and the report says which model was used.

Reports are saved as Word or as one web page file, or printed to PDF, with the methods and references for the parts included. A report is kept only until the page is reloaded.

## Checking citations

Every cited paper should carry a PMID. After each chat answer the page looks up its PMIDs and DOIs in PubMed and lists the papers with authors, title and journal. It points out a PMID that does not exist, a retracted paper, a PMID that belongs to another author or year than the text says, a paper named without a PMID, and preprints, which have only a DOI. A button asks the chat to correct them. The same check runs on the summary, notes and chat answers of a report, and the saved file lists the papers with the result and the date. The Methods tab can check its whole reference list.

A PMID that exists does not prove that the paper supports the sentence, so read the title. Only PMIDs and DOIs are sent, to NCBI and Crossref. Inside Claude, PubMed cannot be reached, and the papers are listed with links instead.

## Methods page

When a column is first chosen, a group named like a control (control, vehicle, DMSO, normal, WT, 0h) becomes the reference; change it under Comparison.

The Methods tab writes a methods paragraph for the current analysis, with numbered references, from the settings on the page and the tabs that were opened. It can be copied, saved as text, or its references saved as a .ris file for EndNote or Zotero. Below it, every method is described with links to its papers. References and PMIDs were taken from PubMed records; Benjamini and Hochberg 1995 is not in PubMed, so it has a DOI, and a 2001 paper by the same author with a PMID is cited beside it. The page cannot know how the expression values were made, so add that yourself.

## Saving figures

Every figure has PNG, SVG and PDF buttons under it. All three come from the same drawing, on a white background even in dark mode. PNG is 384 dpi. SVG and PDF keep lines, points and text as shapes that can be edited; only a heatmap with more than 30,000 cells is stored as a picture. PDFs embed the Inter font. Hover details such as sample names are left out of the files, but a heatmap still shows the sample names printed on it.

## Scatter plots and Excel files

The Scatter tab plots any two of: a gene, a sample table column, RNA age, age acceleration or an immune score. Two sets of numbers give a scatter plot with a correlation, numbers and groups give box plots, and two sets of groups give a table of counts with a chi-square test.

GSEA, Pathways, Pathway map, RNA age and Scatter save Excel workbooks. A second sheet, About, records the data set, comparison, settings and date. Gene names are stored as text, so Excel does not turn names such as MARCH1 into dates.

## Agreement with R

Checked against limma 3.68, DESeq2 1.50, edgeR 4.10, GSVA 2.4, fgsea 1.36, preprocessCore/limma, immunedeconv and MCPcounter code.

| Method | Result |
|---|---|
| limma, with and without a covariate | t, P, adjusted P and B agree to about 1e-11 |
| DESeq2, five designs | same significant genes in four; 122 against 119 with two samples per group |
| TMM, upper quartile, size factors, quantile normalization | agree to about 1e-14 |
| ssGSEA, GSVA, z-score, PLAGE | agree to 2e-6 or better (PLAGE up to sign) |
| GSEA | enrichment scores identical; NES within 0.04; same 12 of 50 Hallmark sets at FDR 0.05 |
| MCP-counter, ESTIMATE | agree to about 1e-11 |
| RNAAgeCalc 1.1.2, 94 models, with FPKM, counts and missing genes | agree to 0.0003 years |
| Wilcoxon, t-test, Kruskal-Wallis, ANOVA, hypergeometric | agree to about 1e-14 |

Differences from EASY: DESeq2 is fitted on the two groups being compared, not on all samples; GSEA P values come from up to 10,000 permutations, so they do not go below about 1e-4; mouse genes use human sets through orthologs; recount3 data are read counts for coding and long non-coding genes.

## Third-party content

`data/signatures.js` holds marker lists from MCP-counter (GPL-3) and ESTIMATE (GPL-2, via immunedeconv). `data/rnaage.js`, `data/rnaagec.js` and `data/genelen.js` hold coefficients and gene lengths from RNAAgeCalc (GPL-2). `data/wpmaps.js` holds WikiPathways content (CC0; please cite PMID 37941138). `data/font.js` holds the Inter font (SIL Open Font License 1.1). Gene sets come from Easy-App and keep the terms of their sources, such as MSigDB.
