var express = require('express');
var router = express.Router();


router.get('/', function (req, res, next) {
  res.render("HomePage", { title: 'Accueil' });
});

router.get('/inscription', function (req, res, next) {
  res.render("inscription", { title: 'Inscription' });
});

router.get('/connexion', function (req, res, next) {
  res.render("connexion", { title: 'Connexion' });
});

module.exports = router;
