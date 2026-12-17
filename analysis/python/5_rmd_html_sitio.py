#!/usr/bin/env python3
"""Integra en el sitio los informes HTML generados desde los .Rmd.

Trabaja sobre las dos carpetas de informes:

- pages/estadistica/descriptiva/ (27 informes, desde analysis/R/)
- pages/estadistica/inferencial/ (6 informes, desde "analysis/R Inferencial/")

Para cada una: inyecta la barra superior y el pie del sitio en cada informe,
enlaza assets/css/rmd-pagina.css, construye index.html y sustituye los enlaces
de RPubs de la página padre por los informes locales correspondientes.

Uso desde la raíz del repositorio:

    python3 analysis/python/5_rmd_html_sitio.py
"""

import html
import json
import re
import shutil
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
PAGES = RAIZ / "pages" / "estadistica"
VARIABLES = RAIZ / "analysis" / "data" / "variables_estadistica.json"

PREFIJO = "../../../"
CSS_HREF = f"{PREFIJO}assets/css/rmd-pagina.css"

GRUPOS_DESCRIPTIVA = [
    ("Nominal", "Cualitativas nominales", "Categorías sin orden natural: se cuentan los pozos de cada categoría."),
    ("Ordinal", "Cualitativas ordinales", "Categorías con orden: moda y mediana categórica, nunca promedios de códigos."),
    ("Discreta", "Cuantitativas discretas", "Valores que se cuentan: días equivalentes y pozos por campo."),
    ("Continua", "Cuantitativas continuas", "Mediciones resumidas con tendencia central, dispersión y forma."),
]

# Enlaces de RPubs de las tarjetas de modelos de estadistica-inferencial.html.
# La tarjeta "Modelo Uniforme" no tiene .Rmd equivalente todavía: apunta al índice.
RPUBS_INFERENCIAL = {
    "1479814": "Modelo_Binomial_Estado_Operacional",
    "1479820": "index",
    "1479822": "Modelo_Exponencial_Produccion_Agua_v2",
    "1479823": "Modelo_Normal_Concentracion_Metano_v2",
    "1479824": "Modelo_LogNormal_Produccion_Petroleo_v2",
    "1479825": "Modelo_Poisson_y_Geometrico_v2",
}

ESTILO_INDICE = """  <style>
    .indice-hero { padding: 56px 0 8px; }
    .indice-hero h1 { font-family: var(--serif); font-size: clamp(34px, 5vw, 56px); font-weight: 500; letter-spacing: -0.02em; }
    .indice-grupo { margin-top: 44px; }
    .indice-grupo .grupo-variables-conteo { margin-left: 10px; }
    .indice-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; margin-top: 18px; }
    .indice-card { display: flex; flex-direction: column; gap: 6px; min-height: 108px; padding: 16px; background: #fff; border: 1px solid var(--line); border-radius: 10px; text-decoration: none; color: var(--ink); transition: transform .2s var(--ease), box-shadow .2s var(--ease); }
    .indice-card:hover { transform: translateY(-2px); box-shadow: 0 6px 14px -4px rgba(11, 34, 30, .16); }
    .indice-card:focus-visible { outline: 2px solid var(--oil); outline-offset: 2px; }
    .indice-card-tipo { font-size: 10px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--oil); }
    .indice-card-nombre { font-family: var(--serif); font-size: 17px; line-height: 1.3; }
    .indice-card-flecha { margin-top: auto; font-size: 11px; font-weight: 600; color: var(--oil-deep); }
  </style>"""


def titulo_de(texto):
    encontrado = re.search(r"<title>(.*?)</title>", texto, re.S)
    return html.unescape(encontrado.group(1).strip()) if encontrado else None


def marco(enlace_pagina, etiqueta_pagina, etiqueta_indice):
    """>Barra superior y pie del sitio, con los enlaces propios de la carpeta."""
    topbar = f"""<header class="rmd-topbar">
  <a class="rmd-brand" href="{PREFIJO}index.html">
    <span class="rmd-brand-word">Terra</span>
    <span class="rmd-brand-caption">Proyecto de Estadística</span>
  </a>
  <nav class="rmd-topnav" aria-label="Navegación">
    <a href="{enlace_pagina}">{etiqueta_pagina}</a>
    <a class="rmd-topnav-current" href="index.html" aria-current="page">{etiqueta_indice}</a>
  </nav>
</header>"""
    footer = f"""<footer class="rmd-footer">
  <div class="rmd-footer-inner">
    <p>Proyecto académico · Brasil, enero de 2023 · Grupo Brasil</p>
    <p><a href="{enlace_pagina}">Volver a {etiqueta_pagina}</a> · <a href="index.html">Índice de informes</a></p>
  </div>
</footer>"""
    return topbar, footer


def inyectar_marco(texto, topbar, footer):
    """Añade barra, pie y CSS del sitio a un HTML de R Markdown (idempotente)."""
    if "rmd-topbar" in texto:
        return texto
    texto = texto.replace(
        "</head>", f'<link rel="stylesheet" href="{CSS_HREF}">\n</head>', 1
    )
    texto = re.sub(
        r"(<body[^>]*>)",
        lambda m: m.group(1) + "\n" + topbar,
        texto,
        count=1,
    )
    return texto.replace("</body>", footer + "\n</body>", 1)


def informes(carpeta):
    """slug -> título, leyendo los HTML ya generados."""
    datos = {}
    for archivo in sorted(carpeta.glob("*.html")):
        if archivo.name == "index.html":
            continue
        titulo = titulo_de(archivo.read_text(encoding="utf-8"))
        if titulo:
            datos[archivo.stem] = titulo
    return datos


def subtipos():
    """título del informe -> subtipo, desde variables_estadistica.json."""
    datos = json.loads(VARIABLES.read_text(encoding="utf-8"))
    return {v["traduccion"]: v["subtipo"] for v in datos["variables"]}


def escribir_indice(carpeta, hero, grupos, tipo_por_titulo, etiqueta_pagina, enlace_pagina):
    titulos = informes(carpeta)
    por_grupo = {}
    for slug, titulo in titulos.items():
        por_grupo.setdefault(tipo_por_titulo.get(titulo, "Otros"), []).append((slug, titulo))

    bloques = []
    for clave, nombre_grupo, descripcion in grupos:
        items = por_grupo.get(clave, [])
        if not items:
            continue
        tarjetas = "\n".join(
            f'          <a class="indice-card" href="{slug}.html">'
            f'<span class="indice-card-tipo">{html.escape(clave)}</span>'
            f'<span class="indice-card-nombre">{html.escape(titulo)}</span>'
            f'<span class="indice-card-flecha" aria-hidden="true">Ver informe →</span></a>'
            for slug, titulo in items
        )
        bloques.append(
            f'        <div class="indice-grupo">\n'
            f'          <h2 class="grupo-variables-titulo">{html.escape(nombre_grupo)} '
            f'<span class="grupo-variables-conteo">{len(items)} variables</span></h2>\n'
            f'          <p class="grupo-variables-descripcion">{html.escape(descripcion)}</p>\n'
            f'          <div class="indice-grid">\n{tarjetas}\n          </div>\n'
            f'        </div>'
        )

    (carpeta / "index.html").write_text(f"""<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="{html.escape(hero['descripcion'])}">
  <title>{html.escape(hero['titulo'])} · Terra</title>
  <link rel="stylesheet" href="{PREFIJO}assets/css/styles.css">
  <link rel="stylesheet" href="{PREFIJO}assets/css/estadistica.css">
  <link rel="stylesheet" href="{PREFIJO}assets/css/paginas.css">
{ESTILO_INDICE}
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="{PREFIJO}index.html" aria-label="Terra, inicio">
        <span class="brand-word">Terra</span>
        <span class="brand-caption">Proyecto de Estadística</span>
      </a>
      <nav class="site-nav" aria-label="Navegación principal">
        <a href="{enlace_pagina}">{html.escape(etiqueta_pagina)}</a>
        <a href="index.html" aria-current="page">{html.escape(hero['indice'])}</a>
      </nav>
    </div>
  </header>

  <main id="contenido">
    <section class="section indice-hero">
      <div class="container">
        <p class="section-kicker">{html.escape(hero['kicker'])}</p>
        <h1 id="indice-titulo">{html.escape(hero['titulo'])}</h1>
        <p class="page-lead">{html.escape(hero['descripcion'])}</p>
{chr(10).join(bloques)}
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-row">
      <div>
        <p class="footer-location">Proyecto académico · Brasil, enero de 2023</p>
      </div>
      <div>
        <p class="footer-label">Fuente</p>
        <p>ANP (Brasil) · Informes generados con R Markdown</p>
      </div>
    </div>
  </footer>
</body>
</html>
""", encoding="utf-8")


def reemplazar_rpubs(paginas, mapa_url_slug, prefijo):
    for pagina in paginas:
        texto = pagina.read_text(encoding="utf-8")
        for url, slug in mapa_url_slug.items():
            destino = f"{prefijo}{slug}.html"
            texto = texto.replace(
                f'href="https://rpubs.com/Alejandra_/{url}" target="_blank" rel="noopener"',
                f'href="{destino}"',
            )
            texto = texto.replace(f"https://rpubs.com/Alejandra_/{url}", destino)
        texto = texto.replace(">Ver en RPubs<", ">Ver informe<")
        pagina.write_text(texto, encoding="utf-8")


def limpiar(carpeta):
    for sub in carpeta.glob("*_files"):
        shutil.rmtree(sub)
    for log in carpeta.glob("_registro_knit*.txt"):
        parcial = "parcial" in log.stem
        destino = RAIZ / "analysis" / "R" / f"knit_{carpeta.name}{'_parcial' if parcial else ''}.log"
        log.replace(destino)


def procesar_descriptiva():
    carpeta = PAGES / "descriptiva"
    enlace_pagina, etiqueta_pagina, etiqueta_indice = (
        "../estadistica.html", "Estadística descriptiva", "Análisis por variable",
    )
    topbar, footer = marco(enlace_pagina, etiqueta_pagina, etiqueta_indice)

    for archivo in sorted(carpeta.glob("*.html")):
        if archivo.name == "index.html":
            continue
        texto = archivo.read_text(encoding="utf-8")
        nuevo = inyectar_marco(texto, topbar, footer)
        if nuevo != texto:
            archivo.write_text(nuevo, encoding="utf-8")

    escribir_indice(
        carpeta,
        {
            "kicker": "04 / Análisis estadístico · Descriptiva",
            "titulo": "Análisis por variable.",
            "descripcion": "27 informes individuales de estadística descriptiva, uno por variable de la "
                           "producción terrestre de petróleo en Brasil (enero de 2023), generados desde "
                           "R Markdown y agrupados por tipo de medición.",
            "indice": "Análisis por variable",
        },
        GRUPOS_DESCRIPTIVA,
        subtipos(),
        etiqueta_pagina,
        enlace_pagina,
    )

    # RPubs -> informes locales, usando la tabla de variables como fuente del mapeo.
    pagina_estadistica = PAGES / "estadistica.html"
    pagina_indicadores = PAGES / "indicadores-tabla.html"
    texto = pagina_estadistica.read_text(encoding="utf-8") + pagina_indicadores.read_text(encoding="utf-8")
    pares = re.findall(r'<th scope="row">([^<]+)</th>.*?rpubs\.com/Alejandra_/(\d+)', texto, re.S)
    slug_por_titulo = {titulo: slug for slug, titulo in informes(carpeta).items()}
    mapa = {}
    for nombre, url in pares:
        slug = slug_por_titulo.get(html.unescape(nombre.strip()))
        if slug:
            mapa[url] = slug
    reemplazar_rpubs([pagina_estadistica, pagina_indicadores], mapa, "descriptiva/")
    limpiar(carpeta)
    print(f"Descriptiva: {len(informes(carpeta))} informes · {len(mapa)} enlaces de RPubs sustituidos")


def procesar_inferencial():
    carpeta = PAGES / "inferencial"
    enlace_pagina, etiqueta_pagina, etiqueta_indice = (
        "../estadistica-inferencial.html", "Estadística inferencial", "Modelos inferenciales",
    )
    topbar, footer = marco(enlace_pagina, etiqueta_pagina, etiqueta_indice)

    for archivo in sorted(carpeta.glob("*.html")):
        if archivo.name == "index.html":
            continue
        texto = archivo.read_text(encoding="utf-8")
        nuevo = inyectar_marco(texto, topbar, footer)
        if nuevo != texto:
            archivo.write_text(nuevo, encoding="utf-8")

    titulos = informes(carpeta)
    escribir_indice(
        carpeta,
        {
            "kicker": "04 / Análisis estadístico · Inferencial",
            "titulo": "Modelos inferenciales.",
            "descripcion": "6 informes de estadística inferencial sobre las variables de producción "
                           "terrestre en Brasil (enero de 2023): ajuste de modelos de probabilidad, "
                           "estimación y bondad de ajuste, generados desde R Markdown.",
            "indice": "Modelos inferenciales",
        },
        [("Inferencial", "Modelos de probabilidad",
          "Un informe por modelo: distribución ajustada, estimación de parámetros y evaluación de la bondad de ajuste.")],
        {titulo: "Inferencial" for titulo in titulos.values()},
        etiqueta_pagina,
        enlace_pagina,
    )

    reemplazar_rpubs([PAGES / "estadistica-inferencial.html"], RPUBS_INFERENCIAL, "inferencial/")
    limpiar(carpeta)
    print(f"Inferencial: {len(titulos)} informes · {len(RPUBS_INFERENCIAL)} enlaces de RPubs sustituidos")


def main():
    procesar_descriptiva()
    procesar_inferencial()


if __name__ == "__main__":
    main()
