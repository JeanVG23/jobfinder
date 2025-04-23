const db = require('./connexion.js');

module.exports = {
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