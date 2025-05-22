// upload.js
const path   = require('path');
const fs     = require('fs');
const multer = require('multer');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, 'uploads', 'tmp');
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase();
    const base = path.basename(file.originalname, ext).replace(/\s+/g, '_');
    cb(null, Date.now() + '_' + base + ext);
  }
});

module.exports = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }   // 5 Mo max
});
