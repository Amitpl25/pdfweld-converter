/*
 * PDFWeld high-fidelity converter
 * Converts .docx / .pptx (and more) to PDF using headless LibreOffice.
 * Pairs with the PDFWeld front-end "High-fidelity (server)" toggle.
 */
const express = require("express");
const multer = require("multer");
const cors = require("cors");
const { execFile } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const PORT = process.env.PORT || 8080;
const MAX_MB = parseInt(process.env.MAX_MB || "25", 10);
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "*"; // set to your site, e.g. https://pdfweld.app
const SOFFICE = process.env.SOFFICE_BIN || "soffice";
const TIMEOUT_MS = parseInt(process.env.TIMEOUT_MS || "120000", 10);

const ALLOWED = /\.(docx?|pptx?|xlsx?|odt|odp|ods|rtf|txt)$/i;

const app = express();
app.use(cors({ origin: ALLOWED_ORIGIN }));
const upload = multer({ dest: os.tmpdir(), limits: { fileSize: MAX_MB * 1024 * 1024 } });

app.get("/", (_req, res) => res.type("text").send("PDFWeld converter is running. POST a file to /convert."));
app.get("/health", (_req, res) => res.json({ ok: true }));

app.post("/convert", upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).send("No file uploaded (form field 'file').");
  const orig = req.file.originalname || "document.docx";
  if (!ALLOWED.test(orig)) {
    fs.unlink(req.file.path, () => {});
    return res.status(400).send("Unsupported file type.");
  }

  // Unique work dir + LibreOffice profile so concurrent requests don't collide.
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "pdfweld-"));
  const safeName = orig.replace(/[^\w.\-]+/g, "_");
  const inPath = path.join(work, safeName);
  fs.renameSync(req.file.path, inPath);

  const profile = "-env:UserInstallation=file://" + path.join(work, "profile");
  const args = ["--headless", profile, "--convert-to", "pdf", "--outdir", work, inPath];

  const cleanup = () => fs.rm(work, { recursive: true, force: true }, () => {});

  execFile(SOFFICE, args, { timeout: TIMEOUT_MS }, (err) => {
    const outPath = path.join(work, path.basename(inPath).replace(/\.[^.]+$/, "") + ".pdf");
    if (err || !fs.existsSync(outPath)) {
      console.error("Conversion failed:", err && err.message);
      cleanup();
      return res.status(500).send("Conversion failed.");
    }
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="' + path.basename(outPath) + '"');
    const stream = fs.createReadStream(outPath);
    stream.on("close", cleanup);
    stream.on("error", () => { cleanup(); if (!res.headersSent) res.status(500).end(); });
    stream.pipe(res);
  });
});

app.use((err, _req, res, _next) => {
  if (err && err.code === "LIMIT_FILE_SIZE") return res.status(413).send("File too large (max " + MAX_MB + " MB).");
  console.error(err);
  res.status(500).send("Server error.");
});

app.listen(PORT, () => console.log("PDFWeld converter listening on :" + PORT));
