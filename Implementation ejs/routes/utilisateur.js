var express = require("express");
var router = express.Router();
const utilisateurModel = require("../model/utilisateur.js");
const candidatureModel = require("../model/candidat.js");
const organisationModel = require('../model/organisation.js');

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

router.post('/creerOrga', (req, res, next) => {
  const { nom, siren, siege_social, type } = req.body;

  if (!nom || !siren || !siege_social || !type) {
    return res.status(400).render('utilisateur/devenirRecr', {
      title : 'Devenir recruteur',
      error : 'Tous les champs sont obligatoires.'
    });
  }

  organisationModel.insererOrga({ nom, siren, siege_social, type }, (err) => {
    if (err) {
      /* siren déjà pris ou autre erreur */
      return next(err);
    }
    /* succès → on peut rediriger vers la page de choix d’orga
       ou afficher un message de succès */
    res.redirect('/utilisateur/devenirRecr?ok=1');
  });
});

module.exports = router;
