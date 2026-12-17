# Renderiza informes .Rmd a HTML autocontenido dentro de pages/estadistica/.
# Uso, desde la raíz del proyecto:
#   Rscript analysis/R/knit_informes.R
#   Rscript analysis/R/knit_informes.R --rmd "analysis/R Inferencial" --out pages/estadistica/inferencial
#   Rscript analysis/R/knit_informes.R --filtro "^(latitud|longitud)$"

raiz <- normalizePath(".")

args <- commandArgs(trailingOnly = TRUE)
valor <- function(flag, defecto) {
  i <- match(flag, args)
  if (!is.na(i) && length(args) > i) args[i + 1] else defecto
}

rmd_dir <- file.path(raiz, valor("--rmd", "analysis/R"))
out_dir <- file.path(raiz, valor("--out", "pages/estadistica/descriptiva"))
filtro  <- valor("--filtro", "")
csv     <- file.path(raiz, "analysis", "data", "2023_01_producao_Terra.csv")
csv_local <- file.path(rmd_dir, "2023_01_producao_Terra.csv")

dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)

if (!requireNamespace("gt", quietly = TRUE)) {
  install.packages("gt", repos = "https://cloud.r-project.org")
}

# Varios .Rmd leen el CSV desde su propia carpeta: se copia solo durante el knit.
if (file.exists(csv) && !file.exists(csv_local)) file.copy(csv, csv_local)

rmds <- sort(list.files(rmd_dir, pattern = "\\.Rmd$", full.names = TRUE))

if (nzchar(filtro)) {
  rmds <- rmds[grepl(filtro, sub("\\.Rmd$", "", basename(rmds)))]
}
registro <- character(0)

for (f in rmds) {
  nombre <- sub("\\.Rmd$", "", basename(f))
  estado <- tryCatch({
    rmarkdown::render(
      input       = f,
      output_file = paste0(nombre, ".html"),
      output_dir  = out_dir,
      quiet       = TRUE,
      envir       = new.env(parent = globalenv())
    )
    "OK"
  }, error = function(e) paste0("ERROR: ", conditionMessage(e)))
  registro <- c(registro, paste(nombre, estado, sep = " | "))
  cat(registro[length(registro)], "\n")
}

writeLines(registro, file.path(out_dir,
  if (nzchar(filtro)) "_registro_knit_parcial.txt" else "_registro_knit.txt"))
cat("\nListo:", sum(grepl("\\| OK$", registro)), "de", length(registro), "archivos.\n")

if (file.exists(csv_local)) file.remove(csv_local)
