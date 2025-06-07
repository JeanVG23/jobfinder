const request = require('supertest');
const express = require('express');
const bodyParser = require('body-parser');

// on monte le router recruteur
const router = require('../routes/recruteur'); // ajustez si nécessaire

// Mock des modèles
jest.mock('../model/offre');
jest.mock('../model/fichePoste');
jest.mock('../model/candidat');
jest.mock('../model/fichier');
jest.mock('../model/utilisateur');
jest.mock('../model/organisation');
jest.mock('../model/recruteur');

const offreModel     = require('../model/offre');
const fichePosteModel = require('../model/fichePoste');
const candidatModel  = require('../model/candidat');
const fichierModel   = require('../model/fichier');

const utilisateurModel  = require('../model/utilisateur');
const organisationModel = require('../model/organisation');
const recruteurModel    = require('../model/recruteur');

describe('Routes recruteur', () => {
  function buildApp(sessionData = {}) {
    const app = express();
    app.use(bodyParser.urlencoded({ extended: false }));
    // stub session
    app.use((req, res, next) => {
      req.session = { ...sessionData };
      next();
    });
    // stub render
    app.use((req, res, next) => {
      res.render = (view, locals) => {
        // si titre fourni, renvoyer titre, sinon renvoyer view
        res.send(locals && locals.title ? locals.title : view);
      };
      next();
    });
    app.use('/recruteur', router);
    // gestionnaire d'erreur
    app.use((err, req, res, next) => {
      res.status(500).send(err.message);
    });
    return app;
  }

  describe('GET /recruteur/', () => {
    it('répond avec "respond with a resource"', async () => {
      const app = buildApp();
      const res = await request(app).get('/recruteur/');
      expect(res.status).toBe(200);
      expect(res.text).toBe('respond with a resource');
    });
  });

  describe('GET /recruteur/recrAccueil', () => {
    it('redirige vers connexion si pas authentifié', async () => {
      const app = buildApp(); // session vide
      const res = await request(app).get('/recruteur/recrAccueil');
      expect(res.status).toBe(200);
      expect(res.text).toBe('connexion');
    });

    it('500 si readItems renvoie une erreur', async () => {
      offreModel.readItems.mockImplementation((id, cb) => cb(new Error('dbErr')));
      const app = buildApp({ userID: 42 });
      const res = await request(app).get('/recruteur/recrAccueil');
      expect(res.status).toBe(500);
      expect(res.text).toBe('dbErr');
    });

    it('rend la page avec les offres si tout va bien', async () => {
      const fakeOffres = [{ numero: 1 }, { numero: 2 }];
      offreModel.readItems.mockImplementation((id, cb) => {
        expect(id).toBe(99);
        cb(null, fakeOffres);
      });
      const app = buildApp({ userID: 99 });
      const res = await request(app).get('/recruteur/recrAccueil');
      expect(res.status).toBe(200);
      expect(res.text).toBe('Accueil Recruteur');
    });
  });

  describe('GET /recruteur/ajoutFdP', () => {
    it('redirige vers connexion si pas authentifié', async () => {
      const app = buildApp();
      const res = await request(app).get('/recruteur/ajoutFdP');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('rend le formulaire si authentifié', async () => {
      const app = buildApp({ userID: 5 });
      const res = await request(app).get('/recruteur/ajoutFdP');
      expect(res.status).toBe(200);
      expect(res.text).toBe('Ajouter une fiche de poste');
    });
  });

  describe('POST /recruteur/ajoutFdP', () => {
    beforeEach(() => jest.clearAllMocks());

    it('redirige vers gestionFdP si succès', async () => {
      fichePosteModel.insererFdP.mockImplementation((data, cb) => cb(null, {}));
      const app = buildApp({ userID: 5 });
      const res = await request(app)
        .post('/recruteur/ajoutFdP')
        .send('titre=Dev&description=Test');
      expect(fichePosteModel.insererFdP)
        .toHaveBeenCalledWith({ titre: 'Dev', description: 'Test' }, expect.any(Function));
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/recruteur/gestionFdP');
    });

    it('400 si DUP_ENTRY', async () => {
      const dupErr = new Error('dup');
      dupErr.code = 'ER_DUP_ENTRY';
      fichePosteModel.insererFdP.mockImplementation((data, cb) => cb(dupErr));
      const app = buildApp({ userID: 5 });
      const res = await request(app)
        .post('/recruteur/ajoutFdP')
        .send('titre=Dev&description=Test');
      expect(res.status).toBe(400);
      expect(res.text).toBe('Ajouter une fiche de poste');
    });

    it('500 si autre erreur', async () => {
      fichePosteModel.insererFdP.mockImplementation((data, cb) => cb(new Error('oops')));
      const app = buildApp({ userID: 5 });
      const res = await request(app)
        .post('/recruteur/ajoutFdP')
        .send('titre=Dev&description=Test');
      expect(res.status).toBe(500);
      expect(res.text).toBe('oops');
    });
  });
  describe('GET /recruteur/detailFdP/:intitule', () => {
  beforeAll(() => {
    jest.mock('../model/fichePoste');
  });
  const fichePosteModel = require('../model/fichePoste');

  it('redirige vers /connexion si non authentifié', async () => {
    const app = buildApp();
    const res = await request(app).get('/recruteur/detailFdP/Dev');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/connexion');
  });

  it('500 si readByIntitule KO', async () => {
    fichePosteModel.readByIntitule.mockImplementation((intitule, cb) => cb(new Error('e1')));
    const app = buildApp({ userID: 1 });
    const res = await request(app).get('/recruteur/detailFdP/Dev');
    expect(res.status).toBe(500);
    expect(res.text).toBe('e1');
  });

  it('404 si fiche introuvable', async () => {
    fichePosteModel.readByIntitule.mockImplementation((i, cb) => cb(null, null));
    const app = buildApp({ userID: 1 });
    const res = await request(app).get('/recruteur/detailFdP/Dev');
    expect(res.status).toBe(404);
    expect(res.text).toBe('Fiche non trouvée');
  });

  it('rend la page si tout va bien', async () => {
    const fakeFiche = { id: 7, intitule: 'Dev' };
    fichePosteModel.readByIntitule.mockImplementation((i, cb) => cb(null, fakeFiche));
    const app = buildApp({ userID: 1 });
    const res = await request(app).get('/recruteur/detailFdP/Dev');
    expect(res.status).toBe(200);
    expect(res.text).toBe('Modifier une fiche de poste');
  });
});

describe('POST /recruteur/supprimerFdP/:id', () => {
  beforeAll(() => {
    jest.mock('../model/offre');
    jest.mock('../model/candidat');
    jest.mock('../model/fichier');
  });
  const offreModel    = require('../model/offre');
  const candidatModel = require('../model/candidat');
  const fichierModel  = require('../model/fichier');
  const fichePosteModel = require('../model/fichePoste');

  it('400 si id invalide', async () => {
    const app = buildApp({ userID: 1 });
    const res = await request(app).post('/recruteur/supprimerFdP/NaN');
    expect(res.status).toBe(400);
    expect(res.text).toBe('ID de fiche invalide.');
  });

  it('500 si getOffresByFiche KO', async () => {
    offreModel.getOffresByFiche.mockImplementation((id, cb) => cb(new Error('e2')));
    const app = buildApp({ userID: 1 });
    const res = await request(app).post('/recruteur/supprimerFdP/5');
    expect(res.status).toBe(500);
    expect(res.text).toBe('e2');
  });

  it('redirige si pas d’offres liées', async () => {
    offreModel.getOffresByFiche.mockImplementation((id, cb) => cb(null, []));
    fichePosteModel.supprimerFiche.mockImplementation((id, cb) => cb(null));
    const app = buildApp({ userID: 1 });
    const res = await request(app).post('/recruteur/supprimerFdP/5');
    expect(fichePosteModel.supprimerFiche).toHaveBeenCalledWith(5, expect.any(Function));
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/recruteur/gestionFdP');
  });

  it('500 si supprimerFiche KO', async () => {
    offreModel.getOffresByFiche.mockImplementation((id, cb) => cb(null, []));
    fichePosteModel.supprimerFiche.mockImplementation((id, cb) => cb(new Error('e3')));
    const app = buildApp({ userID: 1 });
    const res = await request(app).post('/recruteur/supprimerFdP/5');
    expect(res.status).toBe(500);
    expect(res.text).toBe('e3');
  });

  it('traite plusieurs offres sans candidatures puis supprime fiche', async () => {
    const offs = [{ numero: 1 }, { numero: 2 }];
    offreModel.getOffresByFiche.mockImplementation((id, cb) => cb(null, offs));
    candidatModel.getCandidaturesByOffre.mockImplementation((num, cb) => cb(null, []));
    offreModel.supprimerOffre.mockImplementation((num, cb) => cb(null));
    fichePosteModel.supprimerFiche.mockImplementation((id, cb) => cb(null));

    const app = buildApp({ userID: 1 });
    const res = await request(app).post('/recruteur/supprimerFdP/5');
    expect(offreModel.supprimerOffre).toHaveBeenCalledTimes(2);
    expect(fichePosteModel.supprimerFiche).toHaveBeenCalledWith(5, expect.any(Function));
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/recruteur/gestionFdP');
  });

  it('500 si getCandidaturesByOffre KO dans boucle', async () => {
    offreModel.getOffresByFiche.mockImplementation((id, cb) => cb(null, [{ numero: 1 }]));
    candidatModel.getCandidaturesByOffre.mockImplementation((n, cb) => cb(new Error('e4')));
    const app = buildApp({ userID: 1 });
    const res = await request(app).post('/recruteur/supprimerFdP/5');
    expect(res.status).toBe(500);
    expect(res.text).toBe('e4');
  });

  it('500 si supprimerOffre KO dans boucle', async () => {
    offreModel.getOffresByFiche.mockImplementation((id, cb) => cb(null, [{ numero: 1 }]));
    candidatModel.getCandidaturesByOffre.mockImplementation((n, cb) => cb(null, []));
    offreModel.supprimerOffre.mockImplementation((n, cb) => cb(new Error('e5')));
    const app = buildApp({ userID: 1 });
    const res = await request(app).post('/recruteur/supprimerFdP/5');
    expect(res.status).toBe(500);
    expect(res.text).toBe('e5');
  });

  it('traite candidatures puis supprime offres et fiche', async () => {
    const offs = [{ numero: 1 }];
    const cands = [{ id: 10 }, { id: 11 }];
    offreModel.getOffresByFiche.mockImplementation((id, cb) => cb(null, offs));
    candidatModel.getCandidaturesByOffre.mockImplementation((n, cb) => cb(null, cands));
    fichierModel.supprimerByCandidature.mockImplementation((id, cb) => cb(null));
    candidatModel.supprimerCandidature.mockImplementation((id, cb) => cb(null));
    offreModel.supprimerOffre.mockImplementation((n, cb) => cb(null));
    fichePosteModel.supprimerFiche.mockImplementation((id, cb) => cb(null));

    const app = buildApp({ userID: 1 });
    const res = await request(app).post('/recruteur/supprimerFdP/5');
    expect(fichierModel.supprimerByCandidature).toHaveBeenCalledTimes(2);
    expect(candidatModel.supprimerCandidature).toHaveBeenCalledTimes(2);
    expect(offreModel.supprimerOffre).toHaveBeenCalledWith(1, expect.any(Function));
    expect(fichePosteModel.supprimerFiche).toHaveBeenCalledWith(5, expect.any(Function));
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/recruteur/gestionFdP');
  });

  it('500 si erreur suppression fichier', async () => {
    offreModel.getOffresByFiche.mockImplementation((id, cb) => cb(null, [{ numero: 1 }]));
    candidatModel.getCandidaturesByOffre.mockImplementation((n, cb) => cb(null, [{ id: 10 }]));
    fichierModel.supprimerByCandidature.mockImplementation((id, cb) => cb(new Error('e6')));
    const app = buildApp({ userID: 1 });
    const res = await request(app).post('/recruteur/supprimerFdP/5');
    expect(res.status).toBe(500);
    expect(res.text).toBe('e6');
  });

  it('500 si erreur suppression candidature', async () => {
    offreModel.getOffresByFiche.mockImplementation((id, cb) => cb(null, [{ numero: 1 }]));
    candidatModel.getCandidaturesByOffre.mockImplementation((n, cb) => cb(null, [{ id: 10 }]));
    fichierModel.supprimerByCandidature.mockImplementation((id, cb) => cb(null));
    candidatModel.supprimerCandidature.mockImplementation((id, cb) => cb(new Error('e7')));
    const app = buildApp({ userID: 1 });
    const res = await request(app).post('/recruteur/supprimerFdP/5');
    expect(res.status).toBe(500);
    expect(res.text).toBe('e7');
  });
});

describe('GET /recruteur/visuCandidats/:numero', () => {
  beforeAll(() => {
    jest.mock('../model/candidat');
    jest.mock('../model/offre');
  });
  const candidatModel = require('../model/candidat');
  const offreModel    = require('../model/offre');

  it('redirige si non authentifié', async () => {
    const app = buildApp();
    const res = await request(app).get('/recruteur/visuCandidats/2');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/connexion');
  });

  it('500 si readFromNumero_FdP KO', async () => {
    offreModel.readFromNumero_FdP.mockImplementation((n, cb) => cb(new Error('e8')));
    const app = buildApp({ userID: 1 });
    const res = await request(app).get('/recruteur/visuCandidats/2');
    expect(res.status).toBe(500);
    expect(res.text).toBe('e8');
  });

  it('404 si offre introuvable', async () => {
    offreModel.readFromNumero_FdP.mockImplementation((n, cb) => cb(null, null));
    const app = buildApp({ userID: 1 });
    const res = await request(app).get('/recruteur/visuCandidats/2');
    expect(res.status).toBe(404);
    expect(res.text).toBe('Offre non trouvée');
  });

  it('500 si readByOffre KO', async () => {
    const fakeOffre = { numero: 2 };
    offreModel.readFromNumero_FdP.mockImplementation((n, cb) => cb(null, fakeOffre));
    candidatModel.readByOffre.mockImplementation((n, cb) => cb(new Error('e9')));
    const app = buildApp({ userID: 1 });
    const res = await request(app).get('/recruteur/visuCandidats/2');
    expect(res.status).toBe(500);
    expect(res.text).toBe('e9');
  });

  it('rend la page si tout va bien', async () => {
    const fakeOffre = { numero: 2 };
    const fakeCands = [{ id: 11 }];
    offreModel.readFromNumero_FdP.mockImplementation((n, cb) => cb(null, fakeOffre));
    candidatModel.readByOffre.mockImplementation((n, cb) => cb(null, fakeCands));
    const app = buildApp({ userID: 1 });
    const res = await request(app).get('/recruteur/visuCandidats/2');
    expect(res.status).toBe(200);
    expect(res.text).toBe('Visualisation des candidats');
  });
});

describe('GET /recruteur/detailOffreExistant/:numero', () => {
  const offreModel = require('../model/offre');
  const fichePosteModel = require('../model/fichePoste');

  it('redirige vers /connexion si non authentifié', async () => {
    const app = buildApp();
    const res = await request(app).get('/recruteur/detailOffreExistant/5');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/connexion');
  });

  it('500 si readFromNumero_FdP KO', async () => {
    offreModel.readFromNumero_FdP.mockImplementation((n, cb) => cb(new Error('e1')));
    const app = buildApp({ userID: 1 });
    const res = await request(app).get('/recruteur/detailOffreExistant/5');
    expect(res.status).toBe(500);
    expect(res.text).toBe('e1');
  });

  it('404 si offre introuvable', async () => {
    offreModel.readFromNumero_FdP.mockImplementation((n, cb) => cb(null, null));
    const app = buildApp({ userID: 1 });
    const res = await request(app).get('/recruteur/detailOffreExistant/5');
    expect(res.status).toBe(404);
    expect(res.text).toBe('Offre non trouvée');
  });

  it('500 si readAll KO', async () => {
    const fakeOffre = { numero: 5 };
    offreModel.readFromNumero_FdP.mockImplementation((n, cb) => cb(null, fakeOffre));
    fichePosteModel.readAll.mockImplementation(cb => cb(new Error('e2')));
    const app = buildApp({ userID: 1 });
    const res = await request(app).get('/recruteur/detailOffreExistant/5');
    expect(res.status).toBe(500);
    expect(res.text).toBe('e2');
  });

  it('rend la page si tout va bien', async () => {
    const fakeOffre = { numero: 5 };
    const fakeFiches = [{ id:1 },{ id:2 }];
    offreModel.readFromNumero_FdP.mockImplementation((n, cb) => cb(null, fakeOffre));
    fichePosteModel.readAll.mockImplementation(cb => cb(null, fakeFiches));
    const app = buildApp({ userID: 1 });
    const res = await request(app).get('/recruteur/detailOffreExistant/5');
    expect(res.status).toBe(200);
    expect(res.text).toBe('Modifier une offre');
  });
});

describe('POST /recruteur/modifierOffre/:numero', () => {
  const offreModel = require('../model/offre');

  it('400 si numero invalide', async () => {
    const app = buildApp({ userID:1 });
    const res = await request(app).post('/recruteur/modifierOffre/NaN');
    expect(res.status).toBe(400);
    expect(res.text).toBe('Numéro d’offre invalide.');
  });

  it('500 si readFromNumero_FdP KO', async () => {
    offreModel.readFromNumero_FdP.mockImplementation((n, cb) => cb(new Error('e3')));
    const app = buildApp({ userID:1 });
    const res = await request(app).post('/recruteur/modifierOffre/7').send('');
    expect(res.status).toBe(500);
    expect(res.text).toBe('e3');
  });

  it('404 si offre introuvable', async () => {
    offreModel.readFromNumero_FdP.mockImplementation((n, cb) => cb(null, null));
    const app = buildApp({ userID:1 });
    const res = await request(app)
      .post('/recruteur/modifierOffre/7')
      .send('date_validite=2025-01-01');
    expect(res.status).toBe(404);
    expect(res.text).toBe('Offre non trouvée');
  });

  it('500 si modifierOffre KO', async () => {
    const fakeOffre = { id_fiche_poste: 10 };
    offreModel.readFromNumero_FdP.mockImplementation((n, cb) => cb(null, fakeOffre));
    offreModel.modifierOffre.mockImplementation((data, cb) => cb(new Error('e4')));
    const app = buildApp({ userID:1 });
    const res = await request(app)
      .post('/recruteur/modifierOffre/7')
      .send('date_validite=2025-01-01&etat=ok');
    expect(res.status).toBe(500);
    expect(res.text).toBe('e4');
  });

  it('redirige si succès sans nouvelle fiche', async () => {
    const fakeOffre = { id_fiche_poste: 10 };
    offreModel.readFromNumero_FdP.mockImplementation((n, cb) => cb(null, fakeOffre));
    offreModel.modifierOffre.mockImplementation((data, cb) => cb(null));
    const app = buildApp({ userID:1 });
    const res = await request(app)
      .post('/recruteur/modifierOffre/7')
      .send('date_validite=2025-01-01&etat=ok');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/recruteur/recrAccueil');
  });

  it('redirige si succès avec nouvelle fiche', async () => {
    const fakeOffre = { id_fiche_poste: 10 };
    offreModel.readFromNumero_FdP.mockImplementation((n, cb) => cb(null, fakeOffre));
    offreModel.modifierOffre.mockImplementation((data, cb) => cb(null));
    const app = buildApp({ userID:1 });
    const res = await request(app)
      .post('/recruteur/modifierOffre/7')
      .send('nouvelle_fiche_poste=20&date_validite=2025-01-01&etat=ok');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/recruteur/recrAccueil');
  });
});

describe('POST /recruteur/supprimerOffre/:numero', () => {
  const candidatModel = require('../model/candidat');
  const fichierModel = require('../model/fichier');
  const offreModel = require('../model/offre');

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('400 si numero invalide', async () => {
    const app = buildApp({ userID:1 });
    const res = await request(app).post('/recruteur/supprimerOffre/NaN');
    expect(res.status).toBe(400);
    expect(res.text).toBe('Numéro d’offre invalide.');
  });

  it('500 si getCandidaturesByOffre KO', async () => {
    candidatModel.getCandidaturesByOffre.mockImplementation((n, cb) => cb(new Error('e5')));
    const app = buildApp({ userID:1 });
    const res = await request(app).post('/recruteur/supprimerOffre/8');
    expect(res.status).toBe(500);
    expect(res.text).toBe('e5');
  });

  it('redirige si pas de candidatures', async () => {
    candidatModel.getCandidaturesByOffre.mockImplementation((n, cb) => cb(null, []));
    offreModel.supprimerOffre.mockImplementation((n, cb) => cb(null));
    const app = buildApp({ userID:1 });
    const res = await request(app).post('/recruteur/supprimerOffre/8');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/recruteur/recrAccueil');
  });

  it('traite plusieurs candidatures puis supprime offre', async () => {
    const cands = [{ id: 1 }, { id: 2 }];
    candidatModel.getCandidaturesByOffre.mockImplementation((n, cb) => cb(null, cands));
    fichierModel.supprimerByCandidature.mockImplementation((i, cb) => cb(null));
    candidatModel.supprimerCandidature.mockImplementation((i, cb) => cb(null));
    offreModel.supprimerOffre.mockImplementation((n, cb) => cb(null));

    const app = buildApp({ userID:1 });
    const res = await request(app).post('/recruteur/supprimerOffre/8');
    expect(fichierModel.supprimerByCandidature).toHaveBeenCalledTimes(2);
    expect(candidatModel.supprimerCandidature).toHaveBeenCalledTimes(2);
    expect(offreModel.supprimerOffre).toHaveBeenCalledWith(8, expect.any(Function));
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/recruteur/recrAccueil');
  });

  it('500 si erreur suppression fichier', async () => {
    candidatModel.getCandidaturesByOffre.mockImplementation((n, cb) => cb(null, [{ id: 3 }]));
    fichierModel.supprimerByCandidature.mockImplementation((i, cb) => cb(new Error('e6')));
    const app = buildApp({ userID:1 });
    const res = await request(app).post('/recruteur/supprimerOffre/8');
    expect(res.status).toBe(500);
    expect(res.text).toBe('e6');
  });

  it('500 si erreur suppression candidature', async () => {
    candidatModel.getCandidaturesByOffre.mockImplementation((n, cb) => cb(null, [{ id: 3 }]));
    fichierModel.supprimerByCandidature.mockImplementation((i, cb) => cb(null));
    candidatModel.supprimerCandidature.mockImplementation((i, cb) => cb(new Error('e7')));
    const app = buildApp({ userID:1 });
    const res = await request(app).post('/recruteur/supprimerOffre/8');
    expect(res.status).toBe(500);
    expect(res.text).toBe('e7');
  });
});

describe('Routes complémentaires recruteur', () => {
  const utilisateurModel  = require('../model/utilisateur');
  const candidatModel     = require('../model/candidat');
  const fichierModel      = require('../model/fichier');
  const fichePosteModel   = require('../model/fichePoste');
  const offreModel        = require('../model/offre');
  const organisationModel = require('../model/organisation');
  const recruteurModel    = require('../model/recruteur');

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /recruteur/detailCandidat/:numero/:utilisateurId', () => {
    it('redirige si non authentifié', async () => {
      const app = buildApp();
      const res = await request(app).get('/recruteur/detailCandidat/1/2');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('500 si readFromId KO', async () => {
      utilisateurModel.readFromId.mockImplementation((id, cb) => cb(new Error('e1')));
      const app = buildApp({ userID: 1 });
      const res = await request(app).get('/recruteur/detailCandidat/1/2');
      expect(res.status).toBe(500);
      expect(res.text).toBe('e1');
    });

    it('404 si candidat introuvable', async () => {
      utilisateurModel.readFromId.mockImplementation((id, cb) => cb(null, null));
      const app = buildApp({ userID: 1 });
      const res = await request(app).get('/recruteur/detailCandidat/1/2');
      expect(res.status).toBe(404);
      expect(res.text).toBe('Candidat non trouvé');
    });

    it('500 si readByUserOffre KO', async () => {
      utilisateurModel.readFromId.mockImplementation((id, cb) => cb(null, { id, nom:'X' }));
      candidatModel.readByUserOffre.mockImplementation((u, n, cb) => cb(new Error('e2')));
      const app = buildApp({ userID: 1 });
      const res = await request(app).get('/recruteur/detailCandidat/1/2');
      expect(res.status).toBe(500);
      expect(res.text).toBe('e2');
    });

    it('404 si candidature introuvable', async () => {
      utilisateurModel.readFromId.mockImplementation((id, cb) => cb(null, { id, nom:'X' }));
      candidatModel.readByUserOffre.mockImplementation((u,n,cb) => cb(null, null));
      const app = buildApp({ userID: 1 });
      const res = await request(app).get('/recruteur/detailCandidat/1/2');
      expect(res.status).toBe(404);
      expect(res.text).toBe('Candidature non trouvée');
    });

    it('500 si readByCandidature KO', async () => {
      utilisateurModel.readFromId.mockImplementation((id, cb) => cb(null, { id, nom:'X' }));
      candidatModel.readByUserOffre.mockImplementation((u,n,cb) => cb(null, { id:5 }));
      fichierModel.readByCandidature.mockImplementation((cid, cb) => cb(new Error('e3')));
      const app = buildApp({ userID: 1 });
      const res = await request(app).get('/recruteur/detailCandidat/1/2');
      expect(res.status).toBe(500);
      expect(res.text).toBe('e3');
    });

    it('rend la page si tout va bien', async () => {
      const fakeCandidat   = { id:2, nom:'Y' };
      const fakeCand       = { id:5, date_candidature:'2025-01-01' };
      const fakeFichiers   = [{ id:11, nom_fichier:'f1.pdf' }];
      utilisateurModel.readFromId.mockImplementation((i, cb) => cb(null, fakeCandidat));
      candidatModel.readByUserOffre.mockImplementation((u,n,cb) => cb(null, fakeCand));
      fichierModel.readByCandidature.mockImplementation((cid, cb) => cb(null, fakeFichiers));
      const app = buildApp({ userID: 1 });
      const res = await request(app).get('/recruteur/detailCandidat/1/2');
      expect(res.status).toBe(200);
      expect(res.text).toBe('Détail du candidat');
    });
  });

  describe('GET /recruteur/gestionFdP', () => {
    it('redirige si non authentifié', async () => {
      const app = buildApp({}); 
      const res = await request(app).get('/recruteur/gestionFdP');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('500 si readAll KO', async () => {
      fichePosteModel.readAll.mockImplementation(cb => cb(new Error('e4')));
      const app = buildApp({ userID:1 });
      const res = await request(app).get('/recruteur/gestionFdP');
      expect(res.status).toBe(500);
      expect(res.text).toBe('e4');
    });

    it('rend la page si succès', async () => {
      fichePosteModel.readAll.mockImplementation(cb => cb(null, [{ id:1 }]));
      const app = buildApp({ userID:1 });
      const res = await request(app).get('/recruteur/gestionFdP');
      expect(res.status).toBe(200);
      expect(res.text).toBe('Gestion des fiches de postes');
    });
  });

  describe('GET /recruteur/ajoutOffre', () => {
    it('redirige si non authentifié', async () => {
      const app = buildApp({});
      const res = await request(app).get('/recruteur/ajoutOffre');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('500 si readAll KO', async () => {
      fichePosteModel.readAll.mockImplementation(cb => cb(new Error('e5')));
      const app = buildApp({ userID:1 });
      const res = await request(app).get('/recruteur/ajoutOffre');
      expect(res.status).toBe(500);
      expect(res.text).toBe('e5');
    });

    it('rend la page si succès', async () => {
      fichePosteModel.readAll.mockImplementation(cb => cb(null, [{ id:2 }]));
      const app = buildApp({ userID:1 });
      const res = await request(app).get('/recruteur/ajoutOffre');
      expect(res.status).toBe(200);
      expect(res.text).toBe('Ajouter une offre');
    });
  });

  describe('POST /recruteur/ajoutOffre', () => {
    beforeEach(() => jest.clearAllMocks());

    it('400 si champs manquants', async () => {
      const app = buildApp({ userID:1 });
      const res = await request(app).post('/recruteur/ajoutOffre').send('date_validite=&pieces_demandees=2');
      expect(res.status).toBe(400);
      expect(res.text).toBe('Champs manquants.');
    });

    it('redirige si succès', async () => {
      offreModel.insererOffre.mockImplementation((data, cb) => cb(null));
      const app = buildApp({ userID:5 });
      const res = await request(app)
        .post('/recruteur/ajoutOffre')
        .send('date_validite=2025-01-01&pieces_demandees=3&nombre_pieces_demandees=3&fiche_poste=7');
      expect(offreModel.insererOffre).toHaveBeenCalledWith({
        etat: 'publié',
        date_validite: '2025-01-01',
        pieces_demandees: '3',
        nombre_pieces_demandees: '3',
        fiche_poste: '7',
        recruteur: 5
      }, expect.any(Function));
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/recruteur/recrAccueil');
    });

    it('500 si erreur interne', async () => {
      offreModel.insererOffre.mockImplementation((d,cb) => cb(new Error('e6')));
      const app = buildApp({ userID:5 });
      const res = await request(app)
        .post('/recruteur/ajoutOffre')
        .send('date_validite=2025-01-01&pieces_demandees=3&nombre_pieces_demandees=3&fiche_poste=7');
      expect(res.status).toBe(500);
      expect(res.text).toBe('e6');
    });
  });

  describe('POST /recruteur/deciderCandidature', () => {
    it('400 si décision invalide', async () => {
      const app = buildApp({ userID:1 });
      const res = await request(app).post('/recruteur/deciderCandidature').send('candidatureId=4&decision=maybe');
      expect(res.status).toBe(400);
      expect(res.text).toBe('Décision invalide');
    });

    it('redirige back si succès', async () => {
      candidatModel.updateStatut.mockImplementation((id,dec,cb) => cb(null));
      const app = buildApp({ userID:1 });
      const res = await request(app)
        .post('/recruteur/deciderCandidature')
        .send('candidatureId=4&decision=accepte');
      expect(candidatModel.updateStatut).toHaveBeenCalledWith('4','accepte', expect.any(Function));
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/');
    });

    it('500 si erreur interne', async () => {
      candidatModel.updateStatut.mockImplementation((i,d,cb) => cb(new Error('e7')));
      const app = buildApp({ userID:1 });
      const res = await request(app)
        .post('/recruteur/deciderCandidature')
        .send('candidatureId=4&decision=refuse');
      expect(res.status).toBe(500);
      expect(res.text).toBe('e7');
    });
  });

  describe('GET /recruteur/monOrganisation', () => {
    it('redirige si non authentifié', async () => {
      const app = buildApp({});
      const res = await request(app).get('/recruteur/monOrganisation');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('500 si readFromId KO', async () => {
      recruteurModel.readFromId.mockImplementation((id,cb) => cb(new Error('e8')));
      const app = buildApp({ userID:2 });
      const res = await request(app).get('/recruteur/monOrganisation');
      expect(res.status).toBe(500);
      expect(res.text).toBe('e8');
    });

    it('404 si recruteur introuvable', async () => {
      recruteurModel.readFromId.mockImplementation((id,cb) => cb(null, null));
      const app = buildApp({ userID:2 });
      const res = await request(app).get('/recruteur/monOrganisation');
      expect(res.status).toBe(404);
      expect(res.text).toBe('Recruteur introuvable.');
    });

    it('500 si readAllTypes KO', async () => {
      recruteurModel.readFromId.mockImplementation((id,cb) => cb(null, { id, organisation:'X' }));
      organisationModel.readAllTypes.mockImplementation(cb => cb(new Error('e9')));
      const app = buildApp({ userID:2 });
      const res = await request(app).get('/recruteur/monOrganisation');
      expect(res.status).toBe(500);
      expect(res.text).toBe('e9');
    });

    it('rend la page si succès', async () => {
      const fakeRec = { id:2, organisation:'X' };
      const fakeTypes = [{ code:'A' }];
      recruteurModel.readFromId.mockImplementation((id,cb) => cb(null, fakeRec));
      organisationModel.readAllTypes.mockImplementation(cb => cb(null, fakeTypes));
      const app = buildApp({ userID:2 });
      const res = await request(app).get('/recruteur/monOrganisation');
      expect(res.status).toBe(200);
      expect(res.text).toBe('Gérer mon organisation');
    });
  });

  describe('POST /recruteur/monOrganisation', () => {
    it('redirige si succès', async () => {
      organisationModel.updateOrganisationDetails.mockImplementation((data,cb) => cb(null));
      const app = buildApp({ userID:2 });
      const res = await request(app)
        .post('/recruteur/monOrganisation')
        .send('siren=123&nom=Org&siege_social=HQ&type=T1');
      expect(organisationModel.updateOrganisationDetails)
        .toHaveBeenCalledWith({ siren:'123', nom:'Org', siege_social:'HQ', type:'T1' }, expect.any(Function));
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/recruteur/recrAccueil');
    });

    it('500 si erreur interne', async () => {
      organisationModel.updateOrganisationDetails.mockImplementation((d,cb) => cb(new Error('e10')));
      const app = buildApp({ userID:2 });
      const res = await request(app)
        .post('/recruteur/monOrganisation')
        .send('siren=123&nom=Org&siege_social=HQ&type=T1');
      expect(res.status).toBe(500);
      expect(res.text).toBe('e10');
    });
  });
});
});


