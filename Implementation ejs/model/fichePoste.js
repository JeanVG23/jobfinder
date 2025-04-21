var db = require('./connexion.js');


module.exports = {
    readAll: function(callback) {
        const sql = `
          SELECT
            intitulé   AS intitule,
            statut_poste,
            responsable,
            type_metier,
            lieu,
            rythme,
            salaire,
            description
          FROM fiche_poste
        `;
        db.query(sql, [], (err, results) => {
          if (err) return callback(err);
          callback(null, results);
        });
      },

    readByIntitule: function(intitule, callback) {
        const sql = `
          SELECT
            intitulé AS intitule,
            statut_poste,
            responsable,
            type_metier,
            lieu,
            rythme,
            salaire,
            description
          FROM fiche_poste
          WHERE intitulé = ?
        `;
        db.query(sql, [intitule], (err, results) => {
          if (err) return callback(err);
          callback(null, results[0] || null);
        });
      },

    insererFdP: function(callback){
        db.query('INSERT INTO Fiche_poste(intitulé, statut_poste, responsable, type_metier, lieu, rythme, salaire, description) VALUES(?, ?, ?, ?, ?, ?, ?, ?)', [intitulé, statut_poste, responsable, type_metier, lieu, rythme, salaire, description], 
            function (err, result){
            if (err) throw err;
            callback(result);});
    }
}