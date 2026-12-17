<h1 align="center">Terra · Análisis estadístico de la producción terrestre de hidrocarburos en Brasil</h1>

<p align="center">
  <a href="index.html"><img alt="HTML5" src="https://img.shields.io/badge/HTML5-sem%C3%A1ntico-E34F26?logo=html5&logoColor=white"></a>
  <a href="assets/css/styles.css"><img alt="CSS3" src="https://img.shields.io/badge/CSS3-responsive-1572B6?logo=css3&logoColor=white"></a>
  <a href="assets/js"><img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-vanilla%20ES2020-F7DF1E?logo=javascript&logoColor=black"></a>
  <a href="analysis/python/1_preprocesamiento_mapa.py"><img alt="Python" src="https://img.shields.io/badge/Python-pandas-3776AB?logo=python&logoColor=white"></a>
  <a href="analysis/R"><img alt="R Markdown" src="https://img.shields.io/badge/R%20Markdown-informes-276DC3?logo=r&logoColor=white"></a>
  <a href="pages/mapa/mapa_pozos_brasil_anp.html"><img alt="Leaflet" src="https://img.shields.io/badge/Leaflet-autoalojado-199900?logo=leaflet&logoColor=white"></a>
  <a href="assets/js/plotly.min.js"><img alt="Plotly" src="https://img.shields.io/badge/Plotly-2.35.2-3F4F75?logo=plotly&logoColor=white"></a>
</p>

Sitio web académico que analiza la **producción terrestre de petróleo y gas natural en Brasil** a partir de los datos abiertos de la ANP correspondientes a **enero de 2023**. El proyecto recorre la estadística descriptiva, la estadística inferencial, la regresión, el machine learning y la visualización geoespacial de los pozos, con una página por bloque y un informe local por variable.

Es un sitio **estático, sin frameworks ni paso de compilación**: HTML, CSS y JavaScript puro, con scripts de Python (pandas, NumPy, SciPy) que preprocesan el CSV de origen y generan los JSON que consume el front-end, e informes en **R Markdown** renderizados a HTML con el mismo diseño del sitio.

---

## Contenido del sitio

| Página | Qué muestra |
| --- | --- |
| [`index.html`](index.html) | Portada con video de fondo y las secciones de misión, visión y motivación. |
| [`pages/general/introduccion.html`](pages/general/introduccion.html) | Planteamiento del problema y objetivos (general + 3 específicos), cargados desde `analysis/data/contexto.json`. |
| [`pages/general/mapa.html`](pages/general/mapa.html) | Mapa interactivo de los pozos terrestres de Brasil (5.308 pozos, agrupación de marcadores, búsqueda y popups), incrustado desde el visor R/Leaflet `pages/mapa/mapa_pozos_brasil_anp.html`. |
| [`pages/estadistica/estadistica.html`](pages/estadistica/estadistica.html) | Estadística descriptiva: resumen en cifras, población y muestra, tabla de variables (27 analizadas), análisis por tipo de variable con enlace a los 27 informes, TDF y GDF, indicadores de óleo, gas y agua, y resumen por Estado. |
| [`pages/estadistica/descriptiva/`](pages/estadistica/descriptiva) | 27 informes por variable (9 nominales, 4 ordinales, 2 discretas y 12 continuas) en HTML autónomo, generados desde los `.Rmd` de `analysis/R/`. |
| [`pages/estadistica/tabla-variables-completa.html`](pages/estadistica/tabla-variables-completa.html) · [`tabla-indicadores-completa.html`](pages/estadistica/tabla-indicadores-completa.html) | Vistas sueltas con la tabla completa de variables (45 variables) y la de indicadores (27), sin cabecera ni pie del sitio. |
| [`pages/estadistica/indicadores-tabla.html`](pages/estadistica/indicadores-tabla.html) | Tabla de indicadores abierta desde el botón de la sección 4.1.6. |
| [`pages/estadistica/estadistica-inferencial.html`](pages/estadistica/estadistica-inferencial.html) | Estadística inferencial: resumen y veredicto por modelo, VAD, modelo discreto, VAC, modelos continuos, tests de ajuste, probabilidades, estimación, tamaño muestral, segunda VAC (agua) y VAD (pozos por campo), χ² en submuestras y validación con el año 2023 completo. |
| [`pages/estadistica/inferencial/`](pages/estadistica/inferencial) | 6 informes de los modelos inferenciales (binomial, exponencial, normal, lognormal, Poisson/geométrico y análisis general). |
| [`pages/regresiones/regresion.html`](pages/regresiones/regresion.html) | 4.3.1 Regresión clásica: galería de modelos, identificación de x e y, pares de valores, dispersión, conjetura, comparación de indicadores con criterios comunes y restricciones. |
| [`pages/general/machine-learning.html`](pages/general/machine-learning.html) | 4.3.2 Machine learning multivariable: predicción de la producción continua (Random Forest) y de sus cambios (Gradient Boosting), con dictámenes, gráficas, tablas, notebooks de Colab y limitaciones. |
| [`pages/general/conclusiones.html`](pages/general/conclusiones.html) | Conclusiones descriptivas e inferenciales, limitaciones y trabajo futuro. |
| [`pages/general/herramientas.html`](pages/general/herramientas.html) | Software, fuente de datos y comandos exactos para reproducir el análisis. |

Las páginas del sitio comparten una **barra lateral colapsable** (estado persistido en `localStorage`), cabecera, pie con la fuente de datos y un diseño responsive con soporte de `prefers-reduced-motion`. Los informes de `descriptiva/` e `inferencial/` son documentos autónomos con la cabecera y el pie del sitio inyectados.

## Contenido estadístico

### 4.1 Estadística descriptiva (`pages/estadistica/estadistica.html`)

- Población: pozos terrestres de Brasil (N no fijado). Muestra: pozos con reporte en enero de 2023, n = 5.308 (5.471 registros). Los 143 pozos repetidos aportan a varios campos: sus volúmenes se suman y sus horas toman el máximo.
- Análisis de 27 variables (9 nominales, 4 ordinales, 2 discretas y 12 continuas), cada una con su informe local; la tabla completa documenta 45 variables con traducción, descripción, tipo, subtipo, dominio, rango observado, escala, fuente, unidad, válidos, nulos y ceros.
- Tablas descargables: `docs/descriptiva-brasil/documentos/Tabla_Variables_Brasil.xlsx` y `Tabla_Indicadores_Brasil.xlsx`.
- TDF con hᵢ = fᵢ / n para Estado (nominal), clase de crudo por API (ordinal), días de producción (discreta) y óleo (continua: clase {0} + clases de Sturges de igual ancho en log₁₀).
- GDF: barras, bastones, histograma con polígono en escala log₁₀ y ojiva sobre los límites superiores de clase.
- Indicadores de óleo, gas y agua (clase modal, atípicos con 1,5·RIC, CV solo en escala de razón) y de días, grado API y clase de crudo.
- Resumen descriptivo del óleo por Estado.

### 4.2 Estadística inferencial (`pages/estadistica/estadistica-inferencial.html`)

- Variable aleatoria discreta: **días completos de producción por pozo** (0–31 días, n = 5.308), con TDF, gráfica de barras y contraste de los modelos **binomial** y **beta-binomial** con test de ajuste chi-cuadrado.
- Variable aleatoria continua: **óleo por pozo productor** (n = 4.888, excluye ceros), con histogramas de frecuencia relativa y de densidad, conjetura del modelo y comparación de candidatos (**lognormal**, gamma, Weibull), parámetros estimados, ajuste gráfico y chi-cuadrado.
- Restricciones del modelo, cálculos de probabilidad, estimación puntual y por intervalos de confianza (sin corrección por población finita) y cálculo del tamaño muestral.
- Segunda VAC (agua por pozo: gamma frente a lognormal y Weibull), segunda VAD (pozos por campo: Poisson frente a binomial negativa), χ² en submuestras aleatorias de n = 300 y validación de los intervalos de enero con los 12 meses de 2023.
- Los 6 informes de los modelos viven en `pages/estadistica/inferencial/`.

### 4.3 Relación entre variables

- **4.3.1 Regresión clásica** (`pages/regresiones/regresion.html`): unidad = campo con óleo > 0 (n = 165). x = pozos del campo, y = óleo del campo (bbl/día). Se elige el modelo potencial ŷ = 8,818·x^1,057 (r = 0,801; sin campos con D de Cook > 1). Los modelos se comparan con criterios comunes: R² en ln y, error relativo mediano y campos influyentes. Para la múltiple con x₂ = gas natural total se recomienda la forma logarítmica, ŷ = 21,14·x₁^0,678·x₂^0,327 (R² = 0,809); el múltiple lineal (R² = 0,781) depende de cuatro campos.
- **4.3.2 Machine learning multivariable** (`pages/general/machine-learning.html`): predicción de la producción de óleo por pozo con Random Forest (regresión) y Gradient Boosting (clasificación) usando los 12 meses de 2023. Los resultados están en `analysis/data/ml_regresion.json` y `analysis/data/ml_clasificacion.json`, generados desde los notebooks de Google Colab enlazados en la página.
- **4.3.3 Serie de tiempo**: pendiente.

## Datos

| Indicador | Valor |
| --- | --- |
| Fuente | ANP (Brasil) — *Dados Abertos*, producción por pozo |
| Período | Enero 2023 (`2023/01`) |
| Registros | 5 471 |
| Pozos únicos | 5 308 |
| Estados con registros | 9 |
| Cuencas | 12 |
| Campos (campo principal) | 213 (el archivo crudo tiene 221) |
| Operadores | 39 |

Todos los JSON de ejecución viven en [`analysis/data/`](analysis/data). El CSV original se conserva en `analysis/data/2023_01_producao_Terra.csv` (separador `;`, decimal `,`, separador de miles `.`, codificación `utf-8-sig` y una fila extra de subencabezados).

## Tecnologías

- **HTML5 semántico** con regiones de estado, `aria-*`, enlace de salto y tablas con `caption`/`scope`.
- **CSS3** con variables, Grid/Flexbox y breakpoints en 1000, 760, 560 y 520 px.
- **JavaScript vanilla** (ES2020) organizado en módulos por página; sin bundler ni dependencias de instalación.
- **Leaflet** (autoalojado dentro del visor `pages/mapa/`) con teselas de OpenStreetMap para el mapa interactivo.
- **Plotly 2.35.2** autoalojado en `assets/js/plotly.min.js` para las gráficas estadísticas.
- **Python 3 + pandas, NumPy y SciPy** para el preprocesamiento, los modelos y el cálculo de los JSON.
- **R + R Markdown + gt** (renderizado en Docker con `rocker/verse`) para los informes por variable, y un script de Python que les inyecta el diseño del sitio.
- **scikit-learn** para los modelos de machine learning (Random Forest, Gradient Boosting, etc.), ejecutados en **Google Colab**.
- **Fuentes autoalojadas** Archivo y Fraunces (subconjuntos latinos, SIL OFL 1.1) en [`assets/fonts/`](assets/fonts).

## Estructura del repositorio

```text
.
├── index.html                          # Portada: hero en video, misión, visión y motivación
├── pages/
│   ├── general/
│   │   ├── introduccion.html          # Planteamiento y objetivos
│   │   ├── mapa.html                 # Sección del mapa
│   │   ├── conclusiones.html         # Conclusiones
│   │   ├── herramientas.html         # Herramientas y reproducibilidad
│   │   └── machine-learning.html     # 4.3.2 Machine learning
│   ├── estadistica/
│   │   ├── estadistica.html          # 4.1 Estadística descriptiva
│   │   ├── estadistica-inferencial.html # 4.2 Estadística inferencial
│   │   ├── indicadores-tabla.html
│   │   ├── tabla-variables-completa.html
│   │   ├── tabla-indicadores-completa.html
│   │   ├── descriptiva/              # 27 informes por variable
│   │   └── inferencial/              # 6 informes de modelos
│   ├── regresiones/
│   │   └── regresion.html            # 4.3.1 Regresión clásica
│   └── mapa/
│       ├── mapa_pozos_brasil_anp.html # Visor R/Leaflet de los pozos
│       └── mapa_pozos_brasil_anp_files/ # Dependencias del visor
├── assets/
│   ├── css/                          # Estilos por página/sección
│   ├── js/                           # Módulos vanilla y Plotly
│   ├── img/                          # Logos e imágenes del proyecto
│   ├── fonts/                        # Archivo y Fraunces (woff2)
│   └── video/                        # Videos de los heroes
├── analysis/
│   ├── data/                         # CSV de origen, GeoJSON, XLSX y JSON de ejecución
│   ├── python/                       # Scripts de preprocesamiento y generación
│   ├── R/                            # 27 .Rmd descriptivos y knit_informes.R
│   ├── R Inferencial/                # 6 .Rmd inferenciales
│   └── R Regresion/                  # .Rmd de los modelos de regresión
├── docs/
│   ├── descriptiva-brasil/            # Paquete de entregables descriptivos
│   └── proyecto.md                   # Estructura académica del informe
├── AGENTS.md                           # Guía técnica para agentes/colaboradores
└── README.md
```

## Cómo ejecutar el sitio

No hay instalación ni build. Solo necesitas un servidor estático (abrir el HTML con doble clic **no funciona**, porque el navegador bloquea `fetch()` sobre `file://`).

```bash
git clone https://github.com/alejandraplaces-a11y/Pagina_Web_Estadistica.git
cd Pagina_Web_Estadistica
python3 -m http.server 8000
```

Abre <http://localhost:8000/>. Requisitos: un navegador moderno y conexión a Internet para las teselas de OpenStreetMap del mapa.

## Regenerar los datos (opcional)

```bash
python3 -m venv .venv
.venv/bin/pip install pandas numpy scipy
.venv/bin/python analysis/python/1_preprocesamiento_mapa.py analysis/data/2023_01_producao_Terra.csv
.venv/bin/python analysis/python/2_descriptiva_inferencial.py analysis/data/2023_01_producao_Terra.csv --anual datos_2023/
.venv/bin/python analysis/python/3_regresion.py analysis/data/2023_01_producao_Terra.csv
```

Los scripts escriben directamente en `analysis/data/`:

1. preprocesa el CSV y genera los JSON del mapa, la VAD, la VAC y el modelo continuo;
2. genera las variables, frecuencias, indicadores, ampliación inferencial y validación anual (con `--anual` descarga de la ANP los 12 CSV mensuales de 2023 si la carpeta no los tiene);
3. genera `analysis/data/regresion.json`.

Después, para los informes y las tarjetas:

```bash
python3 analysis/python/4_descriptiva_tarjetas.py
docker run --rm -v "<repo>:/work" -w /work rocker/verse Rscript analysis/R/knit_informes.R
python3 analysis/python/5_rmd_html_sitio.py
```

> **Nota:** no sobrescribas `analysis/data/map_data.json` ni `analysis/data/estadistica_descriptiva.json`: tienen campos que los scripts ya no generan. El script 4 se niega a ejecutarse si el bloque de tarjetas usa el diseño ilustrado (SVG), que se mantiene directamente en el HTML. El knit de R necesita Docker: en el host no están R, pandoc ni `gt`. Añade `--rmd "analysis/R Inferencial" --out pages/estadistica/inferencial` para los informes inferenciales y `--filtro "<regex>"` para tejer solo un subconjunto.

## Accesibilidad

- Enlace «Saltar al contenido» y landmarks (`header`, `nav`, `main`, `footer`).
- Regiones `role="status"` para los estados de carga y `role="alert"` para los errores.
- Barras y elementos decorativos con `aria-hidden="true"`; tablas con `caption` y `scope`.
- Foco visible (`:focus-visible`) y animaciones desactivadas con `prefers-reduced-motion`, mostrando los valores finales.

## Fuente de datos y licencias

- Datos: [ANP — Produção de petróleo e gás natural por poço](https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/producao-de-petroleo-e-gas-natural-por-poco) (Brasil), enero de 2023.
- Tipografías: Archivo y Fraunces, SIL Open Font License 1.1 (ver [`assets/fonts/README.md`](assets/fonts/README.md)).
- Librerías de terceros: Leaflet (BSD-2-Clause) y Plotly (MIT), autoalojadas en el repositorio.
- El código y los análisis de este repositorio se comparten con fines **académicos y educativos**.
