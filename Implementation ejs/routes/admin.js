var express = require("express");
var router = express.Router();
const utilisateurModel = require("../model/utilisateur.js");
const organisationModel = require("../model/organisation.js");
const recruteurModel = require("../model/recruteur.js");
const administrateurModel = require("../model/administrateur.js");
const authentificationModel = require("../model/authentification.js");
const offreModel = require("../model/offre.js")

router.use((req, res, next) => {
  if (!req.session || !req.session.isAdmin) {
    return res.redirect("/connexion");
  }
  next();
});

router.get("/adminAccueil", function (req, res, next) {
  if (!req.session.userID) {
    return res.redirect("/connexion");
  }

  administrateurModel.readall((errAdmins, adminRows) => {
    if (errAdmins) return next(errAdmins);

    const emailsAdmins = adminRows.map((a) => a.mail);
    if (!emailsAdmins.includes(req.session.user)) {
      return res.redirect("/connexion");
    }

    utilisateurModel.readall((usersRaw) => {
      const processed = [];
      let countDone = 0;

      if (usersRaw.length === 0) {
        return res.render("admin/adminAccueil", {
          title: "Liste des utilisateurs",
          utilisateurs: [],
          adminIds: [],
          isRecruteur: req.session.isRecruteur || false,
        });
      }

      usersRaw.forEach((u) => {
        authentificationModel.isAdmin(u.id, (errA, isAdmin) => {
          if (errA) return next(errA);
          recruteurModel.readFromId(u.id, (errRecr, recr) => {
            if (errRecr) return next(errRecr);

            let role = "Utilisateur";
            if (isAdmin) {
              role = "Administrateur";
            } else if (recr && recr.status === "validé") {
              role = "Recruteur";
            }

            processed.push({
              id: u.id,
              nom: u.nom,
              mail: u.mail,
              statut: u.statut,
              role,
            });

            countDone++;
            if (countDone === usersRaw.length) {
              const adminIds = processed
                .filter((x) => x.role === "Administrateur")
                .map((x) => x.id);

              res.render("admin/adminAccueil", {
                title: "Liste des utilisateurs",
                utilisateurs: processed,
                adminIds,
                isRecruteur: req.session.isRecruteur || false,
              });
            }
          });
        });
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
      return next(err);
    }
    res.redirect("/admin/adminAccueil");
  });
});

router.get("/adminAccueil/modifUtilisateur/:id", (req, res, next) => {
  if (!req.session.userID) {
    return res.redirect("/connexion");
  }

  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(400).send("ID utilisateur invalide.");
  }

  utilisateurModel.readFromId(id, (errUser, user) => {
    if (errUser) return next(errUser);
    if (!user)    return res.status(404).send("Utilisateur non trouvé.");

    recruteurModel.readFromId(id, (errRecr, recr) => {
      if (errRecr) return next(errRecr);

      const organisation_siren = recr ? recr.organisation_siren : "";

      administrateurModel.readall((errAdmins, adminRows) => {
        if (errAdmins) return next(errAdmins);
        const adminIds = adminRows.map(a => a.id);
        const isAdmin  = adminIds.includes(id);

        organisationModel.readall((errOrga, organisations) => {
          if (errOrga) return next(errOrga);

          const utilisateur = {
            id,
            nom:       user.nom,
            mail:      user.mail,
            telephone: user.telephone,
            organisation_siren,
            isAdmin
          };

          res.render("admin/modifUtilisateur", {
            title:           "Modification d'un utilisateur",
            utilisateur,
            organisations,
            isRecruteur:     req.session.isRecruteur || false,
            currentAdminId:  req.session.userID   
          });
        });
      });
    });
  });
});



router.get("/adminOrga", function (req, res, next) {
  if (!req.session.userID) {
    return res.redirect("/connexion");
  }
  result = organisationModel.readall(function (err, result) {
    res.render("admin/adminOrga", {
      title: "Liste des organisations",
      organisations: result,
      isRecruteur: req.session.isRecruteur || false,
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
      isRecruteur: req.session.isRecruteur || false,
    });
  });
});

router.get("/adminRecruteurs", (req, res, next) => {
  if (!req.session.userID) return res.redirect("/connexion");

  administrateurModel.readall((errAdmins, adminRows) => {
    if (errAdmins) return next(errAdmins);
    const emailsAdmins = adminRows.map((a) => a.mail);
    if (!emailsAdmins.includes(req.session.user)) {
      return res.redirect("/connexion");
    }

    recruteurModel.readall((err, recruteurs) => {
      if (err) return next(err);
      // recruteurs = [{ id, organisation_siren, organisation_nom, nom, mail, status }, …]
      res.render("admin/adminRecruteurs", {
        title: "Liste des recruteurs",
        recruteurs,
        isRecruteur: req.session.isRecruteur || false,
      });
    });
  });
});

router.get("/adminRecruteurs/descriptifRecr/:id", (req, res, next) => {
  if (!req.session.userID) return res.redirect("/connexion");

  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).send("ID invalide.");

  administrateurModel.readall((errAdmins, adminRows) => {
    if (errAdmins) return next(errAdmins);
    const emailsAdmins = adminRows.map((a) => a.mail);
    if (!emailsAdmins.includes(req.session.user)) {
      return res.redirect("/connexion");
    }

    recruteurModel.readFromId(id, (errRecr, recr) => {
      if (errRecr) return next(errRecr);
      if (!recr) return res.status(404).send("Recruteur introuvable.");

      res.render("admin/descriptifRecr", {
        title: "Descriptif d’un recruteur",
        recruteur: recr,
        isRecruteur: req.session.isRecruteur || false,
      });
    });
  });
});

router.post("/adminAccueil/modifUtilisateur", (req, res, next) => {
  const currentAdminId = req.session.userID;
  const id             = parseInt(req.body.id, 10);
  const name           = req.body.name;
  const mail           = req.body.mail;
  const telephone      = req.body.telephone;
  const newSiren       = req.body.organisation || "";
  const wantAdmin      = !!req.body.adminRole;

  
  utilisateurModel.update(id, name, mail, telephone, (err) => {
    if (err) return next(err);

    recruteurModel.readFromId(id, (errRecr, existingRecr) => {
      if (errRecr) return next(errRecr);
      const isRecr = !!existingRecr;

      function suiteAdmin() {
        administrateurModel.readall((errAdmins, adminRows) => {
          if (errAdmins) return next(errAdmins);
          const adminIds       = adminRows.map(a => a.id);
          const isAlreadyAdmin = adminIds.includes(id);

          if (wantAdmin && !isAlreadyAdmin) {
            return administrateurModel.insert(id, (errIns) => {
              if (errIns) return next(errIns);
              res.redirect("/admin/adminAccueil");
            });
          }

          if (!wantAdmin && isAlreadyAdmin) {
            if (id === currentAdminId) {
              return administrateurModel.supprimerAdministrateur(id, (errDel) => {
                if (errDel) return next(errDel);
                res.redirect("/admin/adminAccueil");
              });
            } else {
              return res.redirect("/admin/adminAccueil");
            }
          }

          res.redirect("/admin/adminAccueil");
        });
      }

      if (!newSiren) {
        if (isRecr) {
          return offreModel.supprimerOffresParRecruteur(id, (errOff) => {
            if (errOff) return next(errOff);
            recruteurModel.supprimerRecruteur(id, (errDelRecr) => {
              if (errDelRecr) return next(errDelRecr);
              suiteAdmin();
            });
          });
        }
        return suiteAdmin();
      } else {

        if (isRecr) {
          return recruteurModel.updateOrganisation(id, newSiren, (errUpd) => {
            if (errUpd) return next(errUpd);
            return recruteurModel.validerRecruteur(id, (errVal) => {
              if (errVal) return next(errVal);
              suiteAdmin();
            });
          });
        }

        return recruteurModel.rejoindre(id, newSiren, (errAdd) => {
          if (errAdd) return next(errAdd);
          recruteurModel.validerRecruteur(id, (errVal) => {
            if (errVal) return next(errVal);
            suiteAdmin();
          });
        });
      }
    });
  });
});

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

router.post("/adminRecruteurs/descriptifRecr/:id/valider", (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  recruteurModel.validerRecruteur(id, (err) => {
    if (err) return next(err);
    res.redirect("/admin/adminRecruteurs");
  });
});

router.post("/adminRecruteurs/descriptifRecr/:id/refuser", (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  recruteurModel.refuserRecruteur(id, (err) => {
    if (err) return next(err);
    res.redirect("/admin/adminRecruteurs");
  });
});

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

router.post("/adminRecruteurs/:id/validerRecruteur", function (req, res, next) {
  const id = req.params.id;
  recruteurModel.validerRecruteur(id, function (result) {
    res.redirect("/admin/adminRecruteurs");
  });
});

router.post("/adminRecruteurs/:id/refuserRecruteur", function (req, res, next) {
  const id = req.params.id;
  recruteurModel.refuserRecruteur(id, function (result) {
    res.redirect("/admin/adminRecruteurs");
  });
});

module.exports = router;
