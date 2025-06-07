var db = require("./connexion.js");

module.exports = {
  readall: function(callback) {
    const sql = `
      SELECT r.id       AS id,
             r.organisation AS organisation_siren,
             o.nom       AS organisation_nom,
             u.nom       AS nom,
             u.mail      AS mail,
             r.status    AS status
        FROM Recruteur r
   LEFT JOIN Organisation o ON r.organisation = o.siren
   LEFT JOIN Utilisateur  u ON r.id           = u.id
   ORDER BY r.status DESC, u.nom ASC
    `;
    db.query(sql, (err, result) => {
      if (err) return callback(err);
      callback(null, result);
    });
  },

  readFromId: function(id, callback) {
    const sql = `
      SELECT r.id              AS id,
             r.organisation    AS organisation_siren,
             o.nom             AS organisation_nom,
             o.siege_social    AS siege_social,
             o.type            AS organisation_type,
             u.nom             AS nom,
             u.mail            AS mail,
             u.telephone       AS telephone,
             r.status          AS status
        FROM Recruteur r
   LEFT JOIN Organisation o ON r.organisation = o.siren
   LEFT JOIN Utilisateur  u ON r.id           = u.id
       WHERE r.id = ?
    `;
    db.query(sql, [id], (err, rows) => {
      if (err) return callback(err);
      const recruteur = rows.length ? rows[0] : null;
      callback(null, recruteur);
    });
  },

    
  rejoindre: function(userId, siren, cb) {
    db.query(
      "INSERT IGNORE INTO Recruteur (id, organisation) VALUES (?, ?)",
      [userId, siren],
      err => {
        if (err) return cb(err);
        db.query(
          "UPDATE Utilisateur SET statut = 2 WHERE id = ?",
          [userId],
          cb
        );
      }
    );
  },

  supprimerRecruteur: function (id, cb) {
    db.query("DELETE FROM Recruteur WHERE id = ?", [id], cb);
  },

  updateOrganisation: function(id, newSiren, cb) {
    const sql = `
      UPDATE Recruteur
         SET organisation = ?
       WHERE id = ?
    `;
    db.query(sql, [newSiren, id], cb);
  },

  validerRecruteur: function(id, cb) {
    db.query(
      "UPDATE Recruteur SET status = 'validé' WHERE id = ?",
      [id],
      cb
    );
  },

  refuserRecruteur: function(id, cb) {
    db.query(
      "UPDATE Recruteur SET status = 'refusé' WHERE id = ?",
      [id],
      cb
    );
  },
}
