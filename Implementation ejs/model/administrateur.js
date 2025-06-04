var db = require("./connexion.js");

module.exports = {
  readall: function (callback) {
    db.query(
      "SELECT a.id, u.mail FROM Administrateur a JOIN Utilisateur u ON a.id = u.id;",
      function (err, result) {
        if (err) return callback(err);
        callback(null, result);
      }
    );
  },
  insert: function (id, callback) {
    db.query(
      "INSERT INTO Administrateur (id) VALUES (?)",
      [id],
      function (err, result) {
        if (err) throw err;
        callback(result);
      }
    );
  },
  supprimerAdministrateur: function (id, cb) {
    db.query("DELETE FROM Administrateur WHERE id = ?", [id], cb);
  },
};
