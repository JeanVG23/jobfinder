var db = require('./connexion.js');


module.exports = {
    readall: function (callback) {
        db.query(`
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
    readFromId: function (id,callback) {
        db.query(`
            SELECT r.id as id,
            r.organisation as organisation,
            u.nom as nom,
            u.mail as mail
            FROM Recruteur r
            JOIN Utilisateur u
            ON r.id = ?`,[id] ,function (err, result) {
            if (err) throw err;
            callback(result[0]);
        });
    },
}