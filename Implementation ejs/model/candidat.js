var db = require('./connexion.js');


module.exports = {
    readByOffre: function(numeroOffre, callback) {
        const sql = `
          SELECT
            u.id,
            u.nom,
            u.mail
          FROM Candidature c
          INNER JOIN Utilisateur u
            ON c.utilisateur = u.id
          WHERE c.offre = ?
        `;
        db.query(sql, [numeroOffre], (err, results) => {
          if (err) return callback(err);
          callback(null, results);
        });
      },

      readByUserOffre: function(utilisateurId, offreNumero, callback) {
        const sql = `
          SELECT id, date AS date_candidature
          FROM Candidature
          WHERE utilisateur = ?
            AND offre       = ?
          LIMIT 1
        `;
        db.query(sql, [utilisateurId, offreNumero], (err, results) => {
          if (err) return callback(err);
          callback(null, results[0] || null);
        });
      }
}