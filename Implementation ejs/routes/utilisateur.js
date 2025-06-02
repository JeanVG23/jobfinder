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
    offres = utilisateurModel.verificationCandidature(
      req.session.userID,
      function (offres) {
        res.render("utilisateur/userAccueil", {
          title: "Liste des offres",
          offers: result,
          offres_avec_candidature: offres,
        });
      }
    );
  });
});

router.post("/userAccueil", function (req, res, next) {
  if (!req.session.user) {
    return res.redirect("/connexion");
  }
  const userID = req.session.userID;
  const offerID = req.body.numero_offre;
  utilisateurModel.ajoutCandidature(userID, offerID, function (err, result) {
    if (err) {
      console.log("Échec de l'ajout de la candidature");
      return res.redirect("/utilisateur/userAccueil/");
    }
    if (result.affectedRows > 0) {
      console.log("Candidature ajoutée avec succès");
    } else {
      console.log("Échec de l'ajout de la candidature");
    }
    res.redirect("/utilisateur/userAccueil/");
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
