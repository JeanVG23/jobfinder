var express = require("express");
var router = express.Router();
const utilisateurModel = require("../model/utilisateur.js");
const candidatureModel = require("../model/candidat.js");
const organisationModel = require("../model/organisation.js");
const recruteurModel = require("../model/recruteur.js");
const fichierModel = require("../model/fichier.js");

const path = require("path");
const fs = require("fs");

const {
  upload,
  supprimerDossierCandidature
} = require("../upload");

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
  const userId = req.session.userID;
  candidatureModel.readByUser(userId, (err, liste) => {
    if (err) return next(err);
    res.render("utilisateur/gestionCandidature", {
      title: "Gestion de mes candidatures",
      cands: liste,
    });
  });
});

router.post('/gestionCandidature/:id/delete', (req, res, next) => {
  const candId = Number(req.params.id);
  const userId = req.session?.userID;
  if (!userId) {
    return res.redirect('/connexion');
  }

  // 1) Supprimer les lignes Fichier en BDD
  fichierModel.supprimerByCandidature(candId, (err) => {
    if (err) return next(err);

    // 2) Supprimer la ligne Candidature en BDD
    candidatureModel.supprimerCandidature(candId, (err2) => {
      if (err2) return next(err2);
      supprimerDossierCandidature(candId);
      return res.redirect('/utilisateur/gestionCandidature');
    });
  });
});

/* GET /utilisateur/devenirRecr  → affiche la liste déroulante */
router.get("/devenirRecr", (req, res, next) => {
  organisationModel.readallSafe((err, orgs) => {
    if (err) return next(err);

    res.render("utilisateur/devenirRecr", {
      title: "Devenir Recruteur",
      orgs,
      query: req.query,
    });
  });
});

router.post('/rejoindreOrga', (req, res, next) => {
  const siren  = req.body.organisation_siren;
  const userId = req.session.userID;          // supposé enregistré à la connexion

  if (!siren || !userId) {
    return res.status(400).send('Données manquantes.');
  }

  recruteurModel.rejoindre(userId, siren, (err) => {
    if (err) return next(err);

    req.session.role = 'recruteur';           
    res.redirect('/recruteur/recrAccueil');  
  });
});

/* POST /utilisateur/creerOrga ------------------------------------- */
router.post("/creerOrga", (req, res, next) => {
  const { nom, siren, siege_social, type } = req.body;

  /* Vérification basique des champs */
  if (!nom || !siren || !siege_social || !type) {
    return res.status(400).render("utilisateur/devenirRecr", {
      title: "Devenir Recruteur",
      error: "Tous les champs sont obligatoires.",
      orgs: [], // si tu veux réafficher la liste, recharge-la avant
    });
  }

  organisationModel.insererOrga({ nom, siren, siege_social, type }, (err) => {
    if (err) {
      /* SIREN déjà présent → renvoyer le message */
      if (err.message.includes("déjà enregistré")) {
        return res.status(409).render("utilisateur/devenirRecr", {
          title: "Devenir Recruteur",
          error: err.message,
          orgs: [], // recharge aussi la liste si besoin
        });
      }
      return next(err); // autre erreur SQL
    }

    /* Succès : on revient sur la même page avec un flag “ok” */
    res.redirect("/utilisateur/devenirRecr?created=1");
  });
});

/* === 1) nouvelle candidature ===================================== */
router.get("/userAccueil/formCandidature/:numero", (req, res, next) => {
  const num = req.params.numero;
  utilisateurModel.readofferfromnumero(num, (offre) => {
    if (!offre) return next(); // 404
    res.render("utilisateur/formCandidature", {
      title: "Candidater",
      mode: "create", // clé importante
      offre,
      cand: null,
      files: [], // pas encore de pièces
    });
  });
});

router.get("/modifCandidature/:id", (req, res, next) => {
  const candId = req.params.id;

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
        });
      });
    });
  });
});

router.post("/candidater", upload.array("pieces", 10), (req, res, next) => {
  const { mode, user_id, offre, candId } = req.body; // mode = create | update
  const files = req.files || [];

  const userid = req.session.userID;
  if (!userid) {
    return res.status(401).send("Utilisateur non connecté.");
  }

  /* ---------- vérifications communes ---------------------------- */
  if (mode === "create" && (!offre || files.length === 0))
    return res.status(400).send("Champs manquants (offre ou fichiers).");
  if (mode === "update" && !candId && files.length === 0)
    return res.status(400).send("Rien à mettre à jour.");

  /* ---------- 1) CREATE : on insère la candidature -------------- */
  function ensureCandidature(cb) {
    if (mode === "update") return cb(null, Number(candId)); // déjà créée
    candidatureModel.insererCandidature(
      { utilisateur: user_id, offre, date: new Date() },
      (err, id) => cb(err, id)
    );
  }

  ensureCandidature((err, idCand) => {
    if (err) return next(err);

    /* ---------- 2) dossier sur le disque ------------------------ */
    const destDir = path.join(
      __dirname,
      "..",
      "uploads",
      "candidatures",
      String(idCand)
    );
    fs.mkdirSync(destDir, { recursive: true });

    /* ---------- 3) déplacer + insérer chaque nouveau fichier ---- */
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
});

module.exports = router;
