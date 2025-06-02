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
  }
};