// routes/homepage.js
const express   = require('express');
const router    = express.Router();
const userModel = require('../model/utilisateur');
const authModel = require('../model/authentification.js');

router.get('/', (req, res) => {
  res.render('HomePage', { title: 'Accueil' });
});

router.get('/inscription', (req, res) => {
  res.render('inscription', { title: 'Inscription' });
});

router.post('/inscription', (req, res, next) => {
  const {nom, mail, password, telephone} = req.body;

  if (!nom || !mail || !password) {
    return res.status(400).send('Champs manquants.');
  }

  userModel.insererUtilisateur(nom, mail, password, telephone, (err) => {
    if (err) {
      console.error('Erreur lors de l\'inscription :', err);
      return next(err); // Passer l'erreur au middleware d'erreur
    }
    // Rediriger vers la page de connexion après une inscription réussie
    return res.redirect('/connexion');
  });
}),

router.get('/connexion', (req, res) => {
  res.render('connexion', { title: 'Connexion' });
});

router.post('/connexion', (req, res, next) => {
  const { mail, password } = req.body;

  // 1) Vérifier que mail+password existent et renvoyer l’ID si ok
  userModel.areValid(mail, password, (isValid, userID) => {
    if (!isValid) {
      // Pas de "return" nécessaire ici car on ne fait qu'un seul redirect
      return res.redirect('/connexion');
    }

    // On crée la session de base
    req.session.user     = mail;
    req.session.userID   = userID;

    // 2) D'abord : est-ce un admin ?
    authModel.isAdmin(userID, (err, isAdmin) => {
      if (err) return next(err);

      if (isAdmin) {
        req.session.isAdmin = true;
        return res.redirect('/admin/adminAccueil');
      }

      // 3) Sinon : est-ce un recruteur ?
      authModel.isRecruteur(userID, (err2, isRec) => {
        if (err2) return next(err2);

        if (isRec) {
          req.session.isRecruteur = true;
          return res.redirect('/recruteur/recrAccueil');
        }

        // 4) Sinon : simple utilisateur
        return res.redirect('/utilisateur/userAccueil');
      });
    });
  });
});

router.get('/deconnexion', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.log(err);
      return res.redirect('/'); // on redirige même en cas d’erreur
    }
    res.redirect('/');
  });
});

router.get('/profil', (req, res) => {
  if (req.session.user) {
    res.send(`Bienvenue sur votre profil, ${req.session.user} !`);
  } else {
    res.redirect('/connexion');
  }
});

module.exports = router;
