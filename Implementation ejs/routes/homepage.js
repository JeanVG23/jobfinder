const express = require("express");
const router = express.Router();
const userModel = require("../model/utilisateur");
const authModel = require("../model/authentification.js");

router.get("/", (req, res) => {
  res.render("HomePage", { title: "Accueil" });
});

router.get("/inscription", (req, res) => {
  res.render("inscription", { title: "Inscription" });
});

router.post("/inscription", (req, res, next) => {
  const { nom, mail, password, telephone } = req.body;

  if (!nom || !mail || !password) {
    return res.status(400).send("Champs manquants.");
  }
  userModel.readFromMail(mail, (err, user) => {
    if (err) {
      console.error("Erreur lors de la vérification de l'email :", err);
      return next(err);
    }
    if (user) {
      return res.render("inscription", {
        title: "Inscription",
        error: "Cette adresse email est déjà utilisée.",
        formData: { nom, telephone },
      });
    }
    userModel.insererUtilisateur(nom, mail, password, telephone, (err) => {
      if (err) {
        console.error("Erreur lors de l'inscription :", err);
        return next(err);
      }
      return res.redirect("/connexion");
    });
  });
}),
  router.get("/connexion", (req, res) => {
    res.render("connexion", { title: "Connexion" });
  });

router.post("/connexion", (req, res, next) => {
  const { mail, password } = req.body;

  userModel.areValid(mail, password, (isValid, userID) => {
    if (!isValid) {
      return res.redirect("/connexion");
    }

    req.session.user = mail;
    req.session.userID = userID;

    req.session.isAdmin = false;
    req.session.isRecruteur = false;

    authModel.isAdmin(userID, (err, isAdmin) => {
      if (err) return next(err);

      if (isAdmin) {
        req.session.isAdmin = true;
        return res.redirect("/admin/adminAccueil");
      }

      authModel.isRecruteur(userID, (err2, isRec) => {
        if (err2) return next(err2);

        if (isRec) {
          req.session.isRecruteur = true;
          return res.redirect("/recruteur/recrAccueil");
        }
        return res.redirect("/utilisateur/userAccueil");
      });
    });
  });
});

router.get("/deconnexion", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.log(err);
      return res.redirect("/");
    }
    res.redirect("/");
  });
});

router.get("/profil", (req, res) => {
  if (req.session.user) {
    res.send(`Bienvenue sur votre profil, ${req.session.user} !`);
  } else {
    res.redirect("/connexion");
  }
});

module.exports = router;
