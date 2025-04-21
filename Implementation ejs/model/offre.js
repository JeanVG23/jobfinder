var db = require('./connexion.js');


module.exports = {
    readFromNumero_FdP: function (numero, callback) {
        const sql = `
        SELECT
          o.numero,
          o.date_validite           AS date_validite,
          o.nombre_pieces_demandées AS nombre_pieces,
          o.etat,
          fp.intitulé                AS intitule,
          fp.statut_poste,
          fp.responsable,
          fp.type_metier,
          fp.lieu,
          fp.rythme,
          fp.salaire,
          fp.description
        FROM Offre o
        LEFT JOIN fiche_poste fp
          ON o.fiche_poste = fp.intitulé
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
            o.nombre_pieces_demandées AS nombre_pieces,
            fp.intitulé       AS intitule
          FROM Offre o
          LEFT JOIN fiche_poste fp
            ON o.fiche_poste = fp.intitulé
        `;
        db.query(sql, [], (err, results) => {
          if (err) return callback(err);
          callback(null, results);
        });
      }
}