var db = require("./connexion.js");

module.exports = {
  readall: function (callback) {
    db.query(
      `
            SELECT o.siren as siren,
            o.nom as nom,
            o.siege_social as siege_social,
            o.type as type,
            o.verification as verification
            FROM Organisation o`,
      function (err, result) {
        if (err) return callback(err);
        callback(null, result);
      }
    );
  },

  readFromSiren: function (siren, callback) {
    db.query(
      `
            SELECT o.siren as siren,
            o.nom as nom,
            o.siege_social as siege_social,
            o.type as type,
            o.verification as verification
            FROM Organisation o WHERE o.siren = ?`,
      [siren],
      function (err, result) {
        if (err) throw err;
        callback(result[0]);
      }
    );
  },
  insererOrga: function (data, cb) {
    const { siren, nom, siege_social, type } = data;

    /* 1) s’assurer que le type existe (ou l’ignorer s’il existe déjà) */
    db.query("INSERT IGNORE INTO Type (type) VALUES (?)", [type], (err) => {
      if (err) return cb(err);

      /* 2) insérer l’organisation */
      db.query(
        `INSERT INTO Organisation
             (siren, nom, siege_social, type, verification)
           VALUES
             (?, ?, ?, ?, 'en_attente_de_validation')`,
        [siren, nom, siege_social, type],
        (err2, result) => {
          if (err2) {
            if (err2.code === "ER_DUP_ENTRY") {
              return cb(new Error("Ce numéro SIREN est déjà enregistré."));
            }
            return cb(err2);
          }
          cb(null, result); // succès
        }
      );
    });
  },
  acceptOrga: function (siren, callback) {
    db.query(
      `
        UPDATE Organisation
        SET verification = 'validé'
        WHERE siren = ?`,
      [siren],
      function (err, result) {
        if (err) throw err;
        callback(result);
      }
    );
  },
  refusOrga: function (siren, callback) {
    db.query(
      `
        UPDATE Organisation
        SET verification = 'non_validé'
        WHERE siren = ?`,
      [siren],
      function (err, result) {
        if (err) throw err;
        callback(result);
      }
    );
  },
readAllTypes: function (callback) {
  db.query("SELECT type FROM Type", (err, result) => {
    if (err) return callback(err);
    const types = result.map(r => r.type);
    callback(null, types);
  });
},
  updateOrganisationDetails: function({ siren, nom, siege_social, type }, callback) {
  const sql = `
    UPDATE Organisation
       SET nom = ?, siege_social = ?, type = ?
     WHERE siren = ?
  `;
  db.query(sql, [nom, siege_social, type, siren], callback);
  },
};
