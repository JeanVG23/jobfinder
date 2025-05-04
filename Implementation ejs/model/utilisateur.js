var db = require('./connexion.js');


module.exports = {
    readfromname: function (name, callback) {
        db.query(`
            SELECT u.id as id,
            u.nom as nom,
            u.mail as mail,
            u.mdp as mdp,
            u.telephone as telephone,
            u.date_creation as date_creation,
            u.statut as statut            
            FROM Utilisateur u WHERE nom = ?`, [name], function (err, result) {
            if (err) throw err;
            callback(result);
        });
    },

    readoffer: function (callback) {
        db.query(`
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
            JOIN Recruteur r ON o.recruteur = r.id JOIN Organisation org ON org.siren = r.organisation`, function (err, result) {
            if (err) throw err;
            callback(result);
            });
    },

    readofferfromnumero: function (numero, callback) {
        db.query(`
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
            WHERE o.numero = ?`, [numero], function (err, result) {
            if (err) throw err;
            callback(result[0]);
            });
    },
    
    readfromid: function (id, callback) {
        db.query(`
            SELECT u.id as id,  
            u.nom as nom,
            u.mail as mail,
            u.mdp as mdp,
            u.telephone as telephone,
            u.date_creation as date_creation,
            u.statut as statut FROM Utilisateur u WHERE id = ?`, [id], function (err, results) {
            if (err) throw err;
            callback(results[0] || null);
        });
    },
    readall: function (callback) {
        db.query(`
            SELECT u.id as id,
            u.nom as nom,
            u.mail as mail,
            u.mdp as mdp,
            u.telephone as telephone,
            u.date_creation as date_creation,
            u.statut as statut
            FROM Utilisateur u` , function (err, result) {
            if (err) throw err;
            callback(result);
        });
    },
    areValid: function (id, password, callback) {
        const sql = `
          SELECT mdp
            FROM Utilisateur
           WHERE id = ?
        `;
        db.query(sql, id, function (err, results) {
          if (err) throw err;
          if (results.length === 1 && results[0].mdp === password) {
            callback(true);
          } else {
            callback(false);
          }
        });
      },      
    insert: function (nom, mail, mdp, telephone, statut, callback) {
        db.query(`
            INSERT INTO Utilisateur (nom, mail, mdp, telephone, date_creation, statut) VALUES (?, ?, ?, ?, NOW(),?)`, 
            [nom, mail, mdp, telephone, statut], function (err, result) {
            if (err) throw err;
            callback(result);
        });
    }
}