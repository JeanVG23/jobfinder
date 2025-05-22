var express = require('express');
var router = express.Router();
const fichePosteModel = require('../model/fichePoste.js');
const offreModel      = require('../model/offre.js');
const candidatModel   = require('../model/candidat.js');
const fichierModel    = require('../model/fichier.js');
const utilisateurModel = require('../model/utilisateur.js');

/* GET users listing. */
router.get('/', function (req, res, next) {
  res.send('respond with a resource');
});

router.get('/recrAccueil', (req, res, next) => {
  offreModel.readItems((err, offres) => {
    if (err) return next(err);
    res.render('recruteur/recrAccueil', {
      title: 'Accueil Recruteur',
      offres
    });
  });
});

router.get('/ajoutFdP', function (req, res, next) {
  res.render('recruteur/ajoutFdP', { title: 'Ajouter une fiche de poste' });
});

router.post('/ajoutFdP', (req, res, next) => {
  fichePosteModel.insererFdP(req.body, (err, result) => {
    if (err){
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).render("recruteur/ajoutFdP", {
          title: "Ajouter une fiche de poste",
          error: "Cette fiche de poste existe déjà."
        });
      }
    return next(err);
  }
  res.redirect('/recruteur/gestionFdP');
  });
});

router.get('/detailOffreExistant/:numero', (req, res, next) => {
    const numero = req.params.numero;
  
    // 1) Lire l'offre (avec ses données de fiche)
    offreModel.readFromNumero_FdP(numero, (err, offre) => {
      if (err) return next(err);
      if (!offre) return res.status(404).send('Offre non trouvée');
  
      // 2) Charger toutes les fiches pour le <select>
      fichePosteModel.readAll((err, fiches) => {
        if (err) return next(err);
  
        // 3) Rendre la vue avec l'offre ET la liste des fiches
        res.render('recruteur/detailOffreExistant', {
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

// GET liste des candidats pour une offre
router.get('/visuCandidats/:numero', (req, res, next) => {
  const numero = req.params.numero;

  // 1) Charger les détails de l'offre (avec fiche de poste jointe)
  offreModel.readFromNumero_FdP(numero, (err, fiche) => {
    if (err) return next(err);
    if (!fiche) return res.status(404).send('Offre non trouvée');

    // 2) Charger les candidats liés
    candidatModel.readByOffre(numero, (err, candidats) => {
      if (err) return next(err);

      // 3) Rendre la vue
      res.render('recruteur/visuCandidats', {
        title:   'Visualisation des candidats',
        fiche,   // contient intitule, description, etc.
        candidats
      });
    });
  });
});

// GET /recruteur/detailCandidat/:numero/:utilisateurId
router.get('/detailCandidat/:numero/:utilisateurId', (req, res, next) => {
  const numero = req.params.numero;
  const utilisateurId = req.params.utilisateurId;

  // 1) Charger les infos du candidat
  utilisateurModel.readfromid(utilisateurId, (err, candidat) => {
    if (err) return next(err);
    if (!candidat) return res.status(404).send('Candidat non trouvé');

    // 2) Trouver la candidature correspondante
    candidatModel.readByUserOffre(utilisateurId, numero, (err, candidature) => {
      if (err) return next(err);
      if (!candidature) return res.status(404).send('Candidature non trouvée');

      // 3) Charger les fichiers liés
      fichierModel.readByCandidature(candidature.id, (err, fichiers) => {
        if (err) return next(err);

        // 4) Rendre la vue
        res.render('recruteur/detailCandidat', {
          title:     'Détail du candidat',
          candidat,                // nom, mail, telephone, ...
          candidature,             // id, date_candidature
          fichiers                 // liste de { id, nom_fichier }
        });
      });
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


router.get('/ajoutOffre', (req, res, next) => {
  fichePosteModel.readAll((err, fiches) => {
    if (err) return next(err);
    res.render('recruteur/ajoutOffre', {
      title : 'Ajouter une offre',
      fiches
    });
  });
});

router.post('/ajoutOffre', (req, res, next) => {
  const {
    id_recruteur,
    date_validite,
    pieces_demandees,
    nombre_pieces_demandees,
    fiche_poste
  } = req.body;

  if (!id_recruteur || !date_validite || !pieces_demandees ||
      !nombre_pieces_demandees || !fiche_poste) {
    return res.status(400).send('Champs manquants.');
  }

  offreModel.insererOffre({
    etat: 'publié',
    date_validite,
    pieces_demandees,
    nombre_pieces_demandees,
    fiche_poste,
    recruteur: id_recruteur
  }, (err) => {
    if (err) return next(err);
    res.redirect('/recruteur/recrAccueil');
  });
});

// routes/recruteur.js
router.post('/deciderCandidature', (req, res, next) => {
  const { candidatureId, decision } = req.body;
  // decision doit valoir 'accepte' ou 'refuse'
  if (!['accepte','refuse'].includes(decision)) {
    return res.status(400).send('Décision invalide');
  }
  candidatModel.updateStatut(candidatureId, decision, err => {
    if (err) return next(err);
    // redirige vers la même page de visualisation
    res.redirect('back');
  });
});






module.exports = router;