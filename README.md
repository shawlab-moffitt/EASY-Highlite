# EASY-Highlite

A browser-only version of [EASY](https://github.com/shawlab-moffitt/Easy-App) for gene expression analysis, with an AI chat beside the page that can run the analyses, find public data and explain results. No server is needed.

To publish it, push this repository and choose Settings, Pages, Deploy from a branch, `main`, `/ (root)`. The page will be at https://shawlab-moffitt.github.io/EASY-Highlite/. Opening `index.html` from a folder also works, but online lookups may not.

- `index.html` page, `app.js` interface, `plan.js` rules of the analysis plan, `stats.js` statistics, `symbols.js` gene symbols, `sheets.js` Excel files read in, `excel.js` Excel files, `figures.js` SVG, PDF and PNG files, `pathmap.js` pathway maps, `geo.js` rules for GEO files, `ribo.js` rules for Ribo-seq with RNA-seq, `protein.js` lists and codon tables of the Protein Metrics tab, `staging.js` staging sheet, `methods.js` Methods page and references, `refs.js` PubMed checks, `report.js` Word and web page reports, `highlite.js` chat assistant (no libraries)
- `data/` example data and gene sets; each file loads only when chosen
- `tools/get_kegg_maps.R` optional R script that downloads KEGG maps for your own use
- `tools/make_gene_features.py` builds the gene feature tables in `data/` from their public sources
- `tools/make_codon_table.py` counts codons and measures untranslated regions in the APPRIS transcripts of GENCODE, human and mouse
- `tools/make_degradation_table.py` turns three published sets of protein half-lives into degradation rates
- `tools/staging.gs` the script that goes into the staging Google Sheet
- `tools/make_uniprot_table.py` makes the accession tables in `data/` from UniProt's ID mapping files

## EASY-highlite, the chat beside the page

The summary on the Highlite tab uses fixed rules in the browser and no AI. The chat needs a model:

- on your own site, each visitor connects one with the Model button. OpenAI is preset (`gpt-6-luna`, Chat Completions with reasoning off), so only an API key is needed. "Reason between steps" switches to OpenAI's Responses API. Claude, or an OpenAI-compatible server such as Ollama, also works. The service and model are remembered in the browser; the key never is. A local server must allow requests from the page's address; for Ollama set `OLLAMA_ORIGINS`. The model must support tool calls.
- inside Claude, it uses the viewer's own Claude account.

The chat knows which tab is open. Each question carries a description of the open panel: its settings, captions, tables and summary numbers, such as the genes, fold changes and links of a pathway map. "What does this mean?" is answered about that panel, and each question shows the panel it was asked from. Single sample values are not sent, and in uploaded data sample names are blanked.

The chat sits on the right in a wide window. Drag its edge to resize it, or use the button at its top to move it to the bottom; it opens at the bottom in windows under 900 pixels. The browser remembers the choice.

| It can | How |
|---|---|
| Run analyses | choose the comparison, limma or DESeq2, normalization, filters, subsets, covariates and cutoffs; build groups from sample titles; the analysis plan, outlier checks, sample maps, GSEA, pathways, gene set scores, immune scores, PROGENy, RNA age, trained models, scatter plots, pathway maps, time courses, translation efficiency, protein metrics, correlations; open any plot |
| Find and load data | search GEO; load GEO series, author count tables in text or Excel files, recount3 projects and TCGA studies; use recount3 when a GEO series has no readable table |
| Look things up | papers (Europe PMC), gene functions (MyGene.info), interactions (STRING), drugs and diseases (Open Targets), ClinicalTrials.gov, Enrichr |
| Search the web | Claude only, off by default; Anthropic bills it separately |

Loading data or looking things up online needs the page to be on a website. Inside Claude, only web search works.

**What leaves the browser.** The model receives group names, column names, gene names and summary statistics, never the expression matrix. Sample names and sample details are sent only for the examples and public data sets, not for uploaded files. Database lookups send search words and gene names to those services. The page asks before replacing data someone uploaded.

**Checks on answers.** PMID, GSE and NCT numbers that no search returned are marked as not confirmed. "What was sent and run" under each answer shows every step. Answers can still be wrong.

**Never put an API key in these files:** everything on GitHub Pages is public.

## Tests

The `tests` folder checks the calculations and the app itself, on typical and extreme data. Run them before a push:

- **The calculations**, in seconds, with [Node.js](https://nodejs.org) and nothing else to install: `node tests/run.js`. Add words to run only some, such as `node tests/run.js wgcna`.
- **Everything**, in about four minutes, in a browser: open `tests/` on the site, or run `python3 -m http.server` in this folder and open `http://localhost:8000/tests/`. It opens the real app and uses its features. Outside services are blocked and replaced, so nothing is sent.

`tests/reference.js` holds simulated counts scored in R with limma, edgeR, DESeq2 and WGCNA. The app tests hold the known results of the examples, such as 1,275 proteins and 59 of 79 kinases, so a change in any of them shows up. When a result is meant to change, change the number in the test too. A new feature should come with a test in `tests/unit.js` or `tests/app-tests.js`.

The tests do not cover real answers from an AI model, the live GEO, recount3, PubMed and UniProt services, or browsers other than the one you run them in.

## Updating the site

GitHub Pages lets browsers keep files for about ten minutes. To stop a new page from running with old scripts, every file is requested by version. With each update, change the version in two places: `window.EASYV` at the end of `index.html` and the first line of `app.js`. They must match.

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
| `type` | kind of data: `rnaseq`, `array`, `junction`, `psi`, `sdef`, `protein`, `phospho`, `metab` or `other`; otherwise guessed and marked as a guess |
| `example` | `1` or `tcell`, `2` or `usp7`, `raptor`, `chol` |
| `mouse` | mark the data as mouse; otherwise worked out from the gene names |

GitHub links work in any form (`raw`, `blob` or raw.githubusercontent.com), including Git LFS. Other sites work only if they allow other pages to read their files. If an address contains `&` or `+`, encode it as `%26` or `%2B`.

## Gene symbols

Every data set gets gene symbols when it loads. `symbols.js` uses a symbol already in the row name, GENCODE for Ensembl genes, the platform table from GEO for array probes, the built-in table for human UniProt accessions, and MyGene.info for RefSeq, Entrez, Ensembl transcript and other UniProt IDs. Rows sharing a symbol are merged by their maximum. Array probes without a symbol are left out; other rows keep their ID. The note under Data says what was done. For IDs that need MyGene.info, only the IDs are sent.

## Kinds of data

The page asks what is being loaded before it reads a file. The answer sets the scale and which analyses are offered. It can be changed later under Data type.

| Kind | Values are compared as | Notes |
|---|---|---|
| RNA-seq, microarray | log2(x + 1) | everything is offered; DESeq2 only for whole-number counts |
| Ribo-seq | log2(x + 1) | models trained on RNA amounts are switched off; with RNA-seq of the same conditions, the Translation tab tests translation efficiency |
| RNA splice junctions | log2(x + 1) | one row per junction; the page does not correct for a change of the whole gene |
| RNA exon PSI | as they are | a change is a PSI difference; the cutoff starts at 0.1, or 10 for PSI in percent |
| RNA splicing deficiency | as they are | your own score per gene or intron; the page does not compute it, and normalizing it is up to you |
| Proteomics | log2(x + 1) | UniProt accessions in column 1, or beside a gene column; gene symbols alone also load. One protein per gene is shown, the most abundant. Models trained on RNA are switched off |
| Phosphoproteomics | log2(x + 1) | rows by UniProt accession and site, see below |
| Metabolomics | log2(x + 1) | names stay as they are; gene sets and gene maps are switched off, but a .gmt file of metabolite sets works |

GEO series, recount3 projects and links without `type` get a guess, marked as such in the Plan tab.

### Data from GEO

- **Which table:** GEO's own matrix is used when it holds values. Otherwise the page reads the tables the authors attached: text files and Excel files, `.gz` or not. Raw count tables come first, tables of results last. In a workbook it takes the sheet with the most sample columns, and leaves out columns such as P values. If a series has several tables or sheets, "Tables attached to GSE..." appears under Load data, so you can choose another.
- **Single-cell series** cannot be opened, because this page compares samples with one column each. It says so when GEO labels the samples as single-cell, when their titles do, or when the archive holds cell matrices, and names the larger series if there is one. Use [BERLIN-LogiQC](https://github.com/shawlab-moffitt/BERLIN-LogiQC) for those. Counts added up for one cell type in each sample (pseudobulk) load here.
- **Old `.xls` files** have to be saved as `.xlsx` first. Archives (`_RAW.tar`) are not opened.

## Two use cases

1. **T cell activation**, proteomics and phosphoproteomics (mouse, 0 to 16 h). The page opens with it.
2. **USP7 knockdown in Jurkat cells**, RNA-seq (human, 10 samples). Choose it under Example, or open `?example=2`.

Each comes with its study question, so the Plan tab shows how the analyses differ between protein and RNA data.

## Analysis plan

The Plan tab is laid out like the plan of [BERLIN-LogiQC](https://github.com/shawlab-moffitt/BERLIN-LogiQC): study context, design checks, then ordered steps. Tick what you want to know or type the question; the data type, the samples and the group sizes then decide which steps suit the data. Steps that do not are listed with the reason. "Settle first" points out small groups, groups that line up with a batch, unadjusted batches, raw counts and uneven samples, with a button where the page can change something. "Run" goes through the ticked steps, reports what each found, and can add them all to the report. It follows fixed rules in `plan.js`, without AI. The chat can read, change and run the plan when asked. Tabs that do not suit the data are dimmed in the menu but still open.

## Outliers

Four checks per sample: median correlation with its group (PMID 22691535), robust distance on the main components (PMID 32600248), distance of its distribution of values from the typical one (PMID 19106121), and the spread of its genes around their medians (PMID 29401521). A check fails at a robust z above 3.5, if the difference is also large enough to matter. Two failed checks flag a sample, one says "look closer". In a group of two, the page cannot tell which one is odd, so it does not flag the pair for disagreeing.

In simulated data with 6 to 24 samples, no clean sample was flagged. Added noise, foreign expression and degradation were always found. A sample from the wrong group was always found with 8 or more samples and in 12 of 20 tries with 6. Real outliers can be subtler. Nothing is removed by itself: "Leave out" does that, is recorded in the methods, and can be undone.

## Sample map

PCA, t-SNE and UMAP of the samples, side by side, from one layer or several. Add layers with their own kind of data; the T cell example brings two.

- **One point per sample, layers combined:** for layers measured in the same samples. Multiple factor analysis (PMID 19154582) gives each layer the same weight. The page reports how alike the layers arrange the samples (modified RV coefficient, PMID 19073588, with a permutation P), how much each layer gives to each axis, and whether combining separates the groups better than one layer alone. Sometimes it does not.
- **One point per sample and layer, aligned on shared genes:** each gene is standardized within its layer. The page reports how often the same sample is the nearest one in the other layer, before and after. If the layers hold different samples, a real difference between them is removed too.

A table shows which sample table column each axis follows. With fewer than about 15 points, read the PCA: t-SNE and UMAP then mostly show their settings. PCA and factor analysis match scikit-learn and NumPy to rounding, the UMAP neighbor graph matches umap-learn, and both maps keep neighborhoods as well as the originals.

## Phosphosites by UniProt accession

A site number is a place on one protein sequence, so phosphosite tables are read by accession: `P62753_S235` in one column, or accession and site in two. FASTA style names (`sp|P62753|RS6_HUMAN`), isoforms (`P28482-2`) and protein groups (first one used) are understood. The gene table shows the accession of every site.

- **Gene symbols** come from `data/uniprot_human.js` (1.3 MB), so nothing is sent anywhere. It holds 269,730 human accessions and was made from `HUMAN_9606_idmapping_selected.tab.gz` (October 2026). That file has no gene symbols, only Ensembl and Entrez IDs, so they were joined to the symbols of Ensembl 116. Of 2,214 human substrate accessions in PhosphoSitePlus, 2,202 are in the table. An accession shared by several genes, such as histone H4, gets one of them.
- **Do not commit the 57 MB source file.** The page does not read it.
- **Mouse:** get `MOUSE_10090_idmapping.dat.gz` from [UniProt](https://ftp.uniprot.org/pub/databases/uniprot/current_release/knowledgebase/idmapping/by_organism/), which does hold gene names, and run `python3 tools/make_uniprot_table.py mouse MOUSE_10090_idmapping.dat.gz`. The page then uses `data/uniprot_mouse.js` by itself. Until then, mouse symbols come from a gene column in your file, or from UniProt's server if you tick "Look up missing accessions at UniProt". That sends the accessions.
- **Same site number, two sequences:** when a gene has the same site number on two accessions, the less common one is written into the name, such as `MAPK1_T185(P28482-2)`.
- **Gene symbols instead of accessions** still load, with a warning in the plan.
- UniProt data are licensed CC BY 4.0 (PMID 39552041).

## Models

The Models tab lists the models that suit the data, and says why the others do not.

- **PROGENy** (RNA): activity of 14 signaling pathways from the genes that respond to them (PMID 29295995; mouse PMID 31525460), human and mouse, in `data/progeny.js` (Apache License 2.0). Matches the R package progeny 1.17.3 to 7e-7.
- **RNA age** (human RNA): [RNAAgeCalc](https://github.com/reese3928/RNAAgeCalc) (Ren and Kuan, PLOS ONE 2020, PMID 32750074), 26 tissues and an all-tissue model, eight gene signatures. With a chronological age for more than 30 samples it also gives age acceleration, the residual from the fitted line. Counts are turned into FPKM with the package's gene lengths, and missing genes get the sample's average. It was trained on normal GTEx tissue, so tumors, cell lines, arrays and other pipelines shift the numbers: compare samples rather than reading true ages.
- **Kinase activity** (phosphosites): opens the Kinases tab.
- **Train your own** (any kind of data): an elastic net (PMID 20808728) that predicts the two groups, or a number. Gene selection, scaling and the penalty are redone inside each training fold (nested cross-validation, PMID 16504092), five times, and the same procedure runs on 20 shuffled labels. It needs at least 6 samples per group, or 12 with a number. **Keep together** holds samples of one patient or animal in the same fold; without it, repeated samples made random labels look almost perfectly predictable (AUC 0.998 against 0.50 with it). Results come from one data set and are not a validation.
- **Load a model:** a table with a gene and a weight column, for example a paper's supplementary table or glmnet coefficients, or a model trained here and saved. Lines at the top such as `#data proteomics`, `#species human`, `#output probability` say what it is for, and the page refuses it for other kinds of data. "Keep it to test on other data" carries a trained model to the next data set. No protein model is built in, because published ones are usually tied to one platform.

## Time courses and other designs with three or more groups

The Time course tab compares all groups of a sample table column at once: time points, doses, subtypes or treatment arms.

- **ANOVA, then WGCNA** (the default) follows Tan et al., Immunity 2017 (PMID 28285833): one-way ANOVA on log2(x + 1) with Benjamini-Hochberg FDR and no fold-change cutoff, then weighted co-expression clusters of what passes. The FDR starts at 0.5% for proteomics, as in the paper, and at 5% for other data.
- **WGCNA** (PMID 19114008) is written in JavaScript from its published description: a signed network, topological overlap, average linkage and dynamic tree cut (PMID 18024473). The paper does not state its network settings. Here the split depth is 4 and the smallest cluster 20. The power is the lowest with a scale-free fit (R2 of 0.8); if none has it, 30 for fewer than 20 samples, 16 below 30, 14 below 40 and 12 from there on. Clusters with the most similar eigengenes are merged until "Most clusters" is reached. All can be changed. Networks use the 2,500 most significant rows, and the others join the cluster they follow best. WGCNA's authors advise at least 15 samples, so with fewer the clusters show shared shapes and not regulation.
- **On the T cell examples:** the ANOVA finds 1,275 proteins in six clusters (paper: 1,712 of 8,431 in six) and 3,387 phosphosites at 5% (paper: 3,280 of 13,755). The paper used Data S1; the examples come from Data S6, so the numbers differ.
- **limma, then k-means:** limma's moderated F-test, which finds more with few replicates, with the cutoffs of the left panel, and k-means on z-scored group means. TMT ratios are compressed, so a lower log2 cutoff such as 0.58 (1.5-fold) often suits them.
- **Pairs** are compared with moderated t-tests in both methods, with the cutoffs of the left panel. A column such as batch or subject can be adjusted for.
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

- **Input:** phosphosite rows named by UniProt accession or gene and the site, such as `P62753_S235`, either as the main table or as a second table with the same sample names. The T cell examples bring theirs.
- **Activity:** the mean log2 intensity of a kinase's measured sites, centered for each site, minus the mean of all sites in the sample. By default the log2 intensity of the protein is subtracted first, matched by UniProt accession. An isoform that was not measured is matched to another form of the same UniProt entry; a site whose protein was not measured is left out. Tables without accessions are matched by gene symbol. Groups are tested with the moderated F-test. This is close to kinase-substrate enrichment analysis (PMID 23532336). The T cell paper used IKAP (PMID 26628587), so values differ.
- **Check against the paper (0 to 16 h):** of the 11 kinases it names as up, 10 are up here (PDPK1 is not). Of the 6 it names as down, GSK3B (slightly), TBK1, PLK2 and MAPK7 are down, MAPKAPK2 is down mainly at 2 h, and ATR is unchanged. Some of these have only one or two measured sites, so lower "Fewest sites per kinase" to see them.
- **Network:** "Draw their network" opens the Pathway map with links from kinase to substrate and rows for protein, phosphosites and activity. PhosphoSitePlus does not say whether a site activates or inhibits, so neither do the arrows.
- **Sites:** `data/kinsub.js` holds sites from [PhosphoSitePlus](https://www.phosphosite.org) (December 2015; Hornbeck 2012, PMID 22135298) under **CC BY-NC-SA 3.0**, not the license of the code: keep the notice in the file and do not use it commercially. The mouse list (10,611 kinase-site pairs) carries sites of all species over to mouse positions, as prepared for the T cell paper, plus 33 rapamycin-sensitive sites from its authors. The human list (9,822 pairs) holds only sites recorded in human proteins.

## Translation efficiency

Ribo-seq counts ribosomes on each gene (Ingolia 2009, PMID 19213877). That signal rises with more RNA as well as with more translation. The Translation tab asks whether it changed by more, or less, than the RNA did.

- **Input:** Ribo-seq and RNA-seq of the same conditions, best as raw counts of the coding sequence. Both can be in one table: the page tells them apart by words such as Ribo-seq, RPF, RNA-seq or input in the sample table or the sample names, or you choose the column. If RNA-seq is in another file, or another table of the same GEO series, load the Ribo-seq first and add the RNA-seq on this tab. Samples are matched by name, so `WT_1_ribo` finds `WT_1_RNA`.
- **Other tabs use one assay.** "Assay" above the comparison chooses it, Ribo-seq at first. Comparing both together would mix two scales.
- **Test:** the interaction of condition and assay, as in deltaTE (Chothani 2019, PMID 31763789). Raw counts use DESeq2, other values limma. Each assay is also tested alone. At least two samples of each group are needed in both assays; the authors advise three.
- **Classes:** forwarded (RNA and ribosomes change, efficiency does not), exclusive (ribosomes and efficiency change, RNA does not), intensified (all change, efficiency in the direction of RNA), buffered (efficiency goes against RNA). Genes where only one test passes get no class.
- **Pathways:** with both assays loaded, GSEA can rank genes by their change in translation efficiency ("Rank genes by"). Ribosomal protein genes, the best known mRNAs under mTORC1 control (Thoreen 2012, PMID 22552098), are in the KEGG and Reactome ribosome and translation sets.
- **Limits:** fold changes are not shrunk, unlike in the published script. Ribosomes that move more slowly also raise the signal, and higher efficiency does not prove more protein. These studies cannot go to EASY-Pickings yet, whose rule covers RNA and protein only.

## The two T cell examples

`data/tcell.js` and `data/raptor.js` hold protein and phosphosite intensities from Tan H et al., Integrative Proteomics and Phosphoproteomics Profiling Reveals Dynamic Signaling Networks and Bioenergetics Pathways Underlying T Cell Activation, Immunity 2017;46:488-503, PMID 28285833, https://doi.org/10.1016/j.immuni.2017.02.010, Data S6.

| Example | Source sheets | Samples | Proteins | Phosphosites |
|---|---|---|---|---|
| T cell activation proteome | S6A, S6B | wild type at 0, 2, 8 and 16 h, two each | 8,607 | 12,210 rows, 3,431 genes |
| Raptor knockout T cell proteome | S6C, S6D | wild type and knockout at 0 and 16 h, two each | 9,248 | 8,939 rows, 2,643 genes |

- Proteins are identified by UniProt accession: the one the authors list first in each protein group. Of these, 74 (T cell activation) and 79 (Raptor) have no gene symbol and keep their accession. When a gene has two groups, only Epb41 here (`Epb4` in the table), the more abundant one is shown. The accessions of other group members that carry phosphosites come along, so that each site is corrected by its own protein. Phosphosites: every measured peptide, numbered on the first listed protein that holds it; peptides of one gene with the same phosphorylation pattern became one row, the most intense one. A site number that means a different place on another isoform carries the accession, such as `S80(Q3TUE1)`. Rows without a gene name were left out. Values were rounded to 5 significant digits.
- The tables come from Data S6, which lists a peptide under every gene it could belong to, so related genes such as Gnai1, Gnai2 and Gnai3 can show the same measurement.
- The two unreplicated knockout samples of the first experiment (2 and 16 h) are not included.
- The T cell activation example is the data the page opens with. To open another one, add `?example=raptor`, `?example=jurkat` or `?example=chol` to the address.
- Gene symbols are those of the paper.
- "Data type" in the Data panel switches between the proteome and the phosphosites; `?rows=phosphosites` in the address opens the latter.
- The phosphosites come with the proteome: they are the second row of boxes on the Pathway map and the input of the Kinases tab.
- The values were added by an author of the paper. The article itself is copyright Elsevier, so the BSD license of this code does not cover them; cite the paper when you use them. To leave them out, delete the two files and their two entries in the `ex` menu of `index.html`, and change `'tcell'` to `'jurkat'` in the two `example(...)` calls of `loadLink` in `app.js`; the original spreadsheet can still be opened with Load data.

## Excel files and tables without a sample table

An .xlsx file, such as a supplementary table, can be loaded directly. The page finds the sheet, the header row under any title rows (one row, or two when a group such as WT spans the time points below it), the gene column and the sample columns, and works out groups, time points and replicates from the column names. Check and correct them before loading. When a gene has several rows, the most abundant one is kept; for phosphorylation data, choose the site column to keep one row per site. Rows with missing values are left out. "No sample table? Use the column names" does the same for text files.

## Pathway maps

The Pathway map tab draws a pathway as a graph and puts colored boxes beside each gene. It starts with one box, the log2 fold change of group A against group B from limma or DESeq2, and suits any two-group comparison. It can also show one box per group of any sample table column (subtype, treatment, dose, time) or per sample. Only a numbered series such as 0h, 2h, 8h starts with one box per group. Dark arrows activate, flat red bars inhibit, and grey arrows modify or convert (a direction without a stated effect, such as a phosphorylation in KEGG). Crossed boxes were not measured. Four sources:

**A star** in a box means that its P value is below your Cutoff (0.05 unless you change it). It uses the adjusted P, or the plain P if "Cutoff applies to" says so. For A against B, the main row uses the result of the comparison; an added table, such as phosphosites, is tested with limma on all of its rows and adjusted within that table. With one box per group, each box is tested against the reference group with limma over the groups shown. The star ignores the fold change cutoff; a bold gene name passes both. There is none for single samples, for tables whose columns are groups, for averages of several genes, or for rows with missing values. "Star for P value" hides it.

- **WikiPathways**: 950 human pathways with their original layout, in `data/wpmaps.js`. The tab lists those with the most changed genes. An ID that is not included is fetched from wikipathways.org.
- **Links among my genes**: a gene list, connected by the directed links drawn in those 950 pathways. Hover a link, or save the Excel file, to see which pathways it comes from. Arrows from one loose list of genes to another are left out, because they say nothing about single pairs.
- **A network I type**: `PDPK1 -> AKT1`, `TBK1 -| AKT1`, `AKT = AKT1, AKT2` for a boxed group. It is laid out automatically.
- **KEGG, or my own files**: the list holds 13 KEGG maps that the Bioconductor package [KEGGgraph](https://github.com/Accio/KEGGgraph) carries as examples (PMID 19307239). They are read from that package's repository when opened and are not stored here. Eleven of them date from 2008 or 2009, and the year is shown on the map. For current KEGG maps, open your own KGML files, several at once or as a zip; `tools/get_kegg_maps.R` downloads a list of them for academic users. KEGG does not allow other web pages to fetch its maps, its download service is for academic use, and it asks academic users who provide services with KEGG to get a license, so do not add KEGG files to this repository. WikiPathways .gpml files open the same way. Gene IDs that are not in the built-in table are looked up at MyGene.info.

For boxes by group or by sample, colors are a z-score against all samples shown, the change from the reference group, or low to high within each gene. Up to two more tables (protein, phosphosites, kinase activity; text or Excel) add rows of boxes; their columns are sample names or group names. When a gene has several rows in such a table, the most variable one is used and named on hover.

Colors show the data, but arrows come from the pathway. An arrow does not mean that the data show activation.

WikiPathways sometimes gives a gene its nickname's other gene. 48 nodes in 35 pathways were corrected after checking what they are linked to: PDK1 to PDPK1 next to AKT and PI3K, MST1 to STK4 in Hippo pathways, and p38, MEK1, TAK1, ASK1, p53, GR, ER, AR and PSA in single pathways. Others may remain; hovering a gene shows which symbol its values come from.

The Heatmap tab can draw the same genes. It has a green, black and red palette, and separates row clusters with dashed lines.

## Gene features

The Gene features tab sets a fixed property of every gene (across) against its log2 fold change, or the size of the change (up). The line is the median of groups of genes; a feature with few values, such as yes or no, shows one column for each. The line runs from the first gene to the last: groups are of about equal size in the middle and smaller toward the ends (20 genes or more), and dashed ends carry on the slope of the outermost 100 genes to the last gene. The dashed part is a projection, not a measurement. Without "Trend line across the full range", only groups of equal size are drawn, and the line stops at the middle gene of the outermost groups. Two sets of features are compared with the change: the Spearman correlation with its 95% interval, the same with average expression held fixed, and the medians of the genes that are higher, lower or do not pass. "Look up and label these genes" lists the values for genes you name.

### Initial features

| Feature | Source |
| --- | --- |
| Number of exons, gene length pre-splice (with introns), gene length mature RNA | One transcript per gene. Human: Ensembl 113 canonical transcript (PMID 39656687). Mouse: Ensembl 96 (PMID 30407521), the best annotated transcript with the longest coding sequence |
| Gene essentiality, for all 1,178 cell lines or one of 22 cancer types; shared gene dependency | DepMap Public 24Q4, CC BY 4.0 (PMID 28753430, 34930405), from the DepMap-Explorer release. Essentiality is the gene effect with the sign turned: 1 is the typical essential gene, 0 no effect. Shared dependency is the percentage of cell lines with an effect of 0.5 or more. Mouse genes take the value of their human counterpart |
| Centrality: number of partners, betweenness, eigenvector | Worked out in the STRING v11 network of each species, CC BY 4.0 (PMID 30476243), as filtered for JUMPn (PMID 34747401). Only centralities are stored, not the links |
| Average expression | Your data |

### Supplementary gene features

194 features of 19,444 human protein-coding genes, from the lab's gene feature table: gene structure (21), sequence composition (23), genomic context (6), evolution and constraint (36), regulation (33), expression (20), protein (22), network and function (17), disease and translation (16). They can be filtered by group or name and ordered by strength. Each one lists what it is, its source, its papers with PMID and its license, in the tab and in the Excel file.

- The table holds 204 columns beside the Ensembl ID. Ten of them are identifiers (symbol, HGNC, Entrez, UniProt and transcript IDs, transcript source, gene set status, start, end, strand) and are not compared.
- Chromosome, top tissue and top cell type have no order, so they are tested with the Kruskal-Wallis test and given a rank correlation ratio from 0 to 1, without a sign.
- P values are adjusted across the supplementary features as a set of their own.
- Mouse genes take the values of their human counterpart.
- **Licenses differ.** Most sources are CC BY 4.0, CC0 or MIT. *Regulators bound at the promoter* comes from ReMap 2022, which is CC BY-NC 4.0: **non-commercial use only**. *Mean AlphaMissense pathogenicity* is CC BY 4.0 on its Zenodo record, but the file itself says CC BY-NC-SA 4.0. For gene age, CEGv2, NEGv1 and the FDA target list the repositories state no clear license.
- To rebuild: `python3 tools/make_supplementary_features.py gene_features.csv data_dictionary.csv data`. Names and scales are in `tools/supplementary_names.tsv`, the papers in `tools/supplementary_references.tsv`.

### Reading the results

- **Judge by the size of a correlation, not its P value.** With thousands of genes, 0.03 can have a tiny P value and mean nothing.
- **Features go together.** Genes with many exons are long; essential genes are highly expressed and well connected; the conservation scores measure nearly the same thing. Much-studied genes have more known links, variants and papers.
- **Long transcripts collect more RNA-seq reads,** so long genes pass the cutoffs more easily.
- The initial tables (`data/genefeat_human.js`, `data/genefeat_mouse.js`, `data/depmap_lineage.js`, 2.4 MB) and the supplementary one (`data/genefeat_more_list.js`, `data/genefeat_more.js`, 7.7 MB) load when the tab is opened. `tools/make_gene_features.py` rebuilds the initial ones.

## Protein metrics

The Protein Metrics tab works like Gene Metrics, for translation and protein. It sets 130 metrics against the change in translation efficiency, in Ribo-seq or in RNA-seq when both assays are loaded, and otherwise against the fold change of the comparison, which is the protein change for proteomics.

| Group | Metrics | Source |
|---|---|---|
| Translation (18) | usual translation efficiency, untranslated region lengths, GC content and folding, upstream reading frames, Kozak context, codon measures, mRNA half-life | supplementary gene metrics |
| Degradation (8) | percent of the protein broken down per hour in B cells, NK cells, monocytes, hepatocytes and mouse neurons | Mathieson 2018, PMID 29449567, CC BY 4.0 |
| | the same in growing HeLa cells | Zecha 2018, PMID 29414762 |
| | percent left after 8 h without protein synthesis, and short-lived or not, in four human cell lines | Li 2021, PMID 34626566 |
| Protein (23) | length, charge, disorder, abundance, domains, phosphosites, interactions | supplementary gene metrics |
| Codons (61), amino acids (20) | use per 1,000 | APPRIS transcripts of GENCODE, PMID 34755885 |

- **Second correlation:** holds average expression, coding length or GC at third codon positions fixed. Use the last one for codons, because codon use follows GC content.
- **Mouse data:** lengths, GC content, upstream reading frames and codons come from mouse sequences; other metrics are those of the human counterpart.
- **Degradation rates were measured in other cells.** They say how fast a protein is normally turned over, not that its degradation changed in your data. Rates of 0 are proteins published as too stable to measure. Studies are kept apart and never averaged. Rank correlations between B cells, NK cells and monocytes are 0.60 to 0.67, and with HeLa 0.37 to 0.41.
- **Checks:** on the 13,000 human genes where both use the same transcript, lengths and upstream reading frames match the supplementary table. A planted effect of one codon is found and stays with GC held fixed; simulated data without one show none.
- **Not possible here:** codon pausing, three-base rhythm and new reading frames need the aligned reads.

`data/degrade.js` was built from the half-lives deposited in [Zenodo 14827610](https://zenodo.org/records/14827610) and the curated files of the [Protein half-life explorer](https://github.com/EdwardWang01/Protein-Half-life-webpage) (MIT).

## On an iPhone

The page works in Safari and other browsers on an iPhone or iPad with iOS 17.5 or later.

- Data and comparison settings fold into one button, so results come first. The row of tabs stays at the top; the button beside it lists all views.
- Tap a point for its values. Tap it again to open the gene.
- Figures, tables and reports go to the share sheet, to save to Files or Photos or send on.
- To keep it on the Home Screen: Share, then Add to Home Screen.
- A phone has less memory than a computer. Large data sets, and methods that take long, are better run on a computer.

`phone.js` holds this behavior, and the last style block in `index.html` its layout.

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

## EASY-Pickings gene sets

Choose "EASY-Pickings" in any gene set menu. The page then reads the newest sets and cards from the [EASY-Pickings repository](https://github.com/shawlab-moffitt/EASY-Pickings) (`agent/cards.json`), once per visit. After a push there, this page needs no update; GitHub can take about five minutes to show the new files. Nothing about your data is sent.

- **Species:** mouse data use the mouse sets and human data the human sets, with no conversion.
- **Cards:** GSEA, Pathways, Set scores and Time course show what a set means, what else could cause it, what it cannot tell you and what would confirm it. A card says when it is a draft, when the set did not pass, and when the set was made from the study you are looking at.
- **Chat:** the assistant receives the card with each set that passes, under the collection name `pickings`.
- **Version:** the methods page, the report and saved workbooks name the version that was read.
- **Without internet,** or if GitHub does not answer, the page says so. The .gmt files of EASY-Pickings still open with "My .gmt file…".

### Add a result to EASY-Pickings

The tab **Add to EASY-Pickings** saves a finished comparison, or a whole time course, as one study file (`.zip`). Put it into the `new_studies` folder of EASY-Pickings and run `update.command` there; that adds the sets and rebuilds the whole library. In Chrome and Edge, a second button saves the file straight into that folder.

#### Review in a Google Sheet first

"Send to the staging sheet" puts each gene set of a study in one row of a Google Sheet, with its genes, source and card texts. Correct the texts there and set the status to `Accept`, `Hold` or `Reject`. `update.command` in EASY-Pickings then takes only the accepted sets and marks them `In library`.

- **Set up once:** open **Connect the sheet** in the tab and follow the five steps. You put `tools/staging.gs` into the sheet yourself and deploy it as a web app. It can reach that one spreadsheet only, adds two tabs and leaves the others alone.
- **No Google sign-in here.** The page sends the study to the script's address with a key. The key stays in the open page; it is kept in the browser only if you tick "Remember the key". The chat never sees it.
- **The full data travel too.** Every tested gene is stored in a hidden tab, in pieces, with a checksum, because the library rebuilds the sets from it.
- **Sending a study again** replaces its rows while all of them are still `Waiting`, and keeps your notes. Once a set was reviewed, the sheet refuses.
- **Another sheet:** change the link and address in the tab. The link that a new visitor starts with is in `staging.js`. Never put a key in that file: it is public.
- **Tests** run the script against a stand-in for Google Sheets: `node tests/run.js staging`.

- **The file holds** `study.json` (source, groups, sets and their cards), `all_comparisons.csv` (fold change, P and FDR of every tested gene) and `methods.txt`. It holds no expression values and no sample names.
- **The sets follow the library's rule:** FDR below 5% and at least 1.5-fold, 10 to 200 genes. The cutoffs in the left panel are not used, so sets from different studies stay comparable.
- **Time courses** give one set for each pattern, such as `0hr_2hrNC_8hrUP`. Genes with an unclear step are left out.
- **Needed:** a PMID or a public data number, a citation, the cells and a topic. The page warns about few samples, outliers, a possible batch, and sets that the library already has.
- **Meaning:** write the cards yourself, leave them empty, or let the chat's model draft them. Drafts are marked with the model's name.
- **Data types:** RNA-seq, microarray and proteomics for now.

## Scatter plots and Excel files

The Scatter tab plots any two of: a gene, a sample table column, RNA age, age acceleration or an immune score. Two sets of numbers give a scatter plot with a correlation, numbers and groups give box plots, and two sets of groups give a table of counts with a chi-square test.

**Density of points.** The volcano, MA and average expression plots, Gene Metrics, Protein Metrics and Translation have a "Point colors" menu, and the Scatter tab has "Density of points" under "Color by". It colors each point by how crowded its surroundings are, as flow cytometry plots do, from few (dark purple) to many (yellow), with the densest points on top. The density is a Gaussian kernel density of the points as drawn, relative to the densest place in that plot, so colors can't be compared between two plots. Higher and lower genes are then not colored; labels and cutoff lines stay.

GSEA, Pathways, Pathway map, RNA age and Scatter save Excel workbooks. A second sheet, About, records the data set, comparison, settings and date. Gene names are stored as text, so Excel does not turn names such as MARCH1 into dates.

## Agreement with R

Checked against limma 3.68, DESeq2 1.50, edgeR 4.10, GSVA 2.4, fgsea 1.36, preprocessCore/limma, immunedeconv and MCPcounter code.

| Method | Result |
|---|---|
| limma, with and without a covariate | t, P, adjusted P and B agree to about 1e-11 |
| DESeq2, five designs | same significant genes in four; 122 against 119 with two samples per group |
| Translation efficiency, 3,000 simulated genes, 12 samples, with and without a covariate | against PyDESeq2: fold changes within 0.005, 214 significant genes in both (215 here, 214 there); limma fold changes equal to least squares |
| TMM, upper quartile, size factors, quantile normalization | agree to about 1e-14 |
| ssGSEA, GSVA, z-score, PLAGE | agree to 2e-6 or better (PLAGE up to sign) |
| GSEA | enrichment scores identical; NES within 0.04; same 12 of 50 Hallmark sets at FDR 0.05 |
| MCP-counter, ESTIMATE | agree to about 1e-11 |
| limma F-test and pairwise tests, four groups, with and without a batch column | F, t and P agree to about 1e-12 |
| RNAAgeCalc 1.1.2, 94 models, with FPKM, counts and missing genes | agree to 0.0003 years |
| WGCNA 1.74 with dynamic tree cut, four data sets, nine settings each | topological overlap within 5e-7; same clusters (adjusted Rand index 0.993 or more) |
| Wilcoxon, t-test, Kruskal-Wallis, ANOVA, hypergeometric | agree to about 1e-14 |

Differences from EASY: DESeq2 is fitted on the two groups being compared, not on all samples; GSEA P values come from up to 10,000 permutations, so they do not go below about 1e-4; a set gets no P value when fewer than 20 random sets move in its direction, where fgsea also reports none; mouse genes use human sets through orthologs; recount3 data are read counts for coding and long non-coding genes.

## Third-party content

`data/signatures.js` holds marker lists from MCP-counter (GPL-3) and ESTIMATE (GPL-2, via immunedeconv). `data/rnaage.js`, `data/rnaagec.js` and `data/genelen.js` hold coefficients and gene lengths from RNAAgeCalc (GPL-2). `data/wpmaps.js` holds WikiPathways content (CC0; please cite PMID 37941138). `data/font.js` holds the Inter font (SIL Open Font License 1.1). Gene sets come from Easy-App and keep the terms of their sources, such as MSigDB.
