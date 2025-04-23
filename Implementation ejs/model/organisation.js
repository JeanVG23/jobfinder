var db = require('./connexion.js');


module.exports = {
    readall: function (callback) {
        db.query(`
            SELECT o.siren as siren,
            o.nom as nom,
            o.siege_social as siege_social,
            o.type as type,
            o.verification as verification
            FROM Organisation o`, function (err, result) {
            if (err) throw err;
            callback(result);
        });
    },
    readFromSiren: function (siren, callback) {
        db.query(`
            SELECT o.siren as siren,
            o.nom as nom,
            o.siege_social as siege_social,
            o.type as type,
            o.verification as verification
            FROM Organisation o WHERE o.siren = ?`,[siren], function (err, result) {
            if (err) throw err;
            callback(result[0]);
        });
    }
}