var db = require('./connexion.js');


module.exports = {
    readAll: function(callback) {
        const sql = `
          SELECT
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
          if (err) {
            console.error('Erreur SQL :', err);
            return callback(err);
          }
          callback(null, results[0] || null);
        });
      },
      
    insererFdP: function(callback){
        db.query('INSERT INTO Fiche_poste(intitule, statut_poste, responsable, type_metier, lieu, rythme, salaire, description) VALUES(?, ?, ?, ?, ?, ?, ?, ?)', [intitule, statut_poste, responsable, type_metier, lieu, rythme, salaire, description], 
            function (err, result){
            if (err) throw err;
            callback(result);});
    }
}