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
    const { username, numeroOffre, date } = data;

    const sql = `
      INSERT INTO Candidature (utilisateur, offre, date)
      SELECT u.id, o.numero, COALESCE(?, CURDATE())
      FROM   Utilisateur u, Offre o
      WHERE  u.username = ?       -- transforme username → id
      AND    o.numero    = ?      -- confirme que l’offre existe
      LIMIT  1                    -- au cas où, assure max 1 ligne
    `;

    const params = [date || null, username, numeroOffre];

    db.query(sql, params, (err, result) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          return cb(new Error('Vous avez déjà candidaté à cette offre.'));
        }
        return cb(err);                    
      }
      if (result.affectedRows === 0) {    
        return cb(
          new Error('Utilisateur ou offre inexistant ; candidature non créée.')
        );
      }
      cb(null, result);                    
    });
  }
}