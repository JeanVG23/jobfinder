var express = require("express");
var router = express.Router();
const utilisateurModel = require("../model/utilisateur.js");
const organisationModel = require("../model/organisation.js");
const recruteurModel = require("../model/recruteur.js");
const administrateurModel = require("../model/administrateur.js");

router.get("/adminAccueil", function (req, res, next) {
    if (!req.session.userID) {
      return res.redirect("/connexion");
    }
  administrateurModel.readall((errAdmins, adminRows) => {
    if (errAdmins) return next(errAdmins);

    let verif = false;
    for (let i = 0; i < adminRows.length; i++) {
      if (req.session.user === adminRows[i].mail) {
        verif = true;
        break;
      }
    }
    if (!verif) {
      console.log("Vous n'êtes pas administrateur");
      return res.redirect("/connexion");
    }

    utilisateurModel.readall((utilisateurs) => {
      const adminIds = adminRows.map(a => a.id);
      res.render("admin/adminAccueil", {
        title: "Liste des utilisateurs",
        utilisateurs,
        adminIds
      });
    });
  });
});

router.post("/adminAccueil/supprimerUtilisateur/:id", (req, res, next) => {
  const idUser = parseInt(req.params.id, 10);
  if (isNaN(idUser)) {
    return res.status(400).send("ID utilisateur invalide.");
  }
  utilisateurModel.deleteUserCascade(idUser, (err) => {
    if (err) {
      // Par exemple : tentative de supprimer un administrateur
      return next(err);
    }
    res.redirect("/admin/adminAccueil");
  });
});

router.get("/adminAccueil/modifUtilisateur/:id", function (req, res, next) {
  if (!req.session.userID) {
      return res.redirect("/connexion");
  }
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
  if (!req.session.userID) {
      return res.redirect("/connexion");
  }
  result = organisationModel.readall(function (result) {
    res.render("admin/adminOrga", {
      title: "Liste des organisations",
      organisations: result,
    });
  });
});

router.get("/adminOrga/descriptifOrga/:siren", function (req, res, next) {
  if (!req.session.userID) {
      return res.redirect("/connexion");
  }
  const siren = req.params.siren;
  result = organisationModel.readFromSiren(siren, function (result) {
    res.render("admin/descriptifOrga", {
      title: "Descriptif d'une organisation",
      organisation: result,
    });
  });
});

router.get("/adminRecruteurs", function (req, res, next) {
  if (!req.session.userID) {
      return res.redirect("/connexion");
  }
  result = recruteurModel.readall(function (result) {
    res.render("admin/adminRecruteurs", {
      title: "Liste des recruteurs",
      recruteurs: result,
    });
  });
});

router.get("/adminRecruteurs/descriptifRecr/:id", function (req, res, next) {
  if (!req.session.userID) {
      return res.redirect("/connexion");
  }
  const id = req.params.id;
  result = recruteurModel.readFromId(id, function (err, result) {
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
