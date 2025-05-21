const userModel = require("../model/utilisateur");

var express = require("express");
var router = express.Router();

router.get("/", function (req, res, next) {
  res.render("HomePage", { title: "Accueil" });
});

router.get("/inscription", function (req, res, next) {
  res.render("inscription", { title: "Inscription" });
});

router.post("/connexion", function (req, res, next) {
  result = userModel.areValid(
    req.body.mail,
    req.body.password,
    function (result) {
      if (result) {
        req.session.user = req.body.mail;
        req.session.role = "utilisateur";
        res.redirect("/utilisateur/userAccueil");
        //res.redirect("/profil");
      } else {
        res.redirect("/connexion");
      }
    }
  );
});

router.get("/connexion", function (req, res, next) {
  res.render("connexion", { title: "Connexion" });
});

router.post("/deconnexion", function (req, res, next) {
  req.session.destroy((err) => {
    if (err) {
      console.log(err);
    } else {
      res.redirect("/deconnexion");
    }
  });
});

router.get("/deconnexion", function (req, res, next) {
  res.render("homepage", { title: "Accueil" });
});

router.get("/profil", (req, res) => {
  if (req.session.user) {
    res.send("Bienvenue sur votre profil, " + req.session.user + "!");
  } else {
    res.redirect("/login");
  }
});

module.exports = router;
