var db = require('./connexion.js');


module.exports = {
    readByOffre: function(numeroOffre, callback) {
        const sql = `
          SELECT
            c.id as candidature_id,
            c.date AS date_candidature,
            c.statut AS statut,
            u.id as utilisateur_id,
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
      },

      readByUser: function (userId, cb) {
        const sql = `
          SELECT  c.id,
                  f.intitule         AS intitule,
                  f.responsable            AS responsable,
                  c.date            AS date_candidature
            FROM  Candidature  c
            JOIN  Offre        o ON o.numero = c.offre
            JOIN  Fiche_poste   f ON f.id = o.fiche_poste
           WHERE  c.utilisateur = ?
           ORDER  BY f.intitule`;
        db.query(sql, [userId], (err, rows) => {
          if (err) return cb(err);
          cb(null, rows);
        });
      },

insererCandidature: function (data, cb) {
  const { utilisateurId, offreNumero, date } = data;
    db.query(
      'INSERT INTO Candidature (utilisateur, offre, date) VALUES (?, ?, ?)',
      [utilisateurId, offreNumero, date],
      (err, res) => {
        if (err && err.code === 'ER_DUP_ENTRY')
          return cb(new Error('Vous avez déjà candidaté à cette offre.'));
        cb(err, res?.insertId);   // insertId pour lier les fichiers ensuite
      }
    );
  },
  updateStatut : function (candidatureId, statut, cb) {
    db.query(
      'UPDATE Candidature SET statut = ? WHERE id = ?',
      [statut, candidatureId],
      (err, res) => {
        if (err) return cb(err);
        cb(null, res.affectedRows);
      }
    );
  }
} 