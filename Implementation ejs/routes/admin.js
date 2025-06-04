var express = require("express");
var router = express.Router();
const utilisateurModel = require("../model/utilisateur.js");
const organisationModel = require("../model/organisation.js");
const recruteurModel = require("../model/recruteur.js");
const administrateurModel = require("../model/administrateur.js");

/* GET users listing. */
router.get("/", function (req, res, next) {
  res.send("respond with a resource");
});

router.get("/adminAccueil", function (req, res, next) {
  administrateurModel.readall(function (liste_administrateur) {
    var verif = false;
    for (let i = 0; i < liste_administrateur.length; i++) {
      if (req.session.user == liste_administrateur[i].mail) {
        verif = true;
        break;
      }
    }
    if (!verif) {
      console.log("Vous n'êtes pas administrateur");
      return res.redirect("/connexion");
    }
    utilisateurModel.readall(function (result) {
      res.render("admin/adminAccueil", {
        title: "Liste des utilisateurs",
        utilisateurs: result,
      });
    });
  });
});

router.get("/adminAccueil/modifUtilisateur/:id", function (req, res, next) {
  const id = req.params.id;
  console.log("ID de l'utilisateur à modifier :", id);
  result = utilisateurModel.readfromid(id, function (result) {
    console.log("Résultat de la recherche de l'utilisateur :", result);
    res.render("admin/modifUtilisateur", {
      title: "Modification d'un utilisateur",
      utilisateur: result,
    });
  });
});

router.get("/adminOrga", function (req, res, next) {
  result = organisationModel.readall(function (result) {
    res.render("admin/adminOrga", {
      title: "Liste des organisations",
      organisations: result,
    });
  });
});

router.get("/adminOrga/descriptifOrga/:siren", function (req, res, next) {
  const siren = req.params.siren;
  result = organisationModel.readFromSiren(siren, function (result) {
    res.render("admin/descriptifOrga", {
      title: "Descriptif d'une organisation",
      organisation: result,
    });
  });
});

router.get("/adminRecruteurs", function (req, res, next) {
  result = recruteurModel.readall(function (result) {
    res.render("admin/adminRecruteurs", {
      title: "Liste des recruteurs",
      recruteurs: result,
    });
  });
});

router.get("/adminRecruteurs/descriptifRecr/:id", function (req, res, next) {
  const id = req.params.id;
  result = recruteurModel.readFromId(id, function (result) {
    res.render("admin/descriptifRecr", {
      title: "Descriptif d'un recruteur",
      recruteur: result,
    });
  });
});

router.post("/adminAccueil/modifUtilisateur", function (req, res, next) {
  const id = req.body.id;
  const name = req.body.name;
  const mail = req.body.mail;
  const telephone = req.body.telephone;

  utilisateurModel.update(id, name, mail, telephone, function (result) {
    res.redirect("/admin/adminAccueil");
  });
});

router.post(
  "/adminAccueil/supprimerUtilisateur/:id",
  function (req, res, next) {
    const id = req.params.id;
    utilisateurModel.deleteUser(id, function (result) {
      res.redirect("/admin/adminAccueil");
    });
  }
);

router.post(
  "/adminOrga/descriptifOrga/:siren/validerOrga",
  function (req, res, next) {
    const siren = req.params.siren;
    organisationModel.acceptOrga(siren, function (result) {
      res.redirect("/admin/adminOrga");
    });
  }
);

router.post(
  "/adminOrga/descriptifOrga/:siren/refuserOrga",
  function (req, res, next) {
    const siren = req.params.siren;
    organisationModel.refusOrga(siren, function (result) {
      res.redirect("/admin/adminOrga");
    });
  }
);

module.exports = router;
