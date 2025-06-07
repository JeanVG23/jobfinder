var express = require('express');
var router = express.Router();
const fichePosteModel = require('../model/fichePoste.js');
const offreModel      = require('../model/offre.js');
const candidatModel   = require('../model/candidat.js');
const fichierModel    = require('../model/fichier.js');
const utilisateurModel = require('../model/utilisateur.js');
const organisationModel = require('../model/organisation.js');
const recruteurModel = require('../model/recruteur.js');


router.get('/', function (req, res, next) {
  res.send('respond with a resource');
});

router.get('/recrAccueil', (req, res, next) => {
  const recruteurId = req.session.userID;
  if (!recruteurId) {
    return res.render("connexion");
  }
  offreModel.readItems(recruteurId, (err, offres) => {
    if (err) return next(err);
    res.render('recruteur/recrAccueil', {
      title: 'Accueil Recruteur',
      offres
    });
  });
});

router.get('/ajoutFdP', function (req, res, next) {
  if (!req.session.userID) {
    return res.redirect("/connexion");
  }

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
    if (!req.session.userID) {
      return res.redirect("/connexion");
    }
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

router.post('/modifierOffre/:numero', (req, res, next) => {
  const numeroOffre = parseInt(req.params.numero, 10);
  if (isNaN(numeroOffre)) {
    return res.status(400).send('Numéro d’offre invalide.');
  }

  // Récupérer d’abord l’offre actuelle pour connaître l’ancienne fiche_poste
  offreModel.readFromNumero_FdP(numeroOffre, (err, offreExistant) => {
    if (err) return next(err);
    if (!offreExistant) return res.status(404).send('Offre non trouvée');

    // Si le formulaire ne contient pas de nouvelle fiche, on garde l’ancienne
    const ficheChoisie = req.body.nouvelle_fiche_poste;
    // soit un ID valide, soit undefined / "" si l’utilisateur n’a rien changé
    const fiche_poste_final = ficheChoisie
      ? Number(ficheChoisie)
      : offreExistant.id_fiche_poste;  // on récupère id_fiche_poste depuis le SELECT

    // Extraire les autres champs du formulaire
    const { date_validite, nombre_pieces_demandees, etat } = req.body;

    // Lance la mise à jour
    offreModel.modifierOffre(
      {
        numero: numeroOffre,
        date_validite,
        nombre_pieces_demandees,
        etat,
        fiche_poste: fiche_poste_final
      },
      (err2) => {
        if (err2) return next(err2);
        return res.redirect('/recruteur/recrAccueil');
      }
    );
  });
});

router.post('/supprimerOffre/:numero', (req, res, next) => {
  const numeroOffre = parseInt(req.params.numero, 10);
  if (isNaN(numeroOffre)) {
    return res.status(400).send('Numéro d’offre invalide.');
  }

  // 1) Récupérer d’abord tous les IDs de candidature liés à cette offre
  offreModel.getOffresByFiche /*(non utilisé ici)*/; // (juste pour qu’on se souvienne qu’il existe ce genre d’appel)
  candidatModel.getCandidaturesByOffre(numeroOffre, (errC1, candRows) => {
    if (errC1) return next(errC1);

    // candRows est un tableau d’objets { id: … } ou vide si aucune candidature
    const candIds = candRows.map(r => r.id);

    // On va supprimer chacune des candidatures et leurs fichiers en cascade,
    // puis, une fois que toutes sont traitées, supprimer l’offre.
    let indexC = 0;

    function traiterProchaineCandidature() {
      if (indexC >= candIds.length) {
        // a) Plus de candidatures à traiter → supprimer l’offre
        return offreModel.supprimerOffre(numeroOffre, (errOff) => {
          if (errOff) return next(errOff);
          // Redirection vers l’accueil recruteur
          return res.redirect('/recruteur/recrAccueil');
        });
      }

      const candId = candIds[indexC++];
      // b) Supprimer les fichiers liés à cette candidature
      fichierModel.supprimerByCandidature(candId, (errFich) => {
        if (errFich) return next(errFich);
        // c) Puis supprimer la candidature elle-même
        candidatModel.supprimerCandidature(candId, (errCandDel) => {
          if (errCandDel) return next(errCandDel);
          // Passer à la candidature suivante
          traiterProchaineCandidature();
        });
      });
    }

    // Si aucune candidature, on entre directement dans l’étape de suppression d’offre
    traiterProchaineCandidature();
  });
});


router.get('/detailFdP/:intitule', (req, res, next) => {
    if (!req.session.userID) {
      return res.redirect("/connexion");
    }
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

router.post('/supprimerFdP/:id', (req, res, next) => {
  const idFdp = parseInt(req.params.id, 10);
  if (isNaN(idFdp)) {
    return res.status(400).send('ID de fiche invalide.');
  }

  // 1) Récupérer tous les numéros d’offres de cette fiche
  offreModel.getOffresByFiche(idFdp, (err, offreRows) => {
    if (err) return next(err);

    // Si aucune offre, on saute directement à la suppression de la fiche
    if (offreRows.length === 0) {
      return fichePosteModel.supprimerFiche(idFdp, (errFdp) => {
        if (errFdp) return next(errFdp);
        return res.redirect('/recruteur/gestionFdP');
      });
    }

    // 2) Pour chaque offre, on va supprimer d'abord tous les fichiers et candidatures,
    //    puis supprimer l’offre elle-même.
    const numerosOffres = offreRows.map(r => r.numero);

    // Fonction récursive pour traiter l’offre index i
    function traiterOffre(i) {
      if (i >= numerosOffres.length) {
        // Toutes les offres ont été traitées → supprimer la fiche
        return fichePosteModel.supprimerFiche(idFdp, (errFdp) => {
          if (errFdp) return next(errFdp);
          return res.redirect('/recruteur/gestionFdP');
        });
      }

      const numeroCourant = numerosOffres[i];

      // 2.1) Récupérer toutes les candidatures pour cette offre
      candidatModel.getCandidaturesByOffre(numeroCourant, (errCands, candRows) => {
        if (errCands) return next(errCands);

        // Si pas de candidatures, on passe directement à la suppression de l’offre
        if (candRows.length === 0) {
          return offreModel.supprimerOffre(numeroCourant, (errOff) => {
            if (errOff) return next(errOff);
            return traiterOffre(i + 1);
          });
        }

        // Sinon, pour chaque candidature, on supprime d’abord ses fichiers, puis la candidature
        const candIds = candRows.map(r => r.id);
        let j = 0;

        function traiterCandidature() {
          if (j >= candIds.length) {
            // Toutes les candidatures de cette offre traitées → supprimer l’offre
            return offreModel.supprimerOffre(numeroCourant, (errOff2) => {
              if (errOff2) return next(errOff2);
              return traiterOffre(i + 1); 
            });
          }

          const candIdCourante = candIds[j++];
          // a) Supprimer les fichiers de cette candidature
          fichierModel.supprimerByCandidature(candIdCourante, (errF) => {
            if (errF) return next(errF);

            // b) Supprimer la candidature elle-même
            candidatModel.supprimerCandidature(candIdCourante, (errC) => {
              if (errC) return next(errC);
              // Passer à la candidature suivante
              traiterCandidature();
            });
          });
        }
        traiterCandidature();
      });
    }

    // Lancer la boucle sur la première offre
    traiterOffre(0);
  });
});

router.get('/visuCandidats/:numero', (req, res, next) => {
  if (!req.session.userID) {
    return res.redirect("/connexion");
  }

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

router.get('/detailCandidat/:numero/:utilisateurId', (req, res, next) => {
  if (!req.session.userID) {
    return res.redirect("/connexion");
  }
  const numero = req.params.numero;
  const utilisateurId = req.params.utilisateurId;

  // 1) Charger les infos du candidat
  utilisateurModel.readFromId(utilisateurId, (err, candidat) => {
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
    if (!req.session.userID) {
      return res.redirect("/connexion");
    }
    fichePosteModel.readAll((err, fiches) => {
      if (err) return next(err);
      res.render('recruteur/gestionFdP', {
        title: 'Gestion des fiches de postes',
        fiches
      });
    });
  });


router.get('/ajoutOffre', (req, res, next) => {
  if (!req.session.userID) {
    return res.redirect("/connexion");
  }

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
    date_validite,
    pieces_demandees,
    nombre_pieces_demandees,
    fiche_poste
  } = req.body;

  user_id = req.session.userID;

  if (!user_id || !date_validite || !pieces_demandees ||
      !nombre_pieces_demandees || !fiche_poste) {
    return res.status(400).send('Champs manquants.');
  }

  offreModel.insererOffre({
    etat: 'publié',
    date_validite,
    pieces_demandees,
    nombre_pieces_demandees,
    fiche_poste,
    recruteur: user_id
  }, (err) => {
    if (err) return next(err);
    res.redirect('/recruteur/recrAccueil');
  });
});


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

router.get('/monOrganisation', (req, res, next) => {
  const id = req.session.userID;
  if (!id) return res.redirect('/connexion');

  recruteurModel.readFromId(id, (err, rec) => {
    if (err) return next(err);
    if (!rec) return res.status(404).send("Recruteur introuvable.");

    organisationModel.readAllTypes((errT, types) => {
      if (errT) return next(errT);

      res.render('recruteur/monOrganisation', {
        title:     'Gérer mon organisation',
        recruteur: rec,
        types
      });
    });
  });
});

router.post('/monOrganisation', (req, res, next) => {
  const { siren, nom, siege_social, type } = req.body;
  organisationModel.updateOrganisationDetails(
    { siren, nom, siege_social, type },
    err => {
      if (err) return next(err);
      res.redirect('/recruteur/recrAccueil');
    }
  );
});


module.exports = router;