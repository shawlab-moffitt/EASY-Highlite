# EASY-Highlite

A browser-only version of [EASY](https://github.com/shawlab-moffitt/Easy-App) for gene expression analysis, with an AI chat at the bottom of the page that can run the analyses, find public data and explain results. No server is needed.

To publish it, push this repository and choose Settings, Pages, Deploy from a branch, `main`, `/ (root)`. The page will be at https://shawlab-moffitt.github.io/EASY-Highlite/. Opening `index.html` from a folder also works, but online lookups may not.

- `index.html` page, `app.js` interface, `stats.js` statistics, `symbols.js` gene symbols, `highlite.js` chat assistant (no libraries)
- `data/` example data and gene sets; each file loads only when chosen

## EASY-highlite, the chat at the bottom of the page

The summary on the Highlite tab uses fixed rules in the browser and no AI. The chat needs a model:

- on your own site, each visitor connects one with the Model button. OpenAI is preset (`gpt-6-luna`, Chat Completions with reasoning off), so only an API key is needed. "Reason between steps" switches to OpenAI's Responses API. Claude, or an OpenAI-compatible server such as Ollama, also works. The service and model are remembered in the browser; the key never is. A local server must allow requests from the page's address; for Ollama set `OLLAMA_ORIGINS`. The model must support tool calls.
- inside Claude, it uses the viewer's own Claude account.

| It can | How |
|---|---|
| Run analyses | choose the comparison, limma or DESeq2, normalization, filters, subsets, covariates and cutoffs; build groups from sample titles; GSEA, pathways, gene set scores, immune scores, correlations; open any plot |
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
| Wilcoxon, t-test, Kruskal-Wallis, ANOVA, hypergeometric | agree to about 1e-14 |

Differences from EASY: DESeq2 is fitted on the two groups being compared, not on all samples; GSEA P values come from up to 10,000 permutations, so they do not go below about 1e-4; mouse genes use human sets through orthologs; recount3 data are read counts for coding and long non-coding genes.

## Third-party content

`data/signatures.js` holds marker lists from MCP-counter (GPL-3) and ESTIMATE (GPL-2, via immunedeconv). Gene sets come from Easy-App and keep the terms of their sources, such as MSigDB.
