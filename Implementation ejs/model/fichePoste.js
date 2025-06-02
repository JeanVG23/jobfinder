var db = require('./connexion.js');


module.exports = {
    readAll: function(callback) {
        const sql = `
          SELECT
            id,
            intitule,
            statut_poste,
            responsable,
            type_metier,
            lieu,
            rythme,
            salaire,
            description
          FROM Fiche_poste
        `;
        db.query(sql, [], (err, results) => {
          if (err) return callback(err);
          callback(null, results);
        });
      },

      readByIntitule: function (intitule, callback) {
        const sql = `
          SELECT * FROM Fiche_poste WHERE intitule = ?`;
        db.query(sql, [intitule], (err, results) => {
          if (err) return callback(err);
          callback(null, results[0] || null);
        });
      },
      
  insererFdP: function (data, cb) {
    const {
      intitule,
      statut_poste,   // chaînes ex. 'CDI', 'CDD', …
      responsable,
      type_metier,    // ex. 'DevOps', 'Marketing'
      lieu,
      rythme,         // ex. 'Hybride', 'Temps plein'
      salaire,
      description
    } = data;

    // Insert ignore pour éviter les doublons
    const sql = `
      INSERT IGNORE INTO Statut(statut) VALUES (?);
      INSERT IGNORE INTO Metier(metier) VALUES (?);
      INSERT IGNORE INTO Rythme(rythme) VALUES (?);

      INSERT INTO Fiche_poste (
        intitule,     statut_poste,
        responsable,  type_metier,
        lieu,         rythme,
        salaire,      description
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?);
    `;

    /* paramètres dans l’ordre des ? du SQL */
    const params = [
      statut_poste,      // 1er INSERT IGNORE
      type_metier,       // 2e
      rythme,            // 3e
      intitule,          // INSERT Fiche_poste
      statut_poste,
      responsable,
      type_metier,
      lieu,
      rythme,
      salaire,
      description
    ];

    db.query(sql, params, (err, res) => {
      if (err) return cb(err);   // autre erreur SQL (duplicat d’intitulé, etc.)
      cb(null, res[3]);          // res[3] = résultat du 4e statement (la fiche)
    });
  },
  supprimerFiche: function(idFdp, cb) {
    const sql = 'DELETE FROM Fiche_poste WHERE id = ?';
    db.query(sql, [idFdp], (err, result) => {
      if (err) return cb(err);
      cb(null, result);
    });
  }

};