var express = require("express");
var router = express.Router();
const db = require("../model/connexion.js");
const utilisateurModel = require("../model/utilisateur.js");
const candidatureModel = require("../model/candidat.js");
const organisationModel = require("../model/organisation.js");
const recruteurModel = require("../model/recruteur.js");
const fichierModel = require("../model/fichier.js");

const path = require("path");
const fs = require("fs");

const { upload, supprimerDossierCandidature } = require("../upload");

router.use((req, res, next) => {
  if (!req.session) {
    return res.redirect("/connexion");
  }
  next();
});

router.get("/", function (req, res, next) {
  res.send("respond with a resource");
});

router.get("/userAccueil", function (req, res, next) {
  if (!req.session.userID) {
    return res.redirect("/connexion");
  }
  result = utilisateurModel.readoffer(function (result) {
    offres = utilisateurModel.verificationCandidature(
      req.session.userID,
      function (err, offres) {
        if (err) return next(err);
        return res.render("utilisateur/userAccueil", {
          title: "Liste des offres",
          offers: result,
          offres_avec_candidature: offres,
          isRecruteur: req.session.isRecruteur,
          isAdmin: req.session.isAdmin,
        });
      }
    );
  });
});

router.post("/userAccueil", function (req, res, next) {
  if (!req.session.userID) {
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
  if (!req.session.userID) {
    return res.redirect("/connexion");
  }

  const numero = Number(req.params.numero);
  const userId = req.session.userID;

  // 1) Récupérer la liste des candidatures de cet utilisateur
  utilisateurModel.verificationCandidature(userId, (err, candidatures) => {
    if (err) return next(err);

    const offresDejaPostulees = new Set(
      candidatures.map((c) => Number(c.offre))
    );

    // 2) Charger les détails de l’offre demandée
    utilisateurModel.readofferfromnumero(numero, (offer) => {
      if (!offer) {
        return res.status(404).render("error", {
          message: "Offre introuvable",
          error: {},
        });
      }

      // 3) Vérifier si l’utilisateur a déjà candidaté à cette offre
      const alreadyCandidate = offresDejaPostulees.has(offer.numero_offre);

      res.render("utilisateur/descriptifOffre", {
        title: "Descriptif de l'offre",
        offer,
        isRecruteur: req.session.isRecruteur,
        alreadyCandidate,
        isAdmin: req.session.isAdmin,
      });
    });
  });
});

router.get("/gestionCandidature", (req, res, next) => {
  const userId = req.session.userID;
  if (!userId) {
    return res.redirect("/connexion");
  }
  candidatureModel.readByUser(userId, (err, liste) => {
    if (err) return next(err);
    res.render("utilisateur/gestionCandidature", {
      title: "Gestion de mes candidatures",
      cands: liste,
      isRecruteur: req.session.isRecruteur,
      isAdmin: req.session.isAdmin,
    });
  });
});

router.post("/gestionCandidature/:id/delete", (req, res, next) => {
  const candId = Number(req.params.id);
  const userId = req.session?.userID;
  if (!userId) {
    return res.redirect("/connexion");
  }

  // 1) Supprimer les lignes Fichier en BDD
  fichierModel.supprimerByCandidature(candId, (err) => {
    if (err) return next(err);

    // 2) Supprimer la ligne Candidature en BDD
    candidatureModel.supprimerCandidature(candId, (err2) => {
      if (err2) return next(err2);
      supprimerDossierCandidature(candId);
      return res.redirect("/utilisateur/gestionCandidature");
    });
  });
});

router.get("/devenirRecr", (req, res, next) => {
  if (!req.session.userID) {
    return res.redirect("/connexion");
  }
  organisationModel.readall((err, orgs) => {
    if (err) return next(err);
    const validOrgs = orgs.filter((o) => o.verification === "validé");
    res.render("utilisateur/devenirRecr", {
      title: "Devenir Recruteur",
      orgs: validOrgs,
      query: req.query,
      isRecruteur: req.session.isRecruteur,
      isAdmin: req.session.isAdmin,
    });
  });
});

router.post("/rejoindreOrga", (req, res, next) => {
  const siren = req.body.organisation_siren;
  const userId = req.session.userID;

  if (!userId) {
    return res.redirect("/connexion");
  }
  if (!siren) {
    return res.status(400).send("Données manquantes.");
  }

  recruteurModel.readFromId(userId, (errRead, existingRecr) => {
    if (errRead) return next(errRead);

    if (existingRecr) {
      recruteurModel.updateOrganisation(userId, siren, (errUpd) => {
        if (errUpd) return next(errUpd);

        const sql = `
          UPDATE Recruteur
             SET organisation = ?, status = 'en_attente'
           WHERE id = ?
        `;
        db.query(sql, [siren, userId], (errStat) => {
          if (errStat) return next(errStat);

          req.session.isRecruteur = false;
          res.redirect("/utilisateur/userAccueil");
        });
      });
    } else {
      recruteurModel.rejoindre(userId, siren, (errJoin) => {
        if (errJoin) return next(errJoin);

        req.session.isRecruteur = false;
        res.redirect("/utilisateur/userAccueil");
      });
    }
  });
});

router.post("/creerOrga", (req, res, next) => {
  const { nom, siren, siege_social, type } = req.body;

  if (!nom || !siren || !siege_social || !type) {
    return res.status(400).render("utilisateur/devenirRecr", {
      title: "Devenir Recruteur",
      error: "Tous les champs sont obligatoires.",
      orgs: [],
      isRecruteur: req.session.isRecruteur,
    });
  }

  organisationModel.insererOrga({ nom, siren, siege_social, type }, (err) => {
    if (err) {
      if (err.message.includes("déjà enregistré")) {
        return res.status(409).render("utilisateur/devenirRecr", {
          title: "Devenir Recruteur",
          error: err.message,
          orgs: [],
          isRecruteur: req.session.isRecruteur,
        });
      }
      return next(err);
    }
    res.redirect("/utilisateur/devenirRecr?created=1");
  });
});

router.get("/userAccueil/formCandidature/:numero", (req, res, next) => {
  const num = req.params.numero;
  if (!req.session.userID) {
    return res.redirect("/connexion");
  }

  utilisateurModel.readofferfromnumero(num, (offre) => {
    if (!offre) return next();
    res.render("utilisateur/formCandidature", {
      title: "Candidater",
      mode: "create",
      offre,
      cand: null,
      files: [],
      isRecruteur: req.session.isRecruteur,
      isAdmin: req.session.isAdmin,
    });
  });
});

router.get("/modifCandidature/:id", (req, res, next) => {
  const candId = req.params.id;

  if (!req.session.userID) {
    return res.redirect("/connexion");
  }

  // 1) on récupère d’abord la candidature
  candidatureModel.readById(candId, (err, cand) => {
    if (err) return next(err);
    if (!cand)
      return res.status(404).render("error", {
        message: "Candidature introuvable",
        error: {},
      });

    // 2) on recharge ensuite l’offre complète via son numéro
    utilisateurModel.readofferfromnumero(cand.numero_offre, (offre) => {
      if (!offre) {
        return res.status(404).render("error", {
          message: "Offre associée introuvable",
          error: {},
        });
      }

      // 3) on récupère la liste des fichiers déjà uploadés
      candidatureModel.readFiles(candId, (err2, files) => {
        if (err2) return next(err2);

        // 4) enfin, on rend la vue avec toutes les données nécessaires
        res.render("utilisateur/formCandidature", {
          title: "Compléter candidature",
          mode: "update",
          offre, // objet complet={numero_offre, intitule_poste, nombre_pieces_demandees,…}
          cand, // candidature={id, date,…, numero_offre}
          files, // [{ id, nom_fichier }, …]
          isRecruteur: req.session.isRecruteur,
          isAdmin: req.session.isAdmin,
        });
      });
    });
  });
});

router.post(
  "/candidater",
  // Appel "manuel" de Multer pour capter l’erreur
  (req, res, next) => {
    upload.array("pieces", 10)(req, res, (err) => {
      if (err) {
        const { mode, offre: offreId, candId } = req.body;

        // 1.a) on recharge l’objet "offre" depuis la BDD
        utilisateurModel.readofferfromnumero(offreId, (offre) => {
          // 1.b) si on est en update, on récupère les fichiers existants
          const fetchFiles =
            mode === "update"
              ? (cb) =>
                  candidatureModel.readFiles(candId, (e, files) => cb(files))
              : (cb) => cb([]);

          fetchFiles((files) => {
            return res.status(400).render("utilisateur/formCandidature", {
              title:
                mode === "create" ? "Candidater" : "Compléter ma candidature",
              mode,
              offre,
              cand: candId ? { id: candId } : null,
              files,
              error: err.message, // le message d’erreur Multer
              isRecruteur: req.session.isRecruteur,
              isAdmin: req.session.isAdmin,
            });
          });
        });

        return;
      }
      // Pas d’erreur Multer => on continue vers le handler principal
      next();
    });
  },

  (req, res, next) => {
    const { mode, offre, candId } = req.body;
    const files = req.files || [];
    const userid = req.session.userID;
    if (!userid) return res.status(401).send("Utilisateur non connecté.");

    if (mode === "create" && (!offre || files.length === 0)) {
      return res.status(400).send("Champs manquants (offre ou fichiers).");
    }
    if (mode === "update" && !candId && files.length === 0) {
      return res.status(400).send("Rien à mettre à jour.");
    }

    function ensureCandidature(cb) {
      if (mode === "update") return cb(null, Number(candId));
      candidatureModel.insererCandidature(
        { utilisateur: userid, offre: Number(offre), date: new Date() },
        (err, insertId) => {
          if (err) return cb(err);
          cb(null, insertId);
        }
      );
    }

    ensureCandidature((err, idCand) => {
      if (err) return next(err);

      const destDir = path.join(
        __dirname,
        "..",
        "uploads",
        "candidatures",
        String(idCand)
      );
      fs.mkdirSync(destDir, { recursive: true });

      const ops = files.map((f) => {
        const newPath = path.join(destDir, f.filename);
        return fs.promises.rename(f.path, newPath).then(() =>
          fichierModel.insererFichier({
            candidature: idCand,
            nom_fichier: f.filename,
          })
        );
      });

      Promise.all(ops)
        .then(() => res.redirect("/utilisateur/gestionCandidature"))
        .catch(next);
    });
  }
);

router.get("/monProfil", (req, res, next) => {
  const userId = req.session.userID;
  if (!userId) return res.redirect("/connexion");

  // 1) infos de base
  utilisateurModel.readFromId(userId, (err, user) => {
    if (err) return next(err);
    if (!user) return res.status(404).send("Utilisateur introuvable.");

    // 2) voir si c’est un recruteur (pour récupérer l’orga)
    recruteurModel.readFromId(userId, (err2, recr) => {
      if (err2) return next(err2);

      const isRecruteur = !!recr;
      const organisation_siren = recr ? recr.organisation_siren : null;
      const organisation_nom = recr ? recr.organisation_nom : null;

      res.render("utilisateur/monProfil", {
        title: "Mon profil",
        user,
        isRecruteur,
        organisation_siren,
        organisation_nom,
        recr,
        isAdmin: req.session.isAdmin,
      });
    });
  });
});

router.post("/monProfil", (req, res, next) => {
  const userId = req.session.userID;
  if (!userId) return res.redirect("/connexion");

  const { nom, mail, telephone, action } = req.body;

  // 1) mise à jour des infos de base
  utilisateurModel.update(userId, nom, mail, telephone, (errU) => {
    if (errU) return next(errU);

    // 2) si on a cliqué sur "Quitter organisation", on supprime le recruteur
    if (action === "quit") {
      return recruteurModel.refuserRecruteur(userId, (errR) => {
        if (errR) return next(errR);
        req.session.isRecruteur = false;
        res.redirect("/utilisateur/monProfil");
      });
    }
    res.redirect("/utilisateur/monProfil");
  });
});

router.post("/file/:fileId/delete", (req, res, next) => {
  console.log("blabla");
  const fileId = Number(req.params.fileId);
  if (isNaN(fileId)) {
    return res.status(400).send("ID de fichier invalide.");
  }
  fichierModel.readOne(fileId, (err, file) => {
    if (err) return next(err);
    if (!file) return res.status(404).send("Fichier introuvable.");

    const dir = path.join(
      __dirname,
      "..",
      "uploads",
      "candidatures",
      String(file.candidature)
    );
    const filePath = path.join(dir, file.nom_fichier);
    fs.unlink(filePath, (unlinkErr) => {
      fichierModel.supprimerById(fileId, (dbErr) => {
        if (dbErr) return next(dbErr);
        res.redirect("back");
      });
    });
  });
});

module.exports = router;
