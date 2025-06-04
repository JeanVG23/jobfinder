var db = require("./connexion.js");

module.exports = {
  readall: function (callback) {
    db.query(
      `
            SELECT r.id as id,
            org.nom as organisation,
            u.nom as nom,
            u.mail as mail
            FROM Recruteur r
            JOIN Organisation org on r.organisation = org.siren
            JOIN Utilisateur u ON r.id = u.id`, 
            function (err, result) {
            if (err) throw err;
            callback(result);
        });
    },

    readFromId: function (id, callback) {
      const sql = `
        SELECT r.id,
              r.organisation,
              u.nom,
              u.mail
          FROM Recruteur r
          JOIN Utilisateur u
            ON r.id = u.id
        WHERE r.id = ?
      `;
      db.query(sql, [id], (err, result) => {
        if (err) return callback(err);
        const recruteur = result.length ? result[0] : null;
        callback(null, recruteur);
      });
    },

    
    rejoindre: function (userId, siren, cb) {
    /* 1) créer l’association (ignore si déjà présente) */
    db.query(
      "INSERT IGNORE INTO Recruteur (id, organisation) VALUES (?, ?)",
      [userId, siren],
      (err) => {
        if (err) return cb(err);

        /* 2) passer l’utilisateur au statut 2 = recruteur */
        db.query(
          "UPDATE Utilisateur SET statut = 2 WHERE id = ?",
          [userId],
          (err2) => cb(err2)
        );
      }
    );
  },
    supprimerRecruteur: function (id, cb) {
    db.query("DELETE FROM Recruteur WHERE id = ?", [id], cb);
  },
}
