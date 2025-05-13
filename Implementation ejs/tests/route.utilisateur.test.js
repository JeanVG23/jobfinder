const request = require('supertest');
const app = require('../app');

jest.mock('../model/utilisateur');
jest.mock('../model/candidat');
const utilisateurModel = require('../model/utilisateur');
const candidatureModel = require('../model/candidat');

describe('User Routes', () => {
  beforeEach(() => jest.resetAllMocks());

  test('GET /utilisateur/ should return default message', async () => {
    const res = await request(app).get('/utilisateur/');
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/respond with a resource/);
  });

  test('GET /utilisateur/userAccueil should render offers list', async () => {
     /* Mock complet : toutes les clés référencées dans la vue */
      const fakeOffers = [{
        numero_offre      : 1,
        intitule_poste    : 'Job1',
        nom_organisation  : 'ACME Corp',
        salaire           : 3000,
        rythme            : 35,
        type_metier       : 'cdi'
      }];
    
      utilisateurModel.readoffer.mockImplementation(cb => cb(fakeOffers));

      const res = await request(app).get('/utilisateur/userAccueil');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Accueil Utilisateur');
      /* Le numéro et l’intitulé apparaissent bien dans le HTML rendu */
      expect(res.text).toContain('1');
      expect(res.text).toContain('Job1');
    });

  test('GET /utilisateur/userAccueil/descriptifOffre/:numero should render offer details', async () => {
    // On simule un retour d'une offre unique
    utilisateurModel.readofferfromnumero.mockImplementation((numero, cb) =>
      cb({ numero_offre: 2, intitulé: 'Job2' })
    );

    const res = await request(app).get('/utilisateur/userAccueil/descriptifOffre/2');
    expect(res.status).toBe(200);
    expect(res.text).toContain("Descriptif de l'offre");
    expect(res.text).toContain('2');
  });

  test('rend la vue avec la liste des candidatures', async () => {
    // -- Arrange ---------------------------------------
    candidatureModel.readByUser.mockImplementation((userId, cb) => {
      expect(userId).toBe(3);                // 3 = valeur par défaut dans la route
      cb(null, [
        {
          id: 5,
          intitule: 'Développeur Front‑end',
          responsable: 'Alice',
          date_candidature: '2025-05-01',
        },
      ]);
    });

    // -- Act -------------------------------------------
    const res = await request(app).get('/utilisateur/gestionCandidature');

    // -- Assert ----------------------------------------
    expect(res.status).toBe(200);
    expect(res.text).toContain('Gestion de mes candidatures');
    expect(res.text).toContain('Développeur Front‑end');
  });

  test('renvoie une erreur serveur quand readByUser échoue', async () => {
    candidatureModel.readByUser.mockImplementation((id, cb) =>
      cb(new Error('DB fail')),
    );

    const res = await request(app).get('/utilisateur/gestionCandidature');

    // Selon ton middleware d’erreurs, le code peut être 500 (par défaut) ou autre.
    expect(res.status).toBe(500);
  });

  test('GET /utilisateur/devenirRecr should render devenirRecr', async () => {
    const res = await request(app).get('/utilisateur/devenirRecr');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Devenir Recruteur');
  });
});
