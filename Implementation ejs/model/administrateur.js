var db = require("./connexion.js");

module.exports = {
  readall: function (callback) {
    db.query("SELECT * FROM Administrateur", function (err, result) {
      if (err) throw err;
      callback(result);
    });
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
};
