var express = require("express");
var router = express.Router();
const utilisateurModel = require("../model/utilisateur.js");
const organisationModel = require("../model/organisation.js");
const recruteurModel = require("../model/recruteur.js");
const administrateurModel = require("../model/administrateur.js");
const authentificationModel = require("../model/authentification.js");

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

router.get("/adminAccueil/modifUtilisateur/:id", function (req, res, next) {
  if (!req.session.userID) {
    return res.redirect("/connexion");
  }

  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(400).send("ID utilisateur invalide.");
  }

  utilisateurModel.readFromId(id, (errUser, user) => {
    if (errUser) return next(errUser);
    if (!user) return res.status(404).send("Utilisateur non trouvé.");

    recruteurModel.readFromId(id, (errRecr, recr) => {
      if (errRecr) return next(errRecr);
      const organisation_siren = recr ? recr.organisation : "";

      administrateurModel.readall((errAdmins, adminRows) => {
        if (errAdmins) return next(errAdmins);
        const adminIds = adminRows.map((a) => a.id);
        const isAdmin = adminIds.includes(id);

        organisationModel.readall((errOrga, organisations) => {
          if (errOrga) return next(errOrga);

          const utilisateur = {
            id: user.id,
            nom: user.nom,
            mail: user.mail,
            telephone: user.telephone,
            organisation_siren, // "" ou le siren actuel
            isAdmin, // true/false
          };

          res.render("admin/modifUtilisateur", {
            title: "Modification d'un utilisateur",
            utilisateur,
            organisations,
            isRecruteur: req.session.isRecruteur || false,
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

router.post("/adminAccueil/modifUtilisateur", function (req, res, next) {
  const id = parseInt(req.body.id, 10);
  const name = req.body.name;
  const mail = req.body.mail;
  const telephone = req.body.telephone;

  const newSiren = req.body.organisation || "";
  const wantAdmin = !!req.body.adminRole;

  // 1) Mettre à jour Utilisateur (nom, mail, téléphone)
  utilisateurModel.update(id, name, mail, telephone, function (errUpdateUser) {
    if (errUpdateUser) return next(errUpdateUser);

    // 2) Gérer la partie “Recruteur” selon l’organisation sélectionnée
    recruteurModel.readFromId(id, function (errRecr, existingRecr) {
      if (errRecr) return next(errRecr);

      const isRecr = !!existingRecr; // true si l’utilisateur existait déjà comme recruteur

      function suiteAdmin() {
        // 3) Gérer la partie “Administrateur” (ajout ou suppression)
        administrateurModel.readall((errAdmins, adminRows) => {
          if (errAdmins) return next(errAdmins);
          const adminIds = adminRows.map((a) => a.id);
          const isAlreadyAdmin = adminIds.includes(id);

          if (wantAdmin) {
            // si on coche “Admin” et que l’utilisateur n’est pas déjà admin, on insère
            if (!isAlreadyAdmin) {
              administrateurModel.insert(id, (errInsertAdmin) => {
                if (errInsertAdmin) return next(errInsertAdmin);
                return res.redirect("/admin/adminAccueil");
              });
            } else {
              return res.redirect("/admin/adminAccueil");
            }
          } else {
            // si on décoche “Admin” et que l’utilisateur est dans la table Admin, on supprime
            if (isAlreadyAdmin) {
              administrateurModel.supprimerAdministrateur(id, (errDelAdmin) => {
                if (errDelAdmin) return next(errDelAdmin);
                return res.redirect("/admin/adminAccueil");
              });
            } else {
              return res.redirect("/admin/adminAccueil");
            }
          }
        });
      }

      if (!newSiren) {
        if (isRecr) {
          // si l’utilisateur était recruteur, on le supprime de Recruteur
          recruteurModel.supprimerRecruteur(id, (errDelRecr) => {
            if (errDelRecr) return next(errDelRecr);
            return suiteAdmin();
          });
        } else {
          return suiteAdmin();
        }
      } else {
        if (isRecr) {
          // déjà recruteur → on met juste à jour sa colonne organisation
          recruteurModel.updateOrganisation(id, newSiren, (errUpdRecr) => {
            if (errUpdRecr) return next(errUpdRecr);
            return suiteAdmin();
          });
        } else {
          recruteurModel.rejoindre(id, newSiren, (errAddRecr) => {
            if (errAddRecr) return next(errAddRecr);
            return suiteAdmin();
          });
        }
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
