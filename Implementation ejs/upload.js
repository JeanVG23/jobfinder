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
    const origExt = path.extname(file.originalname);
    const ext = origExt.toLowerCase();
    const base = path.basename(file.originalname, origExt).replace(/\s+/g, '_');
    cb(null, Date.now() + '_' + base + ext);
  }
});

const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.gif', '.pdf', '.doc', '.docx', '.txt', '.bin'];

function fileFilter (req, file, cb){
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)){
    return cb(new Error(`Type de fichier non autorisé : ${ext}`), false);
  }
  cb(null, true);
}

function supprimerDossierCandidature(idCandidature) {
  const dossier = path.join(__dirname, 'uploads', 'candidatures', String(idCandidature));
  if (fs.existsSync(dossier)) {
    // On lit d’abord tous les fichiers contenus
    const fichiers = fs.readdirSync(dossier);
    fichiers.forEach((nomF) => {
      try {
        fs.unlinkSync(path.join(dossier, nomF));
      } catch (e) {
        // ignorer si impossible de supprimer un fichier en particulier
      }
    });
    try {
      fs.rmdirSync(dossier);
    } catch (e) {
      // ignorer si le dossier n’est pas vide ou si échec
    }
  }
}

const uploadMiddleware = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },  // 5 Mo max
  fileFilter
});

module.exports = {
  upload: uploadMiddleware,
  supprimerDossierCandidature
};
