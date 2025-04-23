var db = require('./connexion.js');


module.exports = {
    readfromname: function (name, callback) {
        db.query(`SELECT u.id as id,
            u.nom as nom,
            u.mail as mail,
            u.mdp as mdp,
            u.telephone as telephone,
            u.date_creation as date_creation,
            u.statut as statut            
            FROM Utilisateur u WHERE nom = ?`, [name], function (err, result) {
            if (err) throw err;
            callback(result);
        });
    },
    
    readfromid: function (id, callback) {
        db.query(`SELECT u.id as id,
            u.nom as nom,
            u.mail as mail,
            u.mdp as mdp,
            u.telephone as telephone,
            u.date_creation as date_creation,
            u.statut as statut FROM Utilisateur u WHERE id = ?`, [id], function (err, results) {
            if (err) return callback(err);
            callback(null, results[0] || null);
        });
    },
    readall: function (callback) {
        db.query(`SELECT u.id as id,
            u.nom as nom,
            u.mail as mail,
            u.mdp as mdp,
            u.telephone as telephone,
            u.date_creation as date_creation,
            u.statut as statut
            FROM Utilisateur u` , function (err, result) {
            if (err) throw err;
            callback(result);
        });
    },
    areValid: function (id, password, callback) {
        sql = "SELECT mdp FROM Utilisateur WHERE id = ?";
        rows = db.query(sql, id, function (err, result) {
            if (err) throw err;
            if (rows.length == 1 && rows[0].pwd === password) {
                callback(true);
            } else {
                callback(false);
            }
        });
    },
    insert: function (nom, mail, mdp, telephone, statut, callback) {
        db.query("INSERT INTO Utilisateur (nom, mail, mdp, telephone, date_creation, statut) VALUES (?, ?, ?, ?, NOW(),?)", [nom, mail, mdp, telephone, statut], function (err, result) {
            if (err) throw err;
            callback(result);
        });
    }
}