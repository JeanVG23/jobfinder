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
        const { utilisateur, offre, date } = data;

        db.query(
          'INSERT INTO Candidature (utilisateur, offre, date) VALUES (?, ?, ?)',
          [utilisateur, offre, date],
          (err, result) => {
            if (err) {
              if (err.code === 'ER_DUP_ENTRY') {
                return cb(new Error('Vous avez déjà candidaté à cette offre.'));
              }
              return cb(err);
            }
            // result.insertId est l’ID auto-increment de la nouvelle ligne
            cb(null, result.insertId);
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
    },

    readById: function (id, cb) {
      const sql = `
        SELECT c.id, c.date,
               o.numero           AS numero_offre,
               fp.intitule        AS intitule_poste
          FROM Candidature c
          JOIN Offre       o  ON o.numero = c.offre
          JOIN Fiche_poste fp ON fp.id    = o.fiche_poste
         WHERE c.id = ?`;
      db.query(sql, [id], (err, rows) => {
        if (err) return cb(err);
        cb(null, rows[0] || null);
      });
    },

    readFiles: function(candId, cb) {
      db.query('SELECT id, nom_fichier FROM Fichier WHERE candidature = ?', [candId], (err, files) => {
        if (err) return cb(err);
        cb(null, files);
      });
    },

    insererFichier: function ({ candidature, nom_fichier }, cb) {
      db.query('INSERT INTO Fichier (candidature, nom_fichier) VALUES (?,?)',
               [candidature, nom_fichier], (err, res) => {
        if (err) return cb(err);
        cb(null, res);
      });
    },

    supprimerCandidature: function(id, cb){
      db.query('DELETE FROM Candidature WHERE id = ?', [id], 
        (err, res) => {
        if (err) return cb(err);
        cb(null, res);
      });
    },

      getCandidaturesByOffre: function(offreNumero, cb) {
        const sql = 'SELECT id FROM Candidature WHERE offre = ?';
        db.query(sql, [offreNumero], (err, rows) => {
          if (err) return cb(err);
          cb(null, rows);
        });
      },
}
