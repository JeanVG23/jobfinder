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
    // On simule un retour d'offres
    utilisateurModel.readoffer.mockImplementation(cb =>
      cb([{ numero_offre: 1, intitulé: 'Job1' }])
    );

    const res = await request(app).get('/utilisateur/userAccueil');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Accueil Utilisateur');
    // On retrouve bien notre numéro simulé
    expect(res.text).toContain('1');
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
    expect(res.text).toContain('Gestion des candidatures');
  });

  test('GET /utilisateur/devenirRecr should render devenirRecr', async () => {
    const res = await request(app).get('/utilisateur/devenirRecr');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Devenir Recruteur');
  });
});
