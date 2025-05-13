const request = require('supertest');
const app = require('../app');

// Mock the models to avoid real DB calls
jest.mock('../model/utilisateur');
jest.mock('../model/organisation');
jest.mock('../model/recruteur');

const utilisateurModel = require('../model/utilisateur');
const organisationModel = require('../model/organisation');
const recruteurModel = require('../model/recruteur');

describe('Admin Routes', () => {
  beforeEach(() => {
    // Reset mocks before each test
    utilisateurModel.readall.mockReset();
    utilisateurModel.readfromid.mockReset();
    organisationModel.readall.mockReset();
    organisationModel.readFromSiren.mockReset();
    recruteurModel.readall.mockReset();
    recruteurModel.readFromId.mockReset();
  });

  test('GET /admin/ should return default message', async () => {
    const res = await request(app).get('/admin/');
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/respond with a resource/);
  });

    // ----- Route /admin/adminAccueil -----
  test('GET /admin/adminAccueil should render users list', async () => {
    utilisateurModel.readall.mockImplementation((cb) =>
      cb([
        { id: 2, nom: 'Bob', mail: 'bob@test.com', statut: 'actif' },
      ]),
    );

    const res = await request(app).get('/admin/adminAccueil');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Accueil Administrateur');
    expect(res.text).toContain('Bob');
  });

  // ----- Route /admin/adminRecruteurs -----
test('GET /admin/adminRecruteurs should render recruiters list', async () => {
  recruteurModel.readall.mockImplementation((cb) =>
    cb([
      { id: 7, nom: 'Charlie', organisation: 'ACME Corp', mail: 'charlie@acme.com' },
    ]),
  );

  const res = await request(app).get('/admin/adminRecruteurs');

  expect(res.status).toBe(200);
  expect(res.text).toContain('Liste des recruteurs');  // titre de la vue
  expect(res.text).toContain('Charlie');               // contenu simulé
});


  test('GET /admin/adminAccueil/modifUtilisateur/:id should render modification form', async () => {
    utilisateurModel.readfromid.mockImplementation((id, cb) => cb({ id: 2, nom: 'Bob' }));

    const res = await request(app).get('/admin/adminAccueil/modifUtilisateur/2');
    expect(res.status).toBe(200);
    expect(res.text).toContain("Modification d'un utilisateur");
    expect(res.text).toContain('Bob');
  });

  test('GET /admin/adminOrga should render organisations list', async () => {
    organisationModel.readall.mockImplementation(cb => cb([{ siren: '123', nom: 'OrgX' }]));

    const res = await request(app).get('/admin/adminOrga');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Gestion des Organisations');
    expect(res.text).toContain('OrgX');
  });

  test('GET /admin/adminOrga/descriptifOrga/:siren should render organisation details', async () => {
    organisationModel.readFromSiren.mockImplementation((siren, cb) => cb({ siren: '123', nom: 'OrgY' }));

    const res = await request(app).get('/admin/adminOrga/descriptifOrga/123');
    expect(res.status).toBe(200);
    expect(res.text).toContain("Descriptif de l'organisation");
    expect(res.text).toContain('OrgY');
  });

  test('GET /admin/adminRecruteurs/descriptifRecr/:id should render recruteur details', async () => {
    recruteurModel.readFromId.mockImplementation((id, cb) => cb({ id: 8, nom: 'Diane' }));

    const res = await request(app).get('/admin/adminRecruteurs/descriptifRecr/8');
    expect(res.status).toBe(200);
    expect(res.text).toContain("Descriptif du recruteur");
    expect(res.text).toContain('Diane');
  });
});
