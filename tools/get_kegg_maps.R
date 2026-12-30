# Downloads current KEGG pathway maps (KGML files) for your own academic work and
# puts them in one zip file. Open that zip on the Pathway map tab of EASY-highlite:
# Pathway from -> "KEGG, or my own files" -> Open files.
#
# KEGG's download service (rest.kegg.jp) is for academic use by academic users.
# KEGG data are copyright Kanehisa Laboratories: do not put the files in a public
# repository or on a website. Terms: https://www.kegg.jp/kegg/legal.html
#
# Needs only R. Run with: Rscript get_kegg_maps.R      (or source() it in RStudio)

organism <- "hsa"   # "hsa" for human, "mmu" for mouse

# Pathway numbers to get. Find more at https://www.kegg.jp/kegg/pathway.html
pathways <- c(
  "04010",  # MAPK signaling
  "04012",  # ErbB signaling
  "04014",  # Ras signaling
  "04064",  # NF-kappa B signaling
  "04066",  # HIF-1 signaling
  "04068",  # FoxO signaling
  "04110",  # Cell cycle
  "04115",  # p53 signaling
  "04150",  # mTOR signaling
  "04151",  # PI3K-Akt signaling
  "04152",  # AMPK signaling
  "04210",  # Apoptosis
  "04310",  # Wnt signaling
  "04330",  # Notch signaling
  "04350",  # TGF-beta signaling
  "04370",  # VEGF signaling
  "04390",  # Hippo signaling
  "04620",  # Toll-like receptor signaling
  "04630",  # JAK-STAT signaling
  "04660",  # T cell receptor signaling
  "05200"   # Pathways in cancer
)

out <- file.path(getwd(), paste0("kegg_maps_", organism, "_", Sys.Date()))
dir.create(out, showWarnings = FALSE)
failed <- character()

for (p in pathways) {
  id <- paste0(organism, p)
  file <- file.path(out, paste0(id, ".xml"))
  if (file.exists(file) && file.size(file) > 500) next
  ok <- tryCatch({
    download.file(paste0("https://rest.kegg.jp/get/", id, "/kgml"), file, quiet = TRUE, mode = "wb")
    any(grepl("<pathway", readLines(file, n = 20, warn = FALSE), fixed = TRUE))
  }, error = function(e) FALSE, warning = function(w) FALSE)
  if (ok) message("Got ", id) else { failed <- c(failed, id); unlink(file) }
  Sys.sleep(0.5)  # KEGG allows at most three requests a second
}

files <- list.files(out, pattern = "[.]xml$")
if (!length(files)) stop("No map could be downloaded. Check your connection, or whether KEGG is reachable.")
zipfile <- paste0(out, ".zip")
old <- setwd(out)
zipper <- Sys.which("zip")
made <- nzchar(zipper) && suppressWarnings(utils::zip(zipfile, files, flags = "-q9X", zip = zipper)) == 0
setwd(old)
if (made) {
  message("\n", length(files), " maps are in ", zipfile)
} else {  # Windows without Rtools has no zip program
  message("\n", length(files), " maps are in the folder ", out,
          "\nThis computer has no zip program, so select all the files in that folder instead of a zip.")
}
if (length(failed)) message("Not found: ", paste(failed, collapse = ", "))
