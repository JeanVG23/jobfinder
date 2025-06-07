// tests/route.homepage.test.js
const request = require('supertest');
const express = require('express');
const bodyParser = require('body-parser');

// Votre router qui contient '/', '/inscription' et '/connexion'
const router = require('../routes/homepage'); // ajustez le chemin si besoin

// Mocks des modèles
jest.mock('../model/utilisateur');
jest.mock('../model/authentification');

const userModel = require('../model/utilisateur');
const authModel = require('../model/authentification');

describe('Routes Homepage / Inscription / Connexion', () => {
  function buildApp() {
    const app = express();
    app.use(bodyParser.urlencoded({ extended: false }));
    // stub session
    app.use((req, res, next) => {
      req.session = {};
      next();
    });
    // stub render
    app.use((req, res, next) => {
      res.render = (view, locals) => res.send(`${view}|${locals.title}`);
      next();
    });
    // brancher votre router
    app.use('/', router);
    // gestionnaire d'erreur
    app.use((err, req, res, next) => {
      res.status(500).send(err.message);
    });
    return app;
  }

  describe('GET /', () => {
    it('rend la home page', async () => {
      const app = buildApp();
      const res = await request(app).get('/');
      expect(res.status).toBe(200);
      expect(res.text).toBe('HomePage|Accueil');
    });
  });

  describe('GET /inscription', () => {
    it('rend la page inscription', async () => {
      const app = buildApp();
      const res = await request(app).get('/inscription');
      expect(res.status).toBe(200);
      expect(res.text).toBe('inscription|Inscription');
    });
  });

  describe('POST /inscription', () => {
    beforeEach(() => jest.clearAllMocks());

    it('400 si champs manquants', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/inscription')
        .send('nom=&mail=x@x&password=');  // nom et password vides
      expect(res.status).toBe(400);
      expect(res.text).toBe('Champs manquants.');
    });

    it('redirige vers /connexion si succès', async () => {
      userModel.insererUtilisateur.mockImplementation((n,m,p,t,cb) => cb(null));
      const app = buildApp();
      const res = await request(app)
        .post('/inscription')
        .send('nom=Jean&mail=j@e&password=123&telephone=0102');
      expect(userModel.insererUtilisateur)
        .toHaveBeenCalledWith('Jean','j@e','123','0102', expect.any(Function));
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('500 si erreur interne', async () => {
      userModel.insererUtilisateur.mockImplementation((...args) => {
        const cb = args[args.length - 1];
        cb(new Error('dbfail'));
      });
      const app = buildApp();
      const res = await request(app)
        .post('/inscription')
        .send('nom=Jean&mail=j@e&password=123');
      expect(res.status).toBe(500);
      expect(res.text).toBe('dbfail');
    });
  });

  describe('GET /connexion', () => {
    it('rend la page connexion', async () => {
      const app = buildApp();
      const res = await request(app).get('/connexion');
      expect(res.status).toBe(200);
      expect(res.text).toBe('connexion|Connexion');
    });
  });

  describe('POST /connexion', () => {
    beforeEach(() => jest.clearAllMocks());

    it('redirige vers /connexion si invalides', async () => {
      userModel.areValid.mockImplementation((m,p,cb) => cb(false));
      const app = buildApp();
      const res = await request(app)
        .post('/connexion')
        .send('mail=a@b&password=bad');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('redirige vers adminAccueil si admin', async () => {
      userModel.areValid.mockImplementation((m,p,cb) => cb(true, 1));
      authModel.isAdmin.mockImplementation((id, cb) => cb(null, true));
      const app = buildApp();
      const res = await request(app)
        .post('/connexion')
        .send('mail=adm@e&password=ok');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/adminAccueil');
    });

    it('redirige vers recrAccueil si recruteur', async () => {
      userModel.areValid.mockImplementation((m,p,cb) => cb(true, 2));
      authModel.isAdmin.mockImplementation((id, cb) => cb(null, false));
      authModel.isRecruteur.mockImplementation((id, cb) => cb(null, true));
      const app = buildApp();
      const res = await request(app)
        .post('/connexion')
        .send('mail=rec@e&password=ok');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/recruteur/recrAccueil');
    });

    it('redirige vers userAccueil sinon', async () => {
      userModel.areValid.mockImplementation((m,p,cb) => cb(true, 3));
      authModel.isAdmin.mockImplementation((id, cb) => cb(null, false));
      authModel.isRecruteur.mockImplementation((id, cb) => cb(null, false));
      const app = buildApp();
      const res = await request(app)
        .post('/connexion')
        .send('mail=usr@e&password=ok');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/utilisateur/userAccueil');
    });

    it('500 si isAdmin KO', async () => {
      userModel.areValid.mockImplementation((m,p,cb) => cb(true, 4));
      authModel.isAdmin.mockImplementation((id, cb) => cb(new Error('e1')));
      const app = buildApp();
      const res = await request(app)
        .post('/connexion')
        .send('mail=a@b&password=1');
      expect(res.status).toBe(500);
      expect(res.text).toBe('e1');
    });

    it('500 si isRecruteur KO', async () => {
      userModel.areValid.mockImplementation((m,p,cb) => cb(true, 5));
      authModel.isAdmin.mockImplementation((id, cb) => cb(null, false));
      authModel.isRecruteur.mockImplementation((id, cb) => cb(new Error('e2')));
      const app = buildApp();
      const res = await request(app)
        .post('/connexion')
        .send('mail=a@b&password=1');
      expect(res.status).toBe(500);
      expect(res.text).toBe('e2');
    });
  });
});

describe('Routes Déconnexion et Profil', () => {
  // (on ne réutilise plus buildApp ici)

  describe('GET /deconnexion', () => {
    it('détruit la session puis redirige vers /', async () => {
      const app = express();
      app.use(bodyParser.urlencoded({ extended: false }));
      // stub destroy *avant* de monter le router
      app.use((req, res, next) => {
        req.session = {};
        req.session.destroy = cb => cb();    // pas d’erreur
        next();
      });
      app.use('/', router);

      const res = await request(app).get('/deconnexion');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/');
    });

    it('redirige vers / même si destroy échoue', async () => {
      const app = express();
      app.use(bodyParser.urlencoded({ extended: false }));
      app.use((req, res, next) => {
        req.session = {};
        req.session.destroy = cb => cb(new Error('oops'));
        next();
      });
      app.use('/', router);

      const res = await request(app).get('/deconnexion');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/');
    });
  });

  describe('GET /profil', () => {
    it('affiche le message de bienvenue si connecté', async () => {
      const app = express();
      app.use(bodyParser.urlencoded({ extended: false }));
      app.use((req, res, next) => {
        req.session = { user: 'alice@example.com' };
        next();
      });
      app.use('/', router);

      const res = await request(app).get('/profil');
      expect(res.status).toBe(200);
      expect(res.text).toBe('Bienvenue sur votre profil, alice@example.com !');
    });

    it('redirige vers /connexion si non connecté', async () => {
      const app = express();
      app.use(bodyParser.urlencoded({ extended: false }));
      app.use((req, res, next) => {
        req.session = {};  // pas de req.session.user
        next();
      });
      app.use('/', router);

      const res = await request(app).get('/profil');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });
  });
});
