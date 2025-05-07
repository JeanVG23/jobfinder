const request = require('supertest');
const app = require('../app');

jest.mock('../model/utilisateur');
const utilisateurModel = require('../model/utilisateur');

describe('User Routes', () => {
  beforeEach(() => {
    utilisateurModel.readoffer.mockReset();
    utilisateurModel.readofferfromnumero.mockReset();
  });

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

  test('GET /utilisateur/gestionCandidature should render gestionCandidature', async () => {
    const res = await request(app).get('/utilisateur/gestionCandidature');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Gestion de mes candidatures');
  });

  test('GET /utilisateur/devenirRecr should render devenirRecr', async () => {
    const res = await request(app).get('/utilisateur/devenirRecr');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Devenir Recruteur');
  });
});
