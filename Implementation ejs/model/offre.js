var db = require('./connexion.js');

const candidatModel = require("./candidat.js");
const fichierModel = require("./fichier.js");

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

    readItems: function(recruteurId, callback) {
      const sql = `
        SELECT
          o.numero,
          o.etat,
          o.date_validite         AS date_validite,
          o.pieces_demandees      AS nombre_pieces,
          fp.intitule             AS intitule
        FROM Offre o
        LEFT JOIN Fiche_poste fp
          ON o.fiche_poste = fp.id
        WHERE o.recruteur = ?
      `;
      db.query(sql, [recruteurId], (err, results) => {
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
            },

  getOffresByRecruteur: function (recruteurId, cb) {
    const sql = "SELECT numero FROM Offre WHERE recruteur = ?";
    db.query(sql, [recruteurId], (err, rows) => {
      if (err) return cb(err);
      cb(null, rows);
    });
  },

  supprimerOffresParRecruteur: function (recruteurId, cb) {
    // 1) Récupérer la liste des numéros
    module.exports.getOffresByRecruteur(recruteurId, (err, offreRows) => {
      if (err) return cb(err);
      const numeros = offreRows.map((r) => r.numero);
      if (numeros.length === 0) {
        // Pas d’offres → on termine
        return cb(null);
      }

      // Fonction récursive pour traiter chaque offre
      let idx = 0;
      const traiteUneOffre = () => {
        if (idx >= numeros.length) {
          return cb(null);
        }
        const num = numeros[idx++];
        // a) Récupérer toutes les candidatures pour cette offre
        candidatModel.getCandidaturesByOffre(num, (errC, candRows) => {
          if (errC) return cb(errC);
          const candIds = candRows.map((r) => r.id);
          // b) Supprimer fichiers + candidatures
          let j = 0;
          const purgeUneCandidature = () => {
            if (j >= candIds.length) {
              // c) Puis supprimer l’offre elle-même
              module.exports.supprimerOffre(num, (errDelOff) => {
                if (errDelOff) return cb(errDelOff);
                return traiteUneOffre();
              });
            } else {
              const idCand = candIds[j++];
              fichierModel.supprimerByCandidature(idCand, (errF) => {
                if (errF) return cb(errF);
                candidatModel.supprimerCandidature(idCand, (errCdel) => {
                  if (errCdel) return cb(errCdel);
                  purgeUneCandidature();
                });
              });
            }
          };
          purgeUneCandidature();
        });
      };
      traiteUneOffre();
    });
  },
};