var db = require('./connexion.js');


module.exports = {
    readFromNumero_FdP: function (numero, callback) {
        const sql = `
        SELECT
          o.numero,
          o.date_validite           AS date_validite,
          o.nombre_pieces_demandees AS nombre_pieces,
          o.etat,
          fp.id                     AS id_fiche_poste,
          fp.intitule               AS intitule,
          fp.statut_poste,
          fp.responsable,
          fp.type_metier,
          fp.lieu,
          fp.rythme,
          fp.salaire,
          fp.description
        FROM Offre o
        LEFT JOIN Fiche_poste fp
          ON o.fiche_poste = fp.id
        WHERE o.numero = ?
      `;
      db.query(sql, [numero], (err, results) => {
        if (err) return callback(err);
        callback(null, results[0] || null);
      });
    },
    readItems: function(callback) {
        const sql = `
          SELECT
            o.numero,
            o.etat,
            o.date_validite AS date_validite,
            o.pieces_demandees AS nombre_pieces,
            fp.intitule      AS intitule
          FROM Offre o
          LEFT JOIN Fiche_poste fp
            ON o.fiche_poste = fp.id
        `;
        db.query(sql, [], (err, results) => {
          if (err) return callback(err);
          callback(null, results);
        });
      },

      insererOffre : function (data, cb) {
        const {
            etat,
            date_validite,
            pieces_demandees,
            nombre_pieces_demandees,
            fiche_poste,
            recruteur
          } = data;

          db.query(
            `INSERT INTO Offre
              (etat, date_validite, pieces_demandees,
                nombre_pieces_demandees, fiche_poste, recruteur)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [etat, date_validite, pieces_demandees,
            nombre_pieces_demandees, fiche_poste, recruteur],
            cb
          );},
            supprimerOffresByFiche: function(ficheId, cb) {
              const sql = 'DELETE FROM Offre WHERE fiche_poste = ?';
              db.query(sql, [ficheId], (err, result) => {
                if (err) return cb(err);
                cb(null, result);
              });
            },

            supprimerOffre: function(numeroOffre, cb) {
              const sql = 'DELETE FROM Offre WHERE numero = ?';
              db.query(sql, [numeroOffre], (err, result) => {
                    if (err) return cb(err);
                    cb(null, result);
                  });
            },

            getOffresByFiche: function(ficheId, cb) {
              const sql = 'SELECT numero FROM Offre WHERE fiche_poste = ?';
              db.query(sql, [ficheId], (err, rows) => {
                if (err) return cb(err);
                cb(null, rows);
              });
            },

            modifierOffre: function (data, cb) {
              // On s’attend à recevoir un objet { numero, date_validite, nombre_pieces_demandees, etat, fiche_poste }
              const { numero, date_validite, nombre_pieces_demandees, etat, fiche_poste } = data;

              const sql = `
                UPDATE Offre
                  SET date_validite            = ?,
                      nombre_pieces_demandees   = ?,
                      etat                      = ?,
                      fiche_poste               = ?
                WHERE numero = ?
              `;
              db.query(
                sql,
                [ date_validite, nombre_pieces_demandees, etat, fiche_poste, numero ],
                (err, result) => {
                  if (err) return cb(err);
                  cb(null, result);
                }
              );
            }
};