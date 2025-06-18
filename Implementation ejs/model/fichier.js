const db = require('./connexion.js');

module.exports = {
  insererFichier(data, cb) {
    const { candidature, nom_fichier } = data;
    db.query(
      'INSERT INTO Fichier (candidature, nom_fichier) VALUES (?, ?)',
      [candidature, nom_fichier],
      cb
    );
  },
  readByCandidature: function(candidatureId, callback) {
    const sql = `
      SELECT id, nom_fichier
      FROM Fichier
      WHERE candidature = ?
    `;
    db.query(sql, [candidatureId], (err, results) => {
      if (err) return callback(err);
      callback(null, results);
    });
  },
supprimerByCandidature: function(idCandidature, cb) {
    db.query(
      'DELETE FROM Fichier WHERE candidature = ?',
      [idCandidature],
      (err, result) => {
        if (err) return cb(err);
        cb(null, result);
      }
    );
  },
  supprimerById: function (fileId, cb) {
    db.query(
      'DELETE FROM Fichier WHERE id = ?',
      [fileId],
      cb
    );
  },
  readOne: function (fileId, cb) {
    db.query(
      'SELECT id, candidature, nom_fichier FROM Fichier WHERE id = ?',
      [fileId],
      (err, rows) => {
        if (err) return cb(err);
        cb(null, rows[0] || null);
      }
    );
  },
};