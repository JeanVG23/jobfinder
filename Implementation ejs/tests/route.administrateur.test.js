const request = require('supertest');
const express = require('express');
const router = require('../routes/admin');
const bodyParser = require('body-parser');

jest.mock('../model/administrateur');
jest.mock('../model/utilisateur');
jest.mock('../model/recruteur');
jest.mock('../model/authentification');
jest.mock('../model/organisation');
jest.mock('../model/offre')

const administrateurModel    = require('../model/administrateur');
const utilisateurModel       = require('../model/utilisateur');
const recruteurModel         = require('../model/recruteur');
const authentificationModel  = require('../model/authentification');
const organisationModel      = require('../model/organisation');
const offreModel             = require('../model/offre')

describe('Admin routes', () => {
  function buildApp(userEmail) {
    const app = express();
    // stub session
    app.use((req, res, next) => {
      req.session = {};
      if (userEmail) {
        req.session.userID = 1;
        req.session.user   = userEmail;
        // passer le guard isAdmin
        req.session.isAdmin = true;
      }
      next();
    });
    // stub render
    app.use((req, res, next) => {
      res.render = (view, locals) => {
        res.send(locals && locals.title ? locals.title : view);
      };
      next();
    });
    app.use('/admin', router);
    // error handler
    app.use((err, req, res, next) => {
      res.status(500).send(err.message);
    });
    return app;
  }

  describe('GET /admin/adminAccueil', () => {
    it('redirige → /connexion si non authentifié', async () => {
      const app = buildApp(null);
      const res = await request(app).get('/admin/adminAccueil');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('redirige → /connexion si pas admin', async () => {
      administrateurModel.readall.mockImplementation(cb =>
        cb(null, [{ mail: 'other@x' }])
      );
      const app = buildApp('user@example.com');
      const res = await request(app).get('/admin/adminAccueil');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('rend la page si admin', async () => {
      administrateurModel.readall.mockImplementation(cb =>
        cb(null, [{ mail: 'admin@example.com' }])
      );
      utilisateurModel.readall.mockImplementation(cb =>
        cb([{ id:2, nom:'Alice', mail:'alice@test', statut:'actif' }])
      );
      authentificationModel.isAdmin.mockImplementation((id, cb) =>
        cb(null, false)
      );
      recruteurModel.readFromId.mockImplementation((id, cb) =>
        cb(null, null)
      );

      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminAccueil');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Liste des utilisateurs');
    });
  });

  describe('POST /admin/adminAccueil/supprimerUtilisateur/:id', () => {
    it('400 si id invalide', async () => {
      const app = buildApp('admin@example.com');
      const res = await request(app).post('/admin/adminAccueil/supprimerUtilisateur/abc');
      expect(res.status).toBe(400);
      expect(res.text).toBe('ID utilisateur invalide.');
    });

    it('redirige si suppression OK', async () => {
      utilisateurModel.deleteUserCascade = jest.fn((id, cb) => cb(null));
      const app = buildApp('admin@example.com');
      const res = await request(app).post('/admin/adminAccueil/supprimerUtilisateur/42');
      expect(utilisateurModel.deleteUserCascade).toHaveBeenCalledWith(42, expect.any(Function));
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/adminAccueil');
    });

    it('500 si suppression KO', async () => {
      utilisateurModel.deleteUserCascade = jest.fn((id, cb) => cb(new Error('oops')));
      const app = buildApp('admin@example.com');
      const res = await request(app).post('/admin/adminAccueil/supprimerUtilisateur/13');
      expect(res.status).toBe(500);
      expect(res.text).toBe('oops');
    });
  });

  describe('GET /admin/adminOrga', () => {
    it('redirige si non authentifié', async () => {
      const app = buildApp(null);
      const res = await request(app).get('/admin/adminOrga');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('rend la page organisations', async () => {
      organisationModel.readall.mockImplementation(cb => cb(null, [{ siren:'999', nom:'Z' }]));
      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminOrga');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Liste des organisations');
    });
  });

  describe('GET /admin/adminOrga/descriptifOrga/:siren', () => {
    it('redirige si non authentifié', async () => {
      const app = buildApp(null);
      const res = await request(app).get('/admin/adminOrga/descriptifOrga/123');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('rend la page descriptif organisation', async () => {
      organisationModel.readFromSiren.mockImplementation((s, cb) => cb({ siren:s, nom:'Y' }));
      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminOrga/descriptifOrga/999');
      expect(res.status).toBe(200);
      expect(res.text).toContain("Descriptif d'une organisation");
    });
  });

  describe('POST valider/refuser organisation', () => {
    it('valider → redirige', async () => {
      organisationModel.acceptOrga.mockImplementation((s, cb) => cb(null));
      const app = buildApp('admin@example.com');
      const res = await request(app).post('/admin/adminOrga/descriptifOrga/123/validerOrga');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/adminOrga');
    });
    it('refuser → redirige', async () => {
      organisationModel.refusOrga.mockImplementation((s, cb) => cb(null));
      const app = buildApp('admin@example.com');
      const res = await request(app).post('/admin/adminOrga/descriptifOrga/123/refuserOrga');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/adminOrga');
    });
  });

  describe('GET /admin/adminRecruteurs', () => {
    it('redirige si non authentifié', async () => {
      const app = buildApp(null);
      const res = await request(app).get('/admin/adminRecruteurs');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });
    it('rend la liste des recruteurs', async () => {
      administrateurModel.readall.mockImplementation(cb => cb(null, [{ mail:'admin@example.com' }]));
      recruteurModel.readall.mockImplementation(cb => cb(null, [{ id:7, nom:'C' }]));
      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminRecruteurs');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Liste des recruteurs');
    });
  });

  describe('GET /admin/adminRecruteurs/descriptifRecr/:id', () => {
    it('400 si id invalide', async () => {
      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminRecruteurs/descriptifRecr/NaN');
      expect(res.status).toBe(400);
      expect(res.text).toMatch(/ID invalide/);
    });
    it('404 si introuvable', async () => {
      administrateurModel.readall.mockImplementation(cb => cb(null, [{ mail:'admin@example.com' }]));
      recruteurModel.readFromId.mockImplementation((i, cb) => cb(null, null));
      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminRecruteurs/descriptifRecr/5');
      expect(res.status).toBe(404);
      expect(res.text).toMatch(/Recruteur introuvable/);
    });
    it('rend descriptif recruteur', async () => {
      administrateurModel.readall.mockImplementation(cb => cb(null, [{ mail:'admin@example.com' }]));
      recruteurModel.readFromId.mockImplementation((i, cb) => cb(null, { id:i, nom:'D' }));
      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminRecruteurs/descriptifRecr/8');
      expect(res.status).toBe(200);
      expect(res.text).toContain("Descriptif d’un recruteur");
    });
  });

  describe('POST valid/refus recruteur', () => {
    it('valider → redirige', async () => {
      recruteurModel.validerRecruteur.mockImplementation((i, cb) => cb(null));
      const app = buildApp('admin@example.com');
      const res = await request(app).post('/admin/adminRecruteurs/descriptifRecr/9/valider');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/adminRecruteurs');
    });
    it('refuser → redirige', async () => {
      recruteurModel.refuserRecruteur.mockImplementation((i, cb) => cb(null));
      const app = buildApp('admin@example.com');
      const res = await request(app).post('/admin/adminRecruteurs/descriptifRecr/9/refuser');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/adminRecruteurs');
    });
    it('alternative /validerRecruteur', async () => {
      recruteurModel.validerRecruteur.mockImplementation((i, cb) => cb(null));
      recruteurModel.refuserRecruteur.mockImplementation((i, cb) => cb(null));
      const app = buildApp('admin@example.com');
      let res = await request(app).post('/admin/adminRecruteurs/9/validerRecruteur');
      expect(res.status).toBe(302);
      res = await request(app).post('/admin/adminRecruteurs/9/refuserRecruteur');
      expect(res.status).toBe(302);
    });
  });
  describe('GET /admin/adminAccueil/modifUtilisateur/:id', () => {
    it('redirige si non authentifié', async () => {
      const app = buildApp(null);
      const res = await request(app).get('/admin/adminAccueil/modifUtilisateur/1');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('400 si id non numérique', async () => {
      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminAccueil/modifUtilisateur/NaN');
      expect(res.status).toBe(400);
      expect(res.text).toMatch(/ID utilisateur invalide/);
    });

    it('404 si utilisateur introuvable', async () => {
      utilisateurModel.readFromId.mockImplementation((id, cb) => cb(null, null));
      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminAccueil/modifUtilisateur/2');
      expect(res.status).toBe(404);
      expect(res.text).toMatch(/Utilisateur non trouvé/);
    });

    it('500 si readFromId KO', async () => {
      utilisateurModel.readFromId.mockImplementation((id, cb) => cb(new Error('fail')));
      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminAccueil/modifUtilisateur/2');
      expect(res.status).toBe(500);
      expect(res.text).toBe('fail');
    });

    it('rend le formulaire si tout est OK', async () => {
      utilisateurModel.readFromId.mockImplementation((id, cb) => cb(null, { id, nom:'Bob', mail:'b', telephone:'t' }));
      recruteurModel.readFromId.mockImplementation((id, cb) => cb(null, { organisation:'123' }));
      administrateurModel.readall.mockImplementation(cb => cb(null, [{ id:1 }]));
      organisationModel.readall.mockImplementation(cb => cb(null, [{ siren:'123', nom:'OrgX' }]));

      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminAccueil/modifUtilisateur/2');
      expect(res.status).toBe(200);
      expect(res.text).toContain("Modification d'un utilisateur");
    });
  });

  describe('Route POST /admin/adminAccueil/supprimerUtilisateur/:id', () => {
  it('400 si id non numérique', async () => {
    const app = buildApp('admin@example.com');
    const res = await request(app).post('/admin/adminAccueil/supprimerUtilisateur/NaN');
    expect(res.status).toBe(400);
    expect(res.text).toMatch(/ID utilisateur invalide/);
  });

  it('302 si suppression OK', async () => {
    utilisateurModel.deleteUserCascade.mockImplementation((id, cb) => cb(null));
    const app = buildApp('admin@example.com');
    const res = await request(app).post('/admin/adminAccueil/supprimerUtilisateur/5');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/admin/adminAccueil');
  });

  it('500 si deleteUserCascade KO', async () => {
    utilisateurModel.deleteUserCascade.mockImplementation((id, cb) => cb(new Error('boom')));
    const app = buildApp('admin@example.com');
    const res = await request(app).post('/admin/adminAccueil/supprimerUtilisateur/5');
    expect(res.status).toBe(500);
    expect(res.text).toBe('boom');
  });
});

  describe('Route GET /admin/adminAccueil/modifUtilisateur/:id', () => {
    it('302 si non authentifié', async () => {
      const app = buildApp(null);
      const res = await request(app).get('/admin/adminAccueil/modifUtilisateur/1');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('400 si id non numérique', async () => {
      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminAccueil/modifUtilisateur/NaN');
      expect(res.status).toBe(400);
      expect(res.text).toMatch(/ID utilisateur invalide/);
    });

    it('404 si utilisateur introuvable', async () => {
      utilisateurModel.readFromId.mockImplementation((id, cb) => cb(null, null));
      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminAccueil/modifUtilisateur/2');
      expect(res.status).toBe(404);
      expect(res.text).toMatch(/Utilisateur non trouvé/);
    });

    it('500 si readFromId KO', async () => {
      utilisateurModel.readFromId.mockImplementation((id, cb) => cb(new Error('fail')));
      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminAccueil/modifUtilisateur/2');
      expect(res.status).toBe(500);
      expect(res.text).toBe('fail');
    });

    it('rend la page si tout OK', async () => {
      utilisateurModel.readFromId.mockImplementation((id, cb) => cb(null, { id, nom:'Bob', mail:'b', telephone:'t' }));
      recruteurModel.readFromId.mockImplementation((id, cb) => cb(null, { organisation:'123' }));
      administrateurModel.readall.mockImplementation(cb => cb(null, [{ id:1 }]));
      organisationModel.readall.mockImplementation(cb => cb(null, [{ siren:'123', nom:'OrgX' }]));

      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminAccueil/modifUtilisateur/2');
      expect(res.status).toBe(200);
      expect(res.text).toContain("Modification d'un utilisateur");
    });
  });

  describe('Route GET /admin/adminOrga', () => {
    it('302 si non authentifié', async () => {
      const app = buildApp(null);
      const res = await request(app).get('/admin/adminOrga');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('rend la page avec la liste', async () => {
      organisationModel.readall.mockImplementation(cb => cb(null, [{ siren:'999', nom:'Z' }]));
      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminOrga');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Liste des organisations');
    });
  });

  describe('Route GET /admin/adminOrga/descriptifOrga/:siren', () => {
    it('302 si non authentifié', async () => {
      const app = buildApp(null);
      const res = await request(app).get('/admin/adminOrga/descriptifOrga/123');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('rend la page de descriptif', async () => {
      organisationModel.readFromSiren.mockImplementation((s, cb) => cb({ siren:s, nom:'Y' }));
      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminOrga/descriptifOrga/999');
      expect(res.status).toBe(200);
      expect(res.text).toContain("Descriptif d'une organisation");
    });
  });

  describe('Route GET /admin/adminRecruteurs', () => {
    it('302 si non authentifié', async () => {
      const app = buildApp(null);
      const res = await request(app).get('/admin/adminRecruteurs');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('302 si pas admin', async () => {
      administrateurModel.readall.mockImplementation(cb => cb(null, [{ mail:'x@x' }]));
      const app = buildApp('user@example.com');
      const res = await request(app).get('/admin/adminRecruteurs');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('rend la liste des recruteurs', async () => {
      administrateurModel.readall.mockImplementation(cb => cb(null, [{ mail:'admin@example.com' }]));
      recruteurModel.readall.mockImplementation(cb => cb(null, [{ id:7, nom:'C' }]));
      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminRecruteurs');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Liste des recruteurs');
    });
  });

  describe('Route GET /admin/adminRecruteurs/descriptifRecr/:id', () => {
    it('302 si non authentifié', async () => {
      const app = buildApp(null);
      const res = await request(app).get('/admin/adminRecruteurs/descriptifRecr/8');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('400 si id NaN', async () => {
      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminRecruteurs/descriptifRecr/NaN');
      expect(res.status).toBe(400);
      expect(res.text).toMatch(/ID invalide/);
    });

    it('404 si recruteur introuvable', async () => {
      administrateurModel.readall.mockImplementation(cb => cb(null, [{ mail:'admin@example.com' }]));
      recruteurModel.readFromId.mockImplementation((i,cb) => cb(null, null));
      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminRecruteurs/descriptifRecr/5');
      expect(res.status).toBe(404);
      expect(res.text).toMatch(/Recruteur introuvable/);
    });

    it('rend la page de descriptif', async () => {
      administrateurModel.readall.mockImplementation(cb => cb(null, [{ mail:'admin@example.com' }]));
      recruteurModel.readFromId.mockImplementation((i,cb) => cb(null, { id:i, nom:'D' }));
      const app = buildApp('admin@example.com');
      const res = await request(app).get('/admin/adminRecruteurs/descriptifRecr/8');
      expect(res.status).toBe(200);
      expect(res.text).toContain("Descriptif d\u2019un recruteur");
    });
  });

  describe('POST valider/refuser Organisation & Recruteur', () => {
    it('302 POST validerOrga KO', async () => {
      organisationModel.acceptOrga.mockImplementation((s, cb) => cb(new Error('fail')));
      const app = buildApp('admin@example.com');
      const res = await request(app)
        .post('/admin/adminOrga/descriptifOrga/999/validerOrga');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/adminOrga');
    });


   it('302 POST validerOrga', async () => {
     organisationModel.acceptOrga.mockImplementation((s,cb) => cb(null));
     const app = buildApp('admin@example.com');
     const res = await request(app).post('/admin/adminOrga/descriptifOrga/999/validerOrga');
     expect(res.status).toBe(302);
     expect(res.headers.location).toBe('/admin/adminOrga');
   });

    it('302 POST refuserOrga', async () => {
      organisationModel.refusOrga.mockImplementation((s,cb) => cb(null));
      const app = buildApp('admin@example.com');
      const res = await request(app).post('/admin/adminOrga/descriptifOrga/999/refuserOrga');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/adminOrga');
    });

    it('302 POST validerRecruteur KO', async () => {
      recruteurModel.validerRecruteur.mockImplementation((i, cb) => cb(new Error('err')));
      const app = buildApp('admin@example.com');
      const res = await request(app)
        .post('/admin/adminRecruteurs/5/validerRecruteur');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/adminRecruteurs');
    });

    it('302 POST validerRecruteur', async () => {
      recruteurModel.validerRecruteur.mockImplementation((i,cb) => cb(null));
      const app = buildApp('admin@example.com');
      const res = await request(app).post('/admin/adminRecruteurs/5/validerRecruteur');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/adminRecruteurs');
    });

    it('302 POST refuserRecruteur KO', async () => {
      recruteurModel.refuserRecruteur.mockImplementation((i, cb) => cb(new Error('err')));
      const app = buildApp('admin@example.com');
      const res = await request(app)
        .post('/admin/adminRecruteurs/5/refuserRecruteur');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/adminRecruteurs');
    });

   it('302 POST refuserRecruteur', async () => {
     recruteurModel.refuserRecruteur.mockImplementation((i,cb) => cb(null));
     const app = buildApp('admin@example.com');
     const res = await request(app).post('/admin/adminRecruteurs/5/refuserRecruteur');
     expect(res.status).toBe(302);
   });
  });
});

describe('POST /admin/adminAccueil/modifUtilisateur', () => {
  function buildApp() {
    const app = express();
    app.use(bodyParser.urlencoded({ extended: false }));
    // stub session as “logged in”
    app.use((req, res, next) => {
      req.session = { userID: 1, user: 'admin@example.com', isAdmin: true };
      next();
    });
    // mount router
    app.use('/admin', router);
    // error handler
    app.use((err, req, res, next) => {
      res.status(500).send(err.message);
    });
    return app;
  }

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('500 si erreur à la mise à jour utilisateur', async () => {
    utilisateurModel.update.mockImplementation((id,n,m,t,cb) => cb(new Error('updFail')));
    const app = buildApp();
    const res = await request(app)
      .post('/admin/adminAccueil/modifUtilisateur')
      .send('id=2&name=A&mail=a@a&telephone=123');
    expect(res.status).toBe(500);
    expect(res.text).toBe('updFail');
  });

  it('500 si erreur à la lecture recruteur', async () => {
    utilisateurModel.update.mockImplementation((...args) => args.pop()(null));
    recruteurModel.readFromId.mockImplementation((id,cb) => cb(new Error('r1')));
    const app = buildApp();
    const res = await request(app)
      .post('/admin/adminAccueil/modifUtilisateur')
      .send('id=2&name=A&mail=a@a&telephone=123');
    expect(res.status).toBe(500);
    expect(res.text).toBe('r1');
  });

  it('redirige quand pas recruteur & pas admin checkbox décochée', async () => {
    utilisateurModel.update.mockImplementation((...args) => args.pop()(null));
    recruteurModel.readFromId.mockImplementation((id,cb) => cb(null, null));
    administrateurModel.readall.mockImplementation(cb => cb(null, [{ id:1 }])); // existing admins
    const app = buildApp();
    const res = await request(app)
      .post('/admin/adminAccueil/modifUtilisateur')
      .send('id=2&name=A&mail=a@a&telephone=123'); // pas de adminRole, pas d’organisation
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/admin/adminAccueil');
  });

  it('ajoute admin si checkbox cochée et pas déjà admin', async () => {
    utilisateurModel.update.mockImplementation((...args) => args.pop()(null));
    recruteurModel.readFromId.mockImplementation((id,cb) => cb(null, null));
    administrateurModel.readall.mockImplementation(cb => cb(null, []));
    administrateurModel.insert.mockImplementation((id,cb) => cb(null));
    const app = buildApp();
    const res = await request(app)
      .post('/admin/adminAccueil/modifUtilisateur')
      .send('id=2&name=A&mail=a@a&telephone=123&adminRole=on');
    expect(administrateurModel.insert).toHaveBeenCalledWith(2, expect.any(Function));
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/admin/adminAccueil');
  });

  it('supprime recruteur si existant & pas d’organisation sélectionnée', async () => {
    utilisateurModel.update.mockImplementation((...args) => args.pop()(null));
    recruteurModel.readFromId.mockImplementation((id,cb) => cb(null, { organisation:'123' }));
    recruteurModel.supprimerRecruteur.mockImplementation((id,cb) => cb(null));
    administrateurModel.readall.mockImplementation(cb => cb(null, [{ id:1 }]));
    offreModel.supprimerOffresParRecruteur.mockImplementation((id, cb) => cb(null));

    const app = buildApp();
    const res = await request(app)
      .post('/admin/adminAccueil/modifUtilisateur')
      .send('id=2&name=A&mail=a@a&telephone=123'); // newSiren=""
    expect(offreModel.supprimerOffresParRecruteur).toHaveBeenCalledWith(2, expect.any(Function));
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/admin/adminAccueil');
  });

  it('créé un recruteur si nouvelle organisation & pas recruteur existant', async () => {
    utilisateurModel.update.mockImplementation((...args) => args.pop()(null));
    recruteurModel.readFromId.mockImplementation((id,cb) => cb(null, null));
    recruteurModel.rejoindre.mockImplementation((id,siren,cb) => cb(null));
    administrateurModel.readall.mockImplementation(cb => cb(null, [{ id:1 }]));
    const app = buildApp();
    const res = await request(app)
      .post('/admin/adminAccueil/modifUtilisateur')
      .send('id=2&name=A&mail=a@a&telephone=123&organisation=999');
    expect(recruteurModel.rejoindre).toHaveBeenCalledWith(2, '999', expect.any(Function));
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/admin/adminAccueil');
  });

  it('met à jour organisation si déjà recruteur & organisation différente', async () => {
    utilisateurModel.update.mockImplementation((...args) => args.pop()(null));
    recruteurModel.readFromId.mockImplementation((id,cb) => cb(null, { organisation:'123' }));
    recruteurModel.updateOrganisation.mockImplementation((id,siren,cb) => cb(null));
    administrateurModel.readall.mockImplementation(cb => cb(null, [{ id:1 }]));
    const app = buildApp();
    const res = await request(app)
      .post('/admin/adminAccueil/modifUtilisateur')
      .send('id=2&name=A&mail=a@a&telephone=123&organisation=456');
    expect(recruteurModel.updateOrganisation).toHaveBeenCalledWith(2, '456', expect.any(Function));
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/admin/adminAccueil');
  });


  it('500 si erreur à l’insertion admin', async () => {
    utilisateurModel.update.mockImplementation((...args) => args.pop()(null));
    recruteurModel.readFromId.mockImplementation((id,cb) => cb(null, null));
    administrateurModel.readall.mockImplementation(cb => cb(null, []));
    administrateurModel.insert.mockImplementation((id,cb) => cb(new Error('eIns')));
    const app = buildApp();
    const res = await request(app)
      .post('/admin/adminAccueil/modifUtilisateur')
      .send('id=2&name=A&mail=a@a&telephone=123&adminRole=on');
    expect(res.status).toBe(500);
    expect(res.text).toBe('eIns');
  });
});

