var express = require("express");
var router = express.Router();
const utilisateurModel = require("../model/utilisateur.js");
const candidatureModel = require("../model/candidat.js");
const organisationModel = require('../model/organisation.js');
const recruteurModel    = require('../model/recruteur.js');


router.get("/", function (req, res, next) {
  res.send("respond with a resource");
});

router.get("/userAccueil", function (req, res, next) {
  if (!req.session.user) {
    res.redirect("/connexion");
  }
  result = utilisateurModel.readoffer(function (result) {
    res.render("utilisateur/userAccueil", {
      title: "Liste des utilisateurs",
      offers: result,
    });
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
  const userId = req.session?.userId || 3;
  candidatureModel.readByUser(userId, (err, liste) => {
    if (err) return next(err);
    res.render("utilisateur/gestionCandidature", {
      title: "Gestion de mes candidatures",
      cands: liste,
    });
  });
});

/* GET /utilisateur/devenirRecr  → affiche la liste déroulante */
router.get('/devenirRecr', (req, res, next) => {
  organisationModel.readallSafe((err, orgs) => {
    if (err) return next(err);

    res.render('utilisateur/devenirRecr', {
      title: 'Devenir Recruteur',
      orgs,
      query: req.query
    });
  });
});


/* POST /utilisateur/rejoindreOrga */

/*
FONCTION AVEC SESSION 
router.post('/rejoindreOrga', (req, res, next) => {
  const siren  = req.body.organisation_siren;
  const userId = req.session.userId;          // supposé enregistré à la connexion

  if (!siren || !userId) {
    return res.status(400).send('Données manquantes.');
  }

  recruteurModel.rejoindre(userId, siren, (err) => {
    if (err) return next(err);

    req.session.role = 'recruteur';           // pour vos menus si besoin
    res.redirect('/recruteur/recrAccueil');   // page d’accueil recruteur
  });
});*/

// routes/utilisateur.js
router.post('/rejoindreOrga', (req, res, next) => {
  const userId = parseInt(req.body.user_id, 10);

  /* ──────────  récup SIREN organisation  ─────── */
  const siren  = req.body.organisation_siren;

  if (!userId || !siren) {
    return res.status(400).send('ID utilisateur et SIREN requis.');
  }

  recruteurModel.rejoindre(userId, siren, (err) => {
    if (err) return next(err);
    // on n’altère PAS le statut user maintenant
    res.redirect('/utilisateur/devenirRecr?join_ok=1');
  });
});


/* POST /utilisateur/creerOrga ------------------------------------- */
router.post('/creerOrga', (req, res, next) => {
  const { nom, siren, siege_social, type } = req.body;

  /* Vérification basique des champs */
  if (!nom || !siren || !siege_social || !type) {
    return res.status(400).render('utilisateur/devenirRecr', {
      title: 'Devenir Recruteur',
      error: 'Tous les champs sont obligatoires.',
      orgs: []            // si tu veux réafficher la liste, recharge-la avant
    });
  }

  organisationModel.insererOrga({ nom, siren, siege_social, type }, (err) => {
    if (err) {
      /* SIREN déjà présent → renvoyer le message */
      if (err.message.includes('déjà enregistré')) {
        return res.status(409).render('utilisateur/devenirRecr', {
          title: 'Devenir Recruteur',
          error: err.message,
          orgs: []          // recharge aussi la liste si besoin
        });
      }
      return next(err);    // autre erreur SQL
    }

    /* Succès : on revient sur la même page avec un flag “ok” */
    res.redirect('/utilisateur/devenirRecr?created=1');
  });
});


module.exports = router;
