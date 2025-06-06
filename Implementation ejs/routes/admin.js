var express = require("express");
var router = express.Router();
const utilisateurModel = require("../model/utilisateur.js");
const organisationModel = require("../model/organisation.js");
const recruteurModel = require("../model/recruteur.js");
const administrateurModel = require("../model/administrateur.js");
const authentificationModel = require("../model/authentification.js");

router.get("/adminAccueil", function (req, res, next) {
  if (!req.session.userID) {
    return res.redirect("/connexion");
  }

  // 1) Vérifier que le visiteur est bien un administrateur
  administrateurModel.readall((errAdmins, adminRows) => {
    if (errAdmins) return next(errAdmins);

    const emailsAdmins = adminRows.map(a => a.mail);
    if (!emailsAdmins.includes(req.session.user)) {
      return res.redirect("/connexion");
    }

    // 2) Charger tous les utilisateurs
    utilisateurModel.readall((usersRaw) => {
      const processed = [];
      let countDone = 0;

      if (usersRaw.length === 0) {
        return res.render("admin/adminAccueil", {
          title:        "Liste des utilisateurs",
          utilisateurs: [],
          adminIds:     []
        });
      }

      usersRaw.forEach(u => {
        // 2.1) Tester isAdmin(u.id)
        authentificationModel.isAdmin(u.id, (errA, isAdmin) => {
          if (errA) return next(errA);

          // 2.2) Charger la ligne correspondante dans Recruteur (donne r.status)
          recruteurModel.readFromId(u.id, (errRecr, recr) => {
            if (errRecr) return next(errRecr);

            // 2.3) Déterminer le rôle
            let role = "Utilisateur";
            if (isAdmin) {
              role = "Administrateur";
            } else if (recr && recr.status === "validé") {
              role = "Recruteur";
            }

            // 2.4) Conserver l’objet enrichi
            processed.push({
              id:     u.id,
              nom:    u.nom,
              mail:   u.mail,
              statut: u.statut,
              role
            });

            countDone++;
            if (countDone === usersRaw.length) {
              // 3) Constituons la liste des adminIds pour masquer le bouton Supprimer
              const adminIds = processed
                .filter(x => x.role === "Administrateur")
                .map(x => x.id);

              // 4) Renvoyer la vue avec le tableau “processed”
              res.render("admin/adminAccueil", {
                title:        "Liste des utilisateurs",
                utilisateurs: processed,
                adminIds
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

  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(400).send("ID utilisateur invalide.");
  }

  // 1. Récupérer les infos de base de l’utilisateur (nom, mail, téléphone, etc.)
  utilisateurModel.readFromId(id, (errUser, user) => {
    if (errUser) return next(errUser);
    if (!user) return res.status(404).send("Utilisateur non trouvé.");

    // 2. Vérifier s’il existe dans Recruteur pour en extraire org.siren
    recruteurModel.readFromId(id, (errRecr, recr) => {
      if (errRecr) return next(errRecr);

      // Si l’utilisateur est recruteur, on récupère son organisation ; sinon on laisse vide.
      const organisation_siren = recr ? recr.organisation : "";

      // 3. Vérifier s’il est déjà administrateur (lecture de tous les admins, puis test)
      administrateurModel.readall((errAdmins, adminRows) => {
        if (errAdmins) return next(errAdmins);
        const adminIds = adminRows.map(a => a.id);
        const isAdmin = adminIds.includes(id);

        // 4. Récupérer la liste complète des organisations pour le <select>
        organisationModel.readall((errOrga, organisations) => {
          if (errOrga) return next(errOrga);

          // 5. Construire l’objet utilisateur que la vue peut consommer
          const utilisateur = {
            id:                 user.id,
            nom:                user.nom,
            mail:               user.mail,
            telephone:          user.telephone,
            organisation_siren,           // "" ou le siren actuel
            isAdmin                       // true/false
          };

          // 6. Rendre la vue avec « utilisateur » et la liste « organisations »
          res.render("admin/modifUtilisateur", {
            title:         "Modification d'un utilisateur",
            utilisateur,
            organisations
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

router.get("/adminRecruteurs", (req, res, next) => {
  if (!req.session.userID) return res.redirect("/connexion");

  // Vérifier que l’utilisateur est admin
  administrateurModel.readall((errAdmins, adminRows) => {
    if (errAdmins) return next(errAdmins);
    const emailsAdmins = adminRows.map(a => a.mail);
    if (!emailsAdmins.includes(req.session.user)) {
      return res.redirect("/connexion");
    }

    // Lire tous les recruteurs enrichis
    recruteurModel.readall((err, recruteurs) => {
      if (err) return next(err);
      // recruteurs = [{ id, organisation_siren, organisation_nom, nom, mail, status }, …]
      res.render("admin/adminRecruteurs", {
        title:       "Liste des recruteurs",
        recruteurs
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
    const emailsAdmins = adminRows.map(a => a.mail);
    if (!emailsAdmins.includes(req.session.user)) {
      return res.redirect("/connexion");
    }

    recruteurModel.readFromId(id, (errRecr, recr) => {
      if (errRecr) return next(errRecr);
      if (!recr) return res.status(404).send("Recruteur introuvable.");

      // On doit également passer la liste des organisations pour info si besoin
      res.render("admin/descriptifRecr", {
        title:     "Descriptif d’un recruteur",
        recruteur: recr
      });
    });
  });
});

router.post("/adminAccueil/modifUtilisateur", function (req, res, next) {
  const id        = parseInt(req.body.id, 10);
  const name      = req.body.name;
  const mail      = req.body.mail;
  const telephone = req.body.telephone;
  // newSiren = "" si on choisit “Aucune organisation”
  const newSiren  = req.body.organisation || "";
  // wantAdmin = true si la checkbox était cochée, false sinon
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
          const adminIds = adminRows.map(a => a.id);
          const isAlreadyAdmin = adminIds.includes(id);

          if (wantAdmin) {
            // si on coche “Admin” et que l’utilisateur n’est pas déjà admin, on insère
            if (!isAlreadyAdmin) {
              administrateurModel.insert(id, (errInsertAdmin) => {
                if (errInsertAdmin) return next(errInsertAdmin);
                return res.redirect("/admin/adminAccueil");
              });
            } else {
              // déjà admin → on redirige directement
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
              // n’était pas admin → on redirige directement
              return res.redirect("/admin/adminAccueil");
            }
          }
        });
      }

      // A) Si newSiren === "" (=> Aucune organisation sélectionnée)
      if (!newSiren) {
        if (isRecr) {
          // si l’utilisateur était recruteur, on le supprime de Recruteur
          recruteurModel.supprimerRecruteur(id, (errDelRecr) => {
            if (errDelRecr) return next(errDelRecr);
            return suiteAdmin();
          });
        } else {
          // n’était pas recruteur → on passe directement à la partie Admin
          return suiteAdmin();
        }
      }
      // B) Si newSiren ≠ "" (=> une organisation est sélectionnée)
      else {
        if (isRecr) {
          // déjà recruteur → on met juste à jour sa colonne organisation
          recruteurModel.updateOrganisation(id, newSiren, (errUpdRecr) => {
            if (errUpdRecr) return next(errUpdRecr);
            return suiteAdmin();
          });
        } else {
          // n’était pas recruteur → on crée un enregistrement Recruteur
          recruteurModel.rejoindre(id, newSiren, (errAddRecr) => {
            if (errAddRecr) return next(errAddRecr);
            return suiteAdmin();
          });
        }
      }
    });
  });
});


router.post("/adminAccueil/supprimerUtilisateur/:id",
  function (req, res, next) {
    const id = req.params.id;
    utilisateurModel.deleteUser(id, function (result) {
      res.redirect("/admin/adminAccueil");
    });
  }
);

router.post("/adminOrga/descriptifOrga/:siren/validerOrga",
  function (req, res, next) {
    const siren = req.params.siren;
    organisationModel.acceptOrga(siren, function (result) {
      res.redirect("/admin/adminOrga");
    });
  }
);

router.post("/adminOrga/descriptifOrga/:siren/refuserOrga",
  function (req, res, next) {
    const siren = req.params.siren;
    organisationModel.refusOrga(siren, function (result) {
      res.redirect("/admin/adminOrga");
    });
  }
);

router.post("/adminRecruteurs/descriptifRecr/:id/valider", (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  recruteurModel.validerRecruteur(id, err => {
    if (err) return next(err);
    res.redirect("/admin/adminRecruteurs");
  });
});

router.post("/adminRecruteurs/descriptifRecr/:id/refuser", (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  recruteurModel.refuserRecruteur(id, err => {
    if (err) return next(err);
    res.redirect("/admin/adminRecruteurs");
  });
});

// POST pour valider une organisation
router.post(
  "/adminOrga/descriptifOrga/:siren/validerOrga",
  function (req, res, next) {
    const siren = req.params.siren;
    organisationModel.acceptOrga(siren, function (result) {
      // Après validation, on revient à la liste
      res.redirect("/admin/adminOrga");
    });
  }
);

// POST pour refuser une organisation
router.post(
  "/adminOrga/descriptifOrga/:siren/refuserOrga",
  function (req, res, next) {
    const siren = req.params.siren;
    organisationModel.refusOrga(siren, function (result) {
      // Après refus, on revient à la liste
      res.redirect("/admin/adminOrga");
    });
  }
);

router.post("/adminRecruteurs/:id/validerRecruteur",
  function (req, res, next) {
    const id = req.params.id;
    recruteurModel.validerRecruteur(id, function (result) {
      res.redirect("/admin/adminRecruteurs");
    });
  }
);

router.post("/adminRecruteurs/:id/refuserRecruteur",
  function (req, res, next) {
    const id = req.params.id;
    recruteurModel.refuserRecruteur(id, function (result) {
      res.redirect("/admin/adminRecruteurs");
    });
  }
);


module.exports = router;
