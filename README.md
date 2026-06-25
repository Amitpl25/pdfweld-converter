# PDFWeld Converter (high-fidelity backend)

A tiny Node service that converts **Word/PowerPoint → PDF with true 1:1 fidelity** using
headless **LibreOffice** — the same engine that made your tested sample keep its image,
fonts, colours and layout, with **selectable text**. PDFWeld calls this only when the
user ticks **"High-fidelity (server)"**; every other tool stays 100% in the browser.

## Endpoints
- `POST /convert` — multipart form, field **`file`** (.docx/.pptx/.xlsx/.odt/…). Returns `application/pdf`.
- `GET /health` — `{ ok: true }`.

## Run locally
```bash
cd server
npm install
# needs LibreOffice installed and `soffice` on PATH
npm start          # http://localhost:8080
# test:
curl -F "file=@sample.docx" http://localhost:8080/convert -o out.pdf
```

## Deploy with Docker (recommended — LibreOffice is baked in)
```bash
cd server
docker build -t pdfweld-converter .
docker run -p 8080:8080 -e ALLOWED_ORIGIN="https://YOUR-SITE" pdfweld-converter
```

### Host it (pick one free/cheap option)
- **Render** → New → Web Service → "Deploy from a repo" → Environment **Docker** → it builds the Dockerfile. Add env var `ALLOWED_ORIGIN`.
- **Railway** → New Project → Deploy from repo (Dockerfile detected). Set `ALLOWED_ORIGIN`.
- **Fly.io** → `fly launch` (uses the Dockerfile) → `fly deploy`.
- **Any VPS** → install Docker → the two commands above.

## Configure the front-end
1. Deploy this service and copy its URL (e.g. `https://pdfweld-converter.onrender.com`).
2. Open PDFWeld → **Convert to PDF** → tick **High-fidelity (server)** → paste the URL in the field. It's saved in your browser.
3. Convert a Word/PPT file: PDFWeld POSTs it to `/convert` and downloads the LibreOffice-rendered PDF.

## Environment variables
| Var | Default | Purpose |
|-----|---------|---------|
| `PORT` | `8080` | Listen port |
| `ALLOWED_ORIGIN` | `*` | Lock CORS to your site, e.g. `https://pdfweld.app` |
| `MAX_MB` | `25` | Max upload size |
| `TIMEOUT_MS` | `120000` | Per-conversion timeout |
| `SOFFICE_BIN` | `soffice` | Path to LibreOffice if non-standard |

## Fidelity tip (exact Microsoft fonts)
LibreOffice ships metric-compatible fonts (Liberation = Arial/Times/Courier look-alikes),
which match most documents. For *pixel-exact* Microsoft fonts, add to the Dockerfile:
```dockerfile
RUN echo "deb http://deb.debian.org/debian bookworm contrib non-free" >> /etc/apt/sources.list \
 && apt-get update \
 && ACCEPT_EULA=Y apt-get install -y --no-install-recommends ttf-mscorefonts-installer \
 && rm -rf /var/lib/apt/lists/*
```

## Privacy & cost
- Files are processed in a temp dir and **deleted right after** conversion; nothing is stored.
- This is the only PDFWeld feature that sends a file off-device — and it goes to **your** server.
- Cost is just the small instance (free tiers exist; ~\$5/mo for an always-on small box).
