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
    },
    insererOrga: function (data, cb) {
        const {siren, nom, siege_social, type} = data;
        db.query(
            'INSERT INTO Organisation(siren, nom, siege_social, type, verification) VALUES(?, ?, ?, ?, "en_attente_de_validation")',
            [siren, nom, siege_social, type],
            (err, result) => {
            if (err) return cb(err);
            cb(null, result);
            },
        );
        }

}