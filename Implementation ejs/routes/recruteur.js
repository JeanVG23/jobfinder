var express = require('express');
var router = express.Router();
const fichePosteModel = require('../model/fichePoste.js');
const offreModel      = require('../model/offre.js');

/* GET users listing. */
router.get('/', function (req, res, next) {
  res.send('respond with a resource');
});

router.get('/ajoutFdP', function (req, res, next) {
  res.render('recruteur/ajoutFdP', { title: 'Ajouter une fiche de poste' });
});

router.get('/detailOffre/:numero', (req, res, next) => {
    const numero = req.params.numero;
  
    // 1) Lire l'offre (avec ses données de fiche)
    offreModel.readFromNumero_FdP(numero, (err, offre) => {
      if (err) return next(err);
      if (!offre) return res.status(404).send('Offre non trouvée');
  
      // 2) Charger toutes les fiches pour le <select>
      fichePosteModel.readAll((err, fiches) => {
        if (err) return next(err);
  
        // 3) Rendre la vue avec l'offre ET la liste des fiches
        res.render('recruteur/detailOffre', {
          title: 'Modifier une offre',
          offre,   // contient date_validite, nombre_pieces, et champs de la fiche
          fiches   // tableau de toutes les fiches (intitule + reste)
        });
      });
    });
  });


router.get('/detailFdP/:intitule', (req, res, next) => {
    const intitul = req.params.intitule;
    fichePosteModel.readByIntitule(intitul, (err, fiche) => {
      if (err) return next(err);
      if (!fiche) return res.status(404).send('Fiche non trouvée');
      res.render('recruteur/detailFdP', {
        title: 'Modifier une fiche de poste',
        fiche
      });
    });
  });

router.get('/recrAccueil', (req, res, next) => {
    offreModel.readAll((err, offres) => {
      if (err) return next(err);
      res.render('recruteur/recrAccueil', {
        title: 'Accueil Recruteur',
        offres
      });
    });
  });


/* Recherches */
router.get('/gestionFdP', (req, res, next) => {
    fichePosteModel.readAll((err, fiches) => {
      if (err) return next(err);
      res.render('recruteur/gestionFdP', {
        title: 'Gestion des fiches de postes',
        fiches
      });
    });
  });

router.get('/recrAccueil', function (req, res, next) {
    result = offre.readallFdP(function (result) {
        res.render('Recruteur/recrAccueil', { title: 'Liste des offres', fichesPoste: result });
    });
});


module.exports = router;