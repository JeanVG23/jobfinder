const userModel = require("../model/utilisateur");
const authModel = require("../model/authentification.js");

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
    function (result, userID) {
      if (result) {
        req.session.user = req.body.mail;
        req.session.userID = userID;
        isAdmin = authModel.isAdmin(userID, function (isAdmin) {
          if (isAdmin) {
            req.session.isAdmin = true;
            res.redirect("/admin/adminAccueil");
          } else {
            isRecruteur = authModel.isRecruteur(userID, function (isRecruteur) {
              if (isRecruteur) {
                req.session.isRecruteur = true;
                res.redirect("/recruteur/recrAccueil");
              } else {
                res.redirect("/utilisateur/userAccueil");
              }
            });
          }
        });

        isRecruteur = authModel.isRecruteur(userID, function (isRecruteur) {
          if (isRecruteur) {
            req.session.isRecruteur = true;
            isAdmin = authModel.isAdmin(userID, function (isAdmin) {
              if (isAdmin) {
                req.session.isAdmin = true;
                res.redirect("/admin/adminAccueil");
              } else {
                res.redirect("/recruteur/recrAccueil");
              }
            });
          } else {
            res.redirect("/utilisateur/userAccueil");
          }
        });
      } else {
        res.redirect("/connexion");
      }
    }
  );
});

router.get("/connexion", function (req, res, next) {
  res.render("connexion", { title: "Connexion" });
});

router.get("/deconnexion", function (req, res, next) {
  req.session.destroy((err) => {
    if (err) {
      console.log(err);
    } else {
      res.redirect("/");
    }
  });
});

router.get("/profil", (req, res) => {
  if (req.session.user) {
    res.send("Bienvenue sur votre profil, " + req.session.user + "!");
  } else {
    res.redirect("/login");
  }
});

module.exports = router;
