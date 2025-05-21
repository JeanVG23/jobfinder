var db = require('./connexion.js');


module.exports = {
    readFromNumero_FdP: function (numero, callback) {
        const sql = `
        SELECT
          o.numero,
          o.date_validite           AS date_validite,
          o.nombre_pieces_demandees AS nombre_pieces,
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

insererOffre: function (data, cb) {
    const {
      etat,
      date_validite,
      pieces_demandees,
      nombre_pieces_demandees,
      fiche_poste,               // intitule, pas l’id !
      recruteur                  // username, pas l’id !
    } = data;

    const sql = `
      INSERT INTO Offre (
        etat,
        date_validite,
        pieces_demandees,
        nombre_pieces_demandees,
        fiche_poste,
        recruteur
      )
      SELECT ?, ?, ?, ?, fp.id, u.id
      FROM   Fiche_poste fp,
             Utilisateur u
      WHERE  fp.intitule = ?   
      AND    u.username  = ?  
    `;

    const params = [
      etat,
      date_validite,
      pieces_demandees,
      nombre_pieces_demandees,
      fiche_poste,   //id
      recruteur      //id
    ];

    db.query(sql, params, (err, result) => {
      if (err) return cb(err);                         
      if (result.affectedRows === 0) {                 
        return cb(new Error('Fiche de poste ou recruteur introuvable'));
      }
      cb(null, result);                                
    });
  }
};