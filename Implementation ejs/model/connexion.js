var mysql = require('mysql');

var pool = mysql.createPool({
    host: "tuxa.sme.utc",
    user: "sr10p028",
    password: "TXi326jX2dxc",
    database: "sr10p028",
    multipleStatements: true,
});

module.exports = pool;