# App de pruebas eléctricas (web instalable)

Resistencia de contactos y de aislamiento para interruptores, seccionadores, transformadores, TP y TC.
Funciona en Android (Chrome) e iPhone (Safari), se instala como app y trabaja sin internet.

## Qué hay en esta carpeta

- `index.html`, `css/`, `js/`: la app. Sin paso de compilación: se publica tal cual.
- `js/datos.js`: tablas de norma (ANSI/NETA ATS-2025 100.1, 100.5, 100.14), listas de marcas, tensiones y grupos, y los cálculos.
- `js/app.js`: pantallas y captura de datos.
- `js/pdf.js`: informe PDF armado en el celular.
- `js/diagrama.js`: diagramas de conexión.
- `js/db.js`: guardado en el celular (IndexedDB).
- `sw.js` y `manifest.webmanifest`: instalación y uso sin internet.
- `vendor/`: jsPDF 2.5.2, jsPDF-AutoTable 3.8.4 y pdf-lib 1.17.1 (licencia MIT).
- `fonts/`: DejaVu Sans reducida, para que el PDF muestre Ω, µ, ≤ y ≥.

## Para instalarla en el celular

La app necesita estar en una dirección https. Algunas opciones gratuitas:

1. **Netlify Drop**: arrastrar esta carpeta a la página de Netlify Drop. Da una dirección al instante.
2. **GitHub Pages**: subir la carpeta a un repositorio y activar Pages.
3. **Cloudflare Pages** o **Firebase Hosting**: igual de simples, con dominio propio si se quiere.

Después de abrir la dirección:

- Android: Chrome, menú ⋮, Instalar app.
- iPhone: Safari, Compartir, Agregar a inicio.

## Datos

Todo queda guardado solo en el celular. En Ajustes, Copia de seguridad, se puede guardar un archivo con todas las pruebas, fotos, firmas, logos y certificados, y recuperarlo en otro celular.
