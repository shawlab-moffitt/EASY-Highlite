# EASY-Highlite

A browser-only version of [EASY](https://github.com/shawlab-moffitt/Easy-App) for gene expression analysis, with an AI chat beside the page that can run the analyses, find public data and explain results. No server is needed.

To publish it, push this repository and choose Settings, Pages, Deploy from a branch, `main`, `/ (root)`. The page will be at https://shawlab-moffitt.github.io/EASY-Highlite/. Opening `index.html` from a folder also works, but online lookups may not.

- `index.html` page, `app.js` interface, `stats.js` statistics, `symbols.js` gene symbols, `sheets.js` Excel files read in, `excel.js` Excel files, `figures.js` SVG, PDF and PNG files, `pathmap.js` pathway maps, `methods.js` Methods page and references, `refs.js` PubMed checks, `report.js` Word and web page reports, `highlite.js` chat assistant (no libraries)
- `data/` example data and gene sets; each file loads only when chosen
- `tools/get_kegg_maps.R` optional R script that downloads KEGG maps for your own use

## EASY-highlite, the chat beside the page

The summary on the Highlite tab uses fixed rules in the browser and no AI. The chat needs a model:

- on your own site, each visitor connects one with the Model button. OpenAI is preset (`gpt-6-luna`, Chat Completions with reasoning off), so only an API key is needed. "Reason between steps" switches to OpenAI's Responses API. Claude, or an OpenAI-compatible server such as Ollama, also works. The service and model are remembered in the browser; the key never is. A local server must allow requests from the page's address; for Ollama set `OLLAMA_ORIGINS`. The model must support tool calls.
- inside Claude, it uses the viewer's own Claude account.

The chat sits on the right in a wide window. Drag its edge to resize it, or use the button at its top to move it to the bottom; it opens at the bottom in windows under 900 pixels. The browser remembers the choice.

| It can | How |
|---|---|
| Run analyses | choose the comparison, limma or DESeq2, normalization, filters, subsets, covariates and cutoffs; build groups from sample titles; GSEA, pathways, gene set scores, immune scores, RNA age, scatter plots, pathway maps, time courses, correlations; open any plot |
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

## Time courses and other designs with three or more groups

The Time course tab compares all groups of a sample table column at once: time points, doses, subtypes or treatment arms.

- **Test:** limma's moderated F-test across all groups and moderated t-tests for every pair, on log2(x + 1), with an optional column to adjust for, such as batch or subject. A gene passes when its FDR is under the cutoff and its highest and lowest groups differ by more than the log2 cutoff, both set in the left panel. Isobaric (TMT) proteomics ratios are compressed, so a lower cutoff such as 0.58 (1.5-fold) often suits them.
- **Patterns:** the genes that pass are grouped by the shape of their profile, with k-means on z-scored group means. The number of clusters is your choice. This is not WGCNA.
- **Pathways:** each cluster can be tested against any gene set collection.
- **Also:** a bar chart of the changes in each comparison, a heatmap by cluster, the profile of one gene, an Excel file, and buttons that open one pair in the other tabs or the genes on a pathway map.

Time points are treated as separate groups. Curves are not fitted. Groups with a single sample are left out at first; add them back in "Groups, in order".

## Several rows per gene: sites, peptides, splice junctions

Some data measure a gene many times. The page keeps every row and also makes one value per gene, and shows both side by side.

- **How it is recognized:** row names that hold a gene and a site or junction (`Rps6_S235-S236`, `PKM_chr15:72199-72203`), or a second text column that names the row, after the gene column. Further text columns, such as a peptide sequence or accession, show when you hover. "Rows per gene" under Normalize and filter overrides this: "Several" also keeps apart rows that only repeat a gene name, such as array probes, and "One" switches it off.
- **What is paired:** volcano and MA plots, gene table (with the number of rows up and down for each gene), heatmap, box plots (every row of the gene with its fold change and 95% interval), and the whole Time course tab. "Figures show" above the figures switches to one side only. Each side is saved and added to the report on its own.
- **What uses the gene summary:** GSEA, pathway tests, set scores, immune scores and scatter plots, because they need one value per gene and counting rows would favor genes with many. The Pathway map shows both, and the Kinases tab uses every site.
- **The summary** is the average of the log2 values, the most intense row, the most variable row or the sum. Whole-number counts are summed by default, everything else is averaged.
- **Repeats:** rows with the same gene and label, such as peptides with the same phosphorylation pattern, become one row, the most intense one.
- **Limit:** a row can change because the whole gene changes. The page does not yet test the use of a junction relative to its gene.

## Kinase activity

The Kinases tab infers the activity of each kinase from the phosphosites it is known to act on, and draws the kinase network.

- **Input:** phosphosite rows named by gene and site, such as `Rps6_S235`, either as the main table or as a second table with the same sample names. The T cell examples bring theirs.
- **Activity:** the mean log2 intensity of a kinase's measured sites, centered for each site, minus the mean of all sites in the sample. By default the protein's own log2 intensity is subtracted first. Groups are tested with the moderated F-test. This is close to kinase-substrate enrichment analysis (PMID 23532336). The T cell paper used IKAP (PMID 26628587), so values differ.
- **Check against the paper (0 to 16 h):** of the 11 kinases it names as up, 10 are up here (PDPK1 is not). Of the 6 it names as down, GSK3B (slightly), TBK1, PLK2 and MAPK7 are down, MAPKAPK2 is down mainly at 2 h, and ATR is unchanged. Some of these have only one or two measured sites, so lower "Fewest sites per kinase" to see them.
- **Network:** "Draw their network" opens the Pathway map with links from kinase to substrate and rows for protein, phosphosites and activity. PhosphoSitePlus does not say whether a site activates or inhibits, so neither do the arrows.
- **Sites:** `data/kinsub.js` holds sites from [PhosphoSitePlus](https://www.phosphosite.org) (December 2015; Hornbeck 2012, PMID 22135298) under **CC BY-NC-SA 3.0**, not the license of the code: keep the notice in the file and do not use it commercially. The mouse list (10,611 kinase-site pairs) carries sites of all species over to mouse positions, as prepared for the T cell paper, plus 33 rapamycin-sensitive sites from its authors. The human list (9,822 pairs) holds only sites recorded in human proteins.

## The two T cell examples

`data/tcell.js` and `data/raptor.js` hold protein and phosphosite intensities from Tan H et al., Integrative Proteomics and Phosphoproteomics Profiling Reveals Dynamic Signaling Networks and Bioenergetics Pathways Underlying T Cell Activation, Immunity 2017;46:488-503, PMID 28285833, https://doi.org/10.1016/j.immuni.2017.02.010, Data S6.

| Example | Source sheets | Samples | Genes | Phosphosites |
|---|---|---|---|---|
| T cell activation proteome | S6A, S6B | wild type at 0, 2, 8 and 16 h, two each | 8,532 | 12,210 rows, 3,431 genes |
| Raptor knockout T cell proteome | S6C, S6D | wild type and knockout at 0 and 16 h, two each | 9,168 | 8,939 rows, 2,643 genes |

- Proteins: the protein the authors list first in each group, then the most abundant row per gene. Phosphosites: every measured peptide, numbered on the first listed protein that holds it; peptides of one gene with the same phosphorylation pattern became one row, the most intense one. A site number that means a different place on another isoform carries the accession, such as `S80(Q3TUE1)`. Rows without a gene name were left out. Values were rounded to 5 significant digits.
- The tables come from Data S6, which lists a peptide under every gene it could belong to, so related genes such as Gnai1, Gnai2 and Gnai3 can show the same measurement.
- The two unreplicated knockout samples of the first experiment (2 and 16 h) are not included.
- The T cell activation example is the data the page opens with. To open another one, add `?example=raptor`, `?example=jurkat` or `?example=chol` to the address.
- "Measurement" in the Data panel switches between the proteome and the phosphosites; `?rows=phosphosites` in the address opens the latter.
- The phosphosites come with the proteome: they are the second row of boxes on the Pathway map and the input of the Kinases tab.
- The values were added by an author of the paper. The article itself is copyright Elsevier, so the BSD license of this code does not cover them; cite the paper when you use them. To leave them out, delete the two files and their two entries in the `ex` menu of `index.html`, and change `'tcell'` to `'jurkat'` in the two `example(...)` calls of `loadLink` in `app.js`; the original spreadsheet can still be opened with Load data.

## Excel files and tables without a sample table

An .xlsx file, such as a supplementary table, can be loaded directly. The page finds the sheet, the header row under any title rows (one row, or two when a group such as WT spans the time points below it), the gene column and the sample columns, and works out groups, time points and replicates from the column names. Check and correct them before loading. When a gene has several rows, the most abundant one is kept; for phosphorylation data, choose the site column to keep one row per site. Rows with missing values are left out. "No sample table? Use the column names" does the same for text files.

## Pathway maps

The Pathway map tab draws a pathway as a graph and puts colored boxes beside each gene. It starts with one box, the log2 fold change of group A against group B from limma or DESeq2, and suits any two-group comparison. It can also show one box per group of any sample table column (subtype, treatment, dose, time) or per sample. Only a numbered series such as 0h, 2h, 8h starts with one box per group. Dark arrows activate, flat red bars inhibit, and grey arrows modify or convert (a direction without a stated effect, such as a phosphorylation in KEGG). Crossed boxes were not measured. Four sources:

- **WikiPathways**: 950 human pathways with their original layout, in `data/wpmaps.js`. The tab lists those with the most changed genes. An ID that is not included is fetched from wikipathways.org.
- **Links among my genes**: a gene list, connected by the directed links drawn in those 950 pathways. Hover a link, or save the Excel file, to see which pathways it comes from. Arrows from one loose list of genes to another are left out, because they say nothing about single pairs.
- **A network I type**: `PDPK1 -> AKT1`, `TBK1 -| AKT1`, `AKT = AKT1, AKT2` for a boxed group. It is laid out automatically.
- **KEGG, or my own files**: the list holds 13 KEGG maps that the Bioconductor package [KEGGgraph](https://github.com/Accio/KEGGgraph) carries as examples (PMID 19307239). They are read from that package's repository when opened and are not stored here. Eleven of them date from 2008 or 2009, and the year is shown on the map. For current KEGG maps, open your own KGML files, several at once or as a zip; `tools/get_kegg_maps.R` downloads a list of them for academic users. KEGG does not allow other web pages to fetch its maps, its download service is for academic use, and it asks academic users who provide services with KEGG to get a license, so do not add KEGG files to this repository. WikiPathways .gpml files open the same way. Gene IDs that are not in the built-in table are looked up at MyGene.info.

For boxes by group or by sample, colors are a z-score against all samples shown, the change from the reference group, or low to high within each gene. Up to two more tables (protein, phosphosites, kinase activity; text or Excel) add rows of boxes; their columns are sample names or group names. When a gene has several rows in such a table, the most variable one is used and named on hover.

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
| limma F-test and pairwise tests, four groups, with and without a batch column | F, t and P agree to about 1e-12 |
| RNAAgeCalc 1.1.2, 94 models, with FPKM, counts and missing genes | agree to 0.0003 years |
| Wilcoxon, t-test, Kruskal-Wallis, ANOVA, hypergeometric | agree to about 1e-14 |

Differences from EASY: DESeq2 is fitted on the two groups being compared, not on all samples; GSEA P values come from up to 10,000 permutations, so they do not go below about 1e-4; mouse genes use human sets through orthologs; recount3 data are read counts for coding and long non-coding genes.

## Third-party content

`data/signatures.js` holds marker lists from MCP-counter (GPL-3) and ESTIMATE (GPL-2, via immunedeconv). `data/rnaage.js`, `data/rnaagec.js` and `data/genelen.js` hold coefficients and gene lengths from RNAAgeCalc (GPL-2). `data/wpmaps.js` holds WikiPathways content (CC0; please cite PMID 37941138). `data/font.js` holds the Inter font (SIL Open Font License 1.1). Gene sets come from Easy-App and keep the terms of their sources, such as MSigDB.
