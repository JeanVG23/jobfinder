var db = require('./connexion.js');


module.exports = {
    readFromNumero_FdP: function (numero, callback) {
        const sql = `
        SELECT
          o.numero,
          o.date_validite           AS date_validite,
          o.pieces_demandees AS nombre_pieces,
          o.etat,
          fp.intitule                AS intitule,
          fp.statut_poste,
          fp.responsable,
          fp.type_metier,
          fp.lieu,
          fp.rythme,
          fp.salaire,
          fp.description
        FROM Offre o
        LEFT JOIN Fiche_poste fp
          ON o.Fiche_poste = fp.intitule
        WHERE o.numero = ?
      `;
      db.query(sql, [numero], (err, results) => {
        if (err) return callback(err);
        callback(null, results[0] || null);
      });
    },
    readAll: function(callback) {
        const sql = `
          SELECT
            o.numero,
            o.etat,
            o.date_validite AS date_validite,
            o.pieces_demandees AS nombre_pieces,
            fp.intitule      AS intitule
          FROM Offre o
          LEFT JOIN Fiche_poste fp
            ON o.Fiche_poste = fp.intitule
        `;
        db.query(sql, [], (err, results) => {
          if (err) return callback(err);
          callback(null, results);
        });
      }
}