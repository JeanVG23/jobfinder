var db = require("./connexion.js");

const administrateurModel = require("./administrateur.js");
const candidatModel       = require("./candidat.js");
const fichierModel        = require("./fichier.js");
const recruteurModel      = require("./recruteur.js");
const offreModel          = require("./offre.js");

module.exports = {
  readfromname: function (name, callback) {
    db.query(
      `
            SELECT u.id as id,
            u.nom as nom,
            u.mail as mail,
            u.mdp as mdp,
            u.telephone as telephone,
            u.date_creation as date_creation,
            u.statut as statut            
            FROM Utilisateur u WHERE nom = ?`,
      [name],
      function (err, result) {
        if (err) throw err;
        callback(result);
      }
    );
  },

  readoffer: function (callback) {
    db.query(
      `
            SELECT o.numero as numero_offre,
            o.etat as etat_offre,
            o.date_validite as date_validite_offre,
            o.pieces_demandees as pieces_demandees,
            o.nombre_pieces_demandees as nombre_pieces_demandees,
            o.fiche_poste as id_fiche_poste,
            o.recruteur as id_recruteur,
            fdp.intitule as intitule_poste,
            fdp.statut_poste as statut_poste,
            fdp.responsable as responsable,
            fdp.type_metier as type_metier,
            fdp.lieu as lieu,
            fdp.rythme as rythme,
            fdp.salaire as salaire,
            fdp.description as description,
            org.nom as nom_organisation
            FROM Offre o JOIN Fiche_poste fdp ON o.fiche_poste = fdp.id 
            JOIN Recruteur r ON o.recruteur = r.id JOIN Organisation org ON org.siren = r.organisation`,
      function (err, result) {
        if (err) throw err;
        callback(result);
      }
    );
  },

  readOpenOffers: function (callback) {
    db.query(
      `
    SELECT  o.numero            AS numero_offre,
            o.etat              AS etat_offre,
            o.date_validite     AS date_validite_offre,
            o.pieces_demandees  AS pieces_demandees,
            o.nombre_pieces_demandees,
            o.fiche_poste       AS id_fiche_poste,
            o.recruteur         AS id_recruteur,
            fp.intitule         AS intitule_poste,
            fp.statut_poste,
            fp.responsable,
            fp.type_metier,
            fp.lieu,
            fp.rythme,
            fp.salaire,
            fp.description,
            org.nom             AS nom_organisation
    FROM    Offre         o
    JOIN    Fiche_poste   fp  ON fp.id   = o.fiche_poste
    JOIN    Recruteur     r   ON r.id    = o.recruteur
    JOIN    Organisation  org ON org.siren = r.organisation
    WHERE   o.date_validite >= CURDATE()      -- pas encore expirée
      AND   o.etat          = 'publié'        
    ORDER BY o.date_validite ASC
    `,
      function (err, result) {
        if (err) throw err;
        callback(result);
      } // signature (err, results)
    );
  },

  readofferfromnumero: function (numero, callback) {
    db.query(
      `
            SELECT o.numero as numero_offre,
            o.etat as etat_offre,
            o.date_validite as date_validite_offre,
            o.pieces_demandees as pieces_demandees,
            o.nombre_pieces_demandees as nombre_pieces_demandees,
            o.fiche_poste as id_fiche_poste,
            o.recruteur as id_recruteur,
            fdp.intitule as intitule_poste,
            fdp.statut_poste as statut_poste,
            fdp.responsable as responsable,
            fdp.type_metier as type_metier,
            fdp.lieu as lieu,
            fdp.rythme as rythme,
            fdp.salaire as salaire,
            fdp.description as description,
            org.nom as nom_organisation
            FROM Offre o JOIN Fiche_poste fdp ON o.fiche_poste = fdp.id 
            JOIN Recruteur r ON o.recruteur = r.id JOIN Organisation org ON org.siren = r.organisation
            WHERE o.numero = ?`,
      [numero],
      function (err, result) {
        if (err) throw err;
        callback(result[0]);
      }
    );
  },

  readFromId: function (id, callback) {
    const sql = `
    SELECT u.id, u.nom, u.mail, u.telephone
      FROM Utilisateur u
     WHERE u.id = ?
  `;
    db.query(sql, [id], function (err, result) {
      if (err) return callback(err);
      callback(null, result[0] || null);
    });
  },

  readFromIdOrga: function (id, callback) {
    db.query(
      `
            SELECT u.id as id,
            u.nom as nom,
            u.mail as mail,
            u.mdp as mdp,
            u.telephone as telephone,
            u.date_creation as date_creation,
            org.siren as organisation_siren,
            org.nom as organisation
            FROM Utilisateur u 
            JOIN Recruteur r ON u.id = r.id
            JOIN Organisation org ON r.organisation = org.siren 
            WHERE u.id = ?`,
      [id],
      function (err, result) {
        if (err) throw err;
        callback(result[0]);
      }
    );
  },

  readall: function (callback) {
    db.query(
      `
            SELECT u.id as id,
            u.nom as nom,
            u.mail as mail,
            u.mdp as mdp,
            u.telephone as telephone,
            u.date_creation as date_creation,
            u.statut as statut
            FROM Utilisateur u`,
      function (err, result) {
        if (err) throw err;
        callback(result);
      }
    );
  },

  areValid: function (mail, password, callback) {
    const sql = `
          SELECT mdp, id
            FROM Utilisateur
           WHERE mail = ?
        `;
    db.query(sql, mail, function (err, rows) {
      if (err) throw err;
      const ok = rows.length === 1 && rows[0].mdp === password;
      callback(ok, rows[0].id);
    });
  },

  insererUtilisateur: function (nom, mail, mdp, telephone, callback) {
    db.query(
      `
            INSERT INTO Utilisateur (nom, mail, mdp, telephone, date_creation, statut) VALUES (?, ?, ?, ?, NOW(), 1)`,
      [nom, mail, mdp, telephone],
      function (err, result) {
        if (err) return callback(err);
        callback(null, result);
      }
    );
  },

    update: function (id, nom, mail, telephone, callback) {
      db.query(
        `
        UPDATE Utilisateur
          SET nom = ?, mail = ?, telephone = ?
        WHERE id = ?
        `,
        [nom, mail, telephone, id],
        function (err, result) {
          if (err) return callback(err);
          callback(null, result);
        }
      );
    },

  ajoutCandidature: function (userID, offerID, callback) {
    db.query(
      `
            INSERT INTO Candidature (utilisateur, offre, date, statut)
            VALUES (?, ?, NOW(), "en_attente");
        `,
      [userID, offerID],
      function (err, result) {
        if (err) {
          console.log("Échec de l'ajout de la candidature :", err);
          return callback(err, null);
        }
        callback(null, result);
      }
    );
  },

  verificationCandidature: function (userID, callback) {
    db.query(
      `SELECT offre FROM Candidature WHERE utilisateur = ?`,
      [userID],
      function (err, result) {
        if (err) {
          console.log("Échec de la vérification de la candidature :", err);
          return callback(err, null);
        }
        callback(null, result);
      }
    );
  },


  deleteUser: function (id, callback) {
    db.query(
      `
            DELETE f FROM Fichier f JOIN Candidature c ON f.candidature = c.id WHERE c.utilisateur = ?`,
      [id],
      function (err, result) {
        if (err) throw err;
        db.query(
          `
            DELETE FROM Candidature WHERE utilisateur = ?`,
          [id],
          function (err, result) {
            if (err) throw err;
            db.query(
              `SELECT f.id as id_fichier, c.id as id_candidature 
         FROM Fichier f 
         JOIN Candidature c ON f.candidature = c.id
         JOIN Offre o ON c.offre = o.numero 
         WHERE o.recruteur = ?;`,
              [id],
              function (err, result) {
                if (err) throw err;
                const fichierIds = result.map((item) => item.id_fichier);
                const candidatureIds = result.map(
                  (item) => item.id_candidature
                );
                if (fichierIds.length != 0) {
                }
                db.query(
                  `DELETE FROM Fichier WHERE id IN ?`,
                  [fichierIds],
                  function (err) {
                    if (err) throw err;
                    db.query(
                      `DELETE FROM Candidature WHERE id IN ?`,
                      [candidatureIds],
                      function (err) {
                        if (err) throw err;
                        db.query(
                          `
            DELETE FROM Offre WHERE recruteur = ?`,
                          [id],
                          function (err, result) {
                            if (err) throw err;
                            db.query(
                              `
            DELETE FROM Recruteur WHERE id = ?`,
                              [id],
                              function (err, result) {
                                if (err) throw err;
                                db.query(
                                  `
            DELETE FROM Administrateur WHERE id = ?`,
                                  [id],
                                  function (err, result) {
                                    if (err) throw err;
                                    db.query(
                                      `
            DELETE FROM Utilisateur WHERE id = ?`,
                                      [id],
                                      function (err, result) {
                                        if (err) throw err;
                                        callback(result);
                                      }
                                    );
                                  }
                                );
                              }
                            );
                          }
                        );
                      }
                    );
                  }
                );
              }
            );
          }
        );
      }
    );
  },


  deleteUserCascade: function(userId, callback) {
    // 1) Vérifier si userId est un administrateur
    administrateurModel.readall((errAdmins, adminRows) => {
      if (errAdmins) return callback(errAdmins);
      const adminIds = adminRows.map(r => r.id);
      if (adminIds.includes(userId)) {
        return callback(new Error("Impossible de supprimer un administrateur."));
      }

      // 2) Supprimer toutes les candidatures (et leurs fichiers) de cet utilisateur
      const sqlCands = "SELECT id FROM Candidature WHERE utilisateur = ?";
      db.query(sqlCands, [userId], (errC1, candRows) => {
        if (errC1) return callback(errC1);
        const candIds = candRows.map(r => r.id);

        let idxCand = 0;
        const purgeUneCandidature = () => {
          if (idxCand >= candIds.length) {
            return étapeRecruteur();
          }
          const idCand = candIds[idxCand++];
          // a) Supprimer les fichiers de la candidature
          fichierModel.supprimerByCandidature(idCand, (errF) => {
            if (errF) return callback(errF);
            // b) Supprimer la candidature elle‐même
            candidatModel.supprimerCandidature(idCand, (errCdel) => {
              if (errCdel) return callback(errCdel);
              purgeUneCandidature();
            });
          });
        };
        purgeUneCandidature();
      });

      // 3) Si l’utilisateur est recruteur, supprimer ses offres en cascade
      function étapeRecruteur() {
        recruteurModel.readFromId(userId, (errRecr, recrRow) => {
          if (errRecr) return callback(errRecr);
          if (!recrRow) {
            // Pas recruteur → passer directement à la suppression de l’utilisateur
            return étapeSupprimerUtilisateur();
          }
          // C’est un recruteur → supprimer toutes ses offres (en cascade)
          offreModel.supprimerOffresParRecruteur(userId, (errOff) => {
            if (errOff) return callback(errOff);
            // Puis supprimer la ligne dans Recruteur
            recruteurModel.supprimerRecruteur(userId, (errDelRecr) => {
              if (errDelRecr) return callback(errDelRecr);
              étapeSupprimerUtilisateur();
            });
          });
        });
      }

      // 4) Supprimer la ligne dans Utilisateur
      function étapeSupprimerUtilisateur() {
        db.query("DELETE FROM Utilisateur WHERE id = ?", [userId], (errDel) => {
          if (errDel) return callback(errDel);
          callback(null);
        });
      }
    });
  }
};