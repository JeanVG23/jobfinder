var db = require("./connexion.js");

module.exports = {
  isAdmin: function (id, callback) {
    db.query(
      "SELECT a.id, u.mail FROM Administrateur a JOIN Utilisateur u ON a.id = u.id WHERE a.id = ?",
      [id],
      function (err, result) {
        if (err) return callback(err, false);
        const isAdmin = result.length > 0;
        callback(null, isAdmin);
      }
    );
  },
  isRecruteur: function (id, callback) {
    db.query(
      "SELECT r.id, u.mail FROM Recruteur r JOIN Utilisateur u ON r.id = u.id WHERE r.id = ? AND r.status = 'validé'",
      [id],
      function (err, result) {
        if (err) return callback(err, false);
        const isRecruteur = result.length > 0;
        callback(null, isRecruteur);
      }
    );
  },
};
