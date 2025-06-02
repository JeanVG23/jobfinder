var db = require("./connexion.js");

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

  readfromid: function (id, callback) {
    const sql = `
      SELECT u.id, u.nom, u.mail, u.telephone
        FROM Utilisateur u
       WHERE u.id = ?
    `;

    db.query(sql, [id], function (a, b) {
      // <= on accepte 1 ou 2 args
      let err, rows;

      if (b === undefined) {
        // appelé avec un seul argument : success
        err = null;
        rows = a; // a contient les lignes
      } else {
        // appelé avec deux arguments : pattern Node
        err = a; // a est l’erreur éventuelle
        rows = b; // b les lignes
      }

      if (err) throw err; // propage l’erreur selon le test
      callback(rows[0] || null); // renvoie la 1ʳᵉ ligne ou null
    });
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

  insert: function (nom, mail, mdp, telephone, statut, callback) {
    db.query(
      `
            INSERT INTO Utilisateur (nom, mail, mdp, telephone, date_creation, statut) VALUES (?, ?, ?, ?, NOW(),?)`,
      [nom, mail, mdp, telephone, statut],
      function (err, result) {
        if (err) throw err;
        callback(result);
      }
    );
  },

  update: function (id, nom, mail, phone, callback) {
    db.query(
      `
            UPDATE Utilisateur SET nom = ?, mail = ?, telephone = ? WHERE id = ?`,
      [nom, mail, phone, id],
      function (err, result) {
        if (err) throw err;
        callback(result);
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
      `
            SELECT offre FROM Candidature WHERE utilisateur = ?`,
      [userID],
      function (err, result) {
        if (err) {
          console.log("Échec de la vérification de la candidature :", err);
          return callback(err, null);
        }
        callback(result);
      }
    );
  },
};
