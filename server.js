const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || "change-this-password";
const STORE = path.join(__dirname, "games");
fs.mkdirSync(STORE, { recursive: true });

const allowed = new Set([".zip", ".apk", ".exe", ".msi", ".7z"]);
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, STORE),
  filename: (_req, file, cb) => cb(null, crypto.randomBytes(12).toString("hex") + path.extname(file.originalname).toLowerCase())
});
const upload = multer({
  storage,
  limits: { fileSize: 200 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = allowed.has(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : new Error("فرمت فایل پشتیبانی نمی‌شود."), ok);
  }
});

// Website files (index.html, app.js, style.css) are kept in the repository root.
app.use(express.static(__dirname));
app.get("/api/games", (_req, res) => {
  const games = fs.readdirSync(STORE).filter(n => fs.statSync(path.join(STORE, n)).isFile()).map(n => {
    const s = fs.statSync(path.join(STORE, n));
    return { id:n, name:n.replace(/^[a-f0-9]{24}/, "") || n, size:s.size, uploadedAt:s.mtime.toISOString() };
  }).sort((a,b) => b.uploadedAt.localeCompare(a.uploadedAt));
  res.json(games);
});
app.post("/api/upload", (req, res) => {
  if (req.get("x-admin-key") !== ADMIN_KEY) return res.status(401).json({error:"رمز مدیریت اشتباه است."});
  upload.single("game")(req, res, err => {
    if (err) return res.status(400).json({error:err.message || "آپلود انجام نشد."});
    if (!req.file) return res.status(400).json({error:"فایلی انتخاب نشده است."});
    res.json({ok:true});
  });
});
app.get("/download/:id", (req, res) => {
  const id = path.basename(req.params.id);
  const full = path.join(STORE, id);
  if (!fs.existsSync(full)) return res.status(404).send("فایل پیدا نشد.");
  res.download(full, id.replace(/^[a-f0-9]{24}/, "") || "game-file");
});
app.listen(PORT, () => console.log(`GDL GAMES running on port ${PORT}`));
