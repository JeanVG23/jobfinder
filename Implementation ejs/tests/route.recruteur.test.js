// tests/route.recruteur.test.js
const request = require('supertest');
const app = require('../app');

// On moque tous les modèles pour éviter les accès réels à la BDD
jest.mock('../model/fichePoste');
jest.mock('../model/offre');
jest.mock('../model/candidat');
jest.mock('../model/fichier');
jest.mock('../model/utilisateur');

const fichePosteModel  = require('../model/fichePoste');
const offreModel       = require('../model/offre');
const candidatModel    = require('../model/candidat');
const fichierModel     = require('../model/fichier');
const utilisateurModel = require('../model/utilisateur');

describe('Recruteur Routes', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  test('GET /recruteur/ should return default message', async () => {
    const res = await request(app).get('/recruteur/');
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/respond with a resource/);
  });

  describe('GET /recruteur/recrAccueil', () => {
    it('should render offres list', async () => {
      const fakeOffres = [
        { numero: 1, intitule: 'Offre 1', etat: 'publié',  date_validite: new Date() },
        { numero: 2, intitule: 'Offre 2', etat: 'publié',  date_validite: new Date() }
      ];
      offreModel.readItems.mockImplementation(cb => cb(null, fakeOffres));

      const res = await request(app).get('/recruteur/recrAccueil');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Accueil Recruteur');
      expect(res.text).toContain('1');
      expect(res.text).toContain('2');
    });

    it('should 500 on model error', async () => {
      offreModel.readItems.mockImplementation(cb => cb(new Error('fail')));
      const res = await request(app).get('/recruteur/recrAccueil');
      expect(res.status).toBe(500);
    });
  });

  test('GET /recruteur/ajoutFdP should render add fiche form', async () => {
    const res = await request(app).get('/recruteur/ajoutFdP');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Ajouter une fiche de poste');
  });

  describe('GET /recruteur/detailOffreExistant/:numero', () => {
    it('should render existing offer', async () => {
      const fakeOffre  = { numero: 3 };
      const fakeFiches = [{ id: 10, intitule: 'Fdp1' }];
      offreModel.readFromNumero_FdP.mockImplementation((n, cb) => cb(null, fakeOffre));
      fichePosteModel.readAll.mockImplementation(cb => cb(null, fakeFiches));

      const res = await request(app).get('/recruteur/detailOffreExistant/3');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Modifier une offre');
      expect(res.text).toContain('3');
      expect(res.text).toContain('Fdp1');
    });

    it('should 404 if no offer', async () => {
      offreModel.readFromNumero_FdP.mockImplementation((n, cb) => cb(null, null));
      const res = await request(app).get('/recruteur/detailOffreExistant/999');
      expect(res.status).toBe(404);
      expect(res.text).toBe('Offre non trouvée');
    });

    it('should 500 if readFromNumero_FdP errors', async () => {
      offreModel.readFromNumero_FdP.mockImplementation((n, cb) => cb(new Error('dberr')));
      const res = await request(app).get('/recruteur/detailOffreExistant/3');
      expect(res.status).toBe(500);
    });

    it('should 500 if fichePosteModel.readAll errors', async () => {
      const fakeOffre = { numero: 3 };
      offreModel.readFromNumero_FdP.mockImplementation((n, cb) => cb(null, fakeOffre));
      fichePosteModel.readAll.mockImplementation(cb => cb(new Error('fail')));
      const res = await request(app).get('/recruteur/detailOffreExistant/3');
      expect(res.status).toBe(500);
    });
  });

  describe('GET /recruteur/detailFdP/:intitule', () => {
    it('should render fiche details', async () => {
      const fakeFiche = { intitule: 'TestFdp' };
      fichePosteModel.readByIntitule.mockImplementation((i, cb) => cb(null, fakeFiche));

      const res = await request(app).get('/recruteur/detailFdP/TestFdp');
      expect(res.status).toBe(200);
      // selon votre template EJS 
      expect(res.text).toContain('Description d\'une fiche de poste');
      expect(res.text).toContain('TestFdp');
    });

    it('should 404 if no fiche', async () => {
      fichePosteModel.readByIntitule.mockImplementation((i, cb) => cb(null, null));
      const res = await request(app).get('/recruteur/detailFdP/Unknown');
      expect(res.status).toBe(404);
      expect(res.text).toBe('Fiche non trouvée');
    });

    it('should 500 on model error', async () => {
      fichePosteModel.readByIntitule.mockImplementation((i, cb) => cb(new Error('fail')));
      const res = await request(app).get('/recruteur/detailFdP/TestFdp');
      expect(res.status).toBe(500);
    });
  });

  describe('GET /recruteur/visuCandidats/:numero', () => {
    it('should render candidates list', async () => {
      /* --------- mocks complets --------- */
      const fakeFiche = {
        numero: 4,
        intitule: 'Développeur Back‑End',
        description: 'Node / Express',
        /* les autres champs éventuels ne gênent pas */
      };
      const fakeCandidats = [
        { id: 20, nom: 'Paul',  mail: 'paul@test.com' }
      ];
  
      offreModel.readFromNumero_FdP.mockImplementation((n, cb) =>
        cb(null, fakeFiche));
      candidatModel.readByOffre.mockImplementation((n, cb) =>
        cb(null, fakeCandidats));
  
      const res = await request(app).get('/recruteur/visuCandidats/4');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Visualisation des candidats');
      expect(res.text).toContain('Paul');
    });
  
    it('should 404 if offer not found', async () => {
      offreModel.readFromNumero_FdP.mockImplementation((n, cb) =>
        cb(null, null));
  
      const res = await request(app).get('/recruteur/visuCandidats/999');
      expect(res.status).toBe(404);
      expect(res.text).toBe('Offre non trouvée');
    });
  
    it('should 500 if readFromNumero_FdP errors', async () => {
      offreModel.readFromNumero_FdP.mockImplementation((n, cb) =>
        cb(new Error('fail')));
  
      const res = await request(app).get('/recruteur/visuCandidats/4');
      expect(res.status).toBe(500);
    });
  
    it('should 500 if candidatModel.readByOffre errors', async () => {
      const fakeFiche = {
        numero: 4,
        intitule: 'DevOps',
        description: 'CI/CD'
      };
      offreModel.readFromNumero_FdP.mockImplementation((n, cb) =>
        cb(null, fakeFiche));
      candidatModel.readByOffre.mockImplementation((n, cb) =>
        cb(new Error('fail')));
  
      const res = await request(app).get('/recruteur/visuCandidats/4');
      expect(res.status).toBe(500);
    });
  });
  

  describe('GET /recruteur/detailCandidat/:numero/:utilisateurId', () => {
    it('should render candidate detail', async () => {
      const fakeCandidat    = { id: 30, nom: 'Jean' };
      const fakeCandidature = { id: 40 };
      const fakeFichiers    = [{ id: 50, nom_fichier: 'cv.pdf' }];

      utilisateurModel.readfromid
        .mockImplementation((uid, cb) => cb(null, fakeCandidat));
      candidatModel.readByUserOffre
        .mockImplementation((uid, num, cb) => cb(null, fakeCandidature));
      fichierModel.readByCandidature
        .mockImplementation((cid, cb) => cb(null, fakeFichiers));

      const res = await request(app).get('/recruteur/detailCandidat/5/30');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Détail du candidat');
      expect(res.text).toContain('Jean');
      expect(res.text).toContain('cv.pdf');
    });

    it('should 500 on utilisateurModel.readfromid error', async () => {
      utilisateurModel.readfromid.mockImplementation((uid, cb) => cb(new Error('fail')));
      const res = await request(app).get('/recruteur/detailCandidat/5/30');
      expect(res.status).toBe(500);
    });

    it('should 404 if no candidat', async () => {
      utilisateurModel.readfromid.mockImplementation((uid, cb) => cb(null, null));
      const res = await request(app).get('/recruteur/detailCandidat/5/30');
      expect(res.status).toBe(404);
      expect(res.text).toBe('Candidat non trouvé');
    });

    it('should 500 on candidatModel.readByUserOffre error', async () => {
      const fakeCandidat = { id: 30 };
      utilisateurModel.readfromid.mockImplementation((uid, cb) => cb(null, fakeCandidat));
      candidatModel.readByUserOffre.mockImplementation((u, n, cb) => cb(new Error('fail')));
      const res = await request(app).get('/recruteur/detailCandidat/5/30');
      expect(res.status).toBe(500);
    });

    it('should 404 if no candidature', async () => {
      const fakeCandidat = { id: 30 };
      utilisateurModel.readfromid.mockImplementation((uid, cb) => cb(null, fakeCandidat));
      candidatModel.readByUserOffre.mockImplementation((u, n, cb) => cb(null, null));
      const res = await request(app).get('/recruteur/detailCandidat/5/30');
      expect(res.status).toBe(404);
      expect(res.text).toBe('Candidature non trouvée');
    });

    it('should 500 on fichierModel.readByCandidature error', async () => {
      const fakeCandidat    = { id: 30 };
      const fakeCandidature = { id: 40 };
      utilisateurModel.readfromid.mockImplementation((uid, cb) => cb(null, fakeCandidat));
      candidatModel.readByUserOffre.mockImplementation((u, n, cb) => cb(null, fakeCandidature));
      fichierModel.readByCandidature.mockImplementation((cid, cb) => cb(new Error('fail')));
      
      const res = await request(app).get('/recruteur/detailCandidat/5/30');
      expect(res.status).toBe(500);
    });
  });

  describe('GET /recruteur/gestionFdP', () => {
    it('should render gestion FdP list', async () => {
      const fakeFiches = [{ id: 60, intitule: 'Fdp2' }];
      fichePosteModel.readAll.mockImplementation(cb => cb(null, fakeFiches));
  
      const res = await request(app).get('/recruteur/gestionFdP');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Gestion des fiches de postes');
      expect(res.text).toContain('Fdp2');
    });
  
    it('should 500 on model error', async () => {
      fichePosteModel.readAll.mockImplementation(cb => cb(new Error('fail')));
      const res = await request(app).get('/recruteur/gestionFdP');
      expect(res.status).toBe(500);
    });
  });
});

// ------------------------------------------------------------------
// Route  GET /recruteur/ajoutOffre
// ------------------------------------------------------------------
describe('GET /recruteur/ajoutOffre', () => {
  it('rend le formulaire avec la liste des fiches', async () => {
    fichePosteModel.readAll.mockImplementation((cb) =>
      cb(null, [{ intitule: 'DevOps' }]),
    );

    const res = await request(app).get('/recruteur/ajoutOffre');

    expect(res.status).toBe(200);
    expect(res.text).toContain('Ajouter une offre'); // titre de la vue
    expect(fichePosteModel.readAll).toHaveBeenCalled();
  });

  it('retourne 500 si readAll renvoie une erreur', async () => {
    fichePosteModel.readAll.mockImplementation((cb) =>
      cb(new Error('fail')),
    );

    const res = await request(app).get('/recruteur/ajoutOffre');
    expect(res.status).toBe(500);                 
  });
});

