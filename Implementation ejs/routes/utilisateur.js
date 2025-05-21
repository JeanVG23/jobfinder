var express = require("express");
var router = express.Router();
const utilisateurModel = require("../model/utilisateur.js");
const candidatureModel = require("../model/candidat.js");

router.get("/", function (req, res, next) {
  res.send("respond with a resource");
});

router.get("/userAccueil", function (req, res, next) {
  if (!req.session.user) {
    res.redirect("/connexion");
  }
  result = utilisateurModel.readoffer(function (result) {
    res.render("utilisateur/userAccueil", {
      title: "Liste des utilisateurs",
      offers: result,
    });
  });
});

router.get("/userAccueil/descriptifOffre/:numero", function (req, res, next) {
  const numero = req.params.numero;
  result = utilisateurModel.readofferfromnumero(numero, function (result) {
    res.render("utilisateur/descriptifOffre", {
      title: "Descriptif de l'offre",
      offer: result,
    });
  });
});

router.get("/gestionCandidature", (req, res, next) => {
  /* Dans votre appli vous avez sûrement req.session.userId */
  const userId = req.session?.userId || 3;
  candidatureModel.readByUser(userId, (err, liste) => {
    if (err) return next(err);
    res.render("utilisateur/gestionCandidature", {
      title: "Gestion de mes candidatures",
      cands: liste,
    });
  });
});

router.get("/devenirRecr", function (req, res, next) {
  res.render("utilisateur/devenirRecr", { title: "Devenir Recruteur" });
});

module.exports = router;
