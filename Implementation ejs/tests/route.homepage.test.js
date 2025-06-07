const request = require('supertest');
const session = require('supertest-session');
const app = require('../app');

const userModel = require('../model/utilisateur');
const authModel = require('../model/authentification');

jest.mock('../model/utilisateur');
jest.mock('../model/authentification');

describe('Homepage Routes', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

describe('Route GET /inscription', () => {
  it('doit renvoyer 200 et contenir "Inscription"', async () => {
    const res = await request(app).get('/inscription');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Inscription');
  });
});

jest.mock('../model/utilisateur');

describe('Route POST /inscription', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  it('doit renvoyer 400 si nom, mail ou password manquant', async () => {
    const res = await request(app)
      .post('/inscription')
      .send({ nom: 'Alice', mail: '', password: '', telephone: '012345' });
    expect(res.status).toBe(400);
    expect(res.text).toBe('Champs manquants.');
  });

  it('doit rediriger vers /connexion si l\'insertion réussit', async () => {
    // mock sans erreur
    userModel.insererUtilisateur.mockImplementation((nom, mail, pwd, tel, cb) => {
      cb(null);
    });

    const res = await request(app)
      .post('/inscription')
      .send({
        nom: 'Bob',
        mail: 'bob@example.com',
        password: 'secret',
        telephone: '0123456789'
      });

    expect(userModel.insererUtilisateur).toHaveBeenCalledWith(
      'Bob',
      'bob@example.com',
      'secret',
      '0123456789',
      expect.any(Function)
    );
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/connexion');
  });

  it('doit renvoyer 500 si insertion en erreur', async () => {
    // mock avec erreur
    userModel.insererUtilisateur.mockImplementation((n, m, p, t, cb) => {
      cb(new Error('Erreur DB'));
    });

    const res = await request(app)
      .post('/inscription')
      .send({
        nom: 'Carol',
        mail: 'carol@example.com',
        password: 'pw',
        telephone: '000'
      });

    // Express renvoie 500 lorsqu'on appelle next(err) sans handler personnalisé
    expect(res.status).toBe(500);
  });
});

  // --- GET /
  test('GET / should render HomePage', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Accueil');
  });

  // --- GET /inscription
  test('GET /inscription should render inscription page', async () => {
    const res = await request(app).get('/inscription');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Inscription');
  });

  // --- GET /connexion
  test('GET /connexion should render connexion page', async () => {
    const res = await request(app).get('/connexion');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Connexion');
  });

  // --- POST /inscription
  describe('POST /inscription', () => {
    test('400 si nom, mail ou password manquants', async () => {
      const res = await request(app)
        .post('/inscription')
        .send({ nom: 'Alice', mail: '', password: '' });
      expect(res.status).toBe(400);
      expect(res.text).toBe('Champs manquants.');
    });

    test('302 → /connexion quand insertion réussie', async () => {
      userModel.insererUtilisateur.mockImplementation((nom, mail, pwd, tel, cb) => cb(null));

      const res = await request(app)
        .post('/inscription')
        .send({ nom: 'Bob', mail: 'bob@ex.com', password: 'secret', telephone: '0123' });

      expect(userModel.insererUtilisateur).toHaveBeenCalledWith(
        'Bob', 'bob@ex.com', 'secret', '0123', expect.any(Function)
      );
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    test('500 si erreur lors de l\'insertion', async () => {
      userModel.insererUtilisateur.mockImplementation((n, m, p, t, cb) => cb(new Error('DB fail')));

      const res = await request(app)
        .post('/inscription')
        .send({ nom: 'Carol', mail: 'carol@ex.com', password: 'pw', telephone: '00' });

      expect(res.status).toBe(500);
    });
  });

  // --- POST /connexion
  describe('POST /connexion', () => {
    test('redirige vers /connexion si credentials invalides', async () => {
      userModel.areValid.mockImplementation((mail, pwd, cb) => cb(false, null));

      const res = await request(app)
        .post('/connexion')
        .send({ mail: 'x@x.com', password: 'bad' });

      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    test('redirige vers /admin/adminAccueil si admin', async () => {
      userModel.areValid.mockImplementation((mail, pwd, cb) => cb(true, 'uid1'));
      authModel.isAdmin.mockImplementation((uid, cb) => cb(null, true));

      const res = await request(app)
        .post('/connexion')
        .send({ mail: 'admin@ex.com', password: 'pw' });

      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/adminAccueil');
    });

    test('redirige vers /recruteur/recrAccueil si recruteur', async () => {
      userModel.areValid.mockImplementation((mail, pwd, cb) => cb(true, 'uid2'));
      authModel.isAdmin.mockImplementation((uid, cb) => cb(null, false));
      authModel.isRecruteur.mockImplementation((uid, cb) => cb(null, true));

      const res = await request(app)
        .post('/connexion')
        .send({ mail: 'rec@ex.com', password: 'pw' });

      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/recruteur/recrAccueil');
    });

    test('redirige vers /utilisateur/userAccueil si simple utilisateur', async () => {
      userModel.areValid.mockImplementation((mail, pwd, cb) => cb(true, 'uid3'));
      authModel.isAdmin.mockImplementation((uid, cb) => cb(null, false));
      authModel.isRecruteur.mockImplementation((uid, cb) => cb(null, false));

      const res = await request(app)
        .post('/connexion')
        .send({ mail: 'user@ex.com', password: 'pw' });

      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/utilisateur/userAccueil');
    });

    test('500 si erreur dans isAdmin', async () => {
      userModel.areValid.mockImplementation((mail, pwd, cb) => cb(true, 'uid4'));
      authModel.isAdmin.mockImplementation((uid, cb) => cb(new Error('err'), null));

      const res = await request(app)
        .post('/connexion')
        .send({ mail: 'u@ex.com', password: 'pw' });

      expect(res.status).toBe(500);
    });

    test('500 si erreur dans isRecruteur', async () => {
      userModel.areValid.mockImplementation((mail, pwd, cb) => cb(true, 'uid5'));
      authModel.isAdmin.mockImplementation((uid, cb) => cb(null, false));
      authModel.isRecruteur.mockImplementation((uid, cb) => cb(new Error('err2'), null));

      const res = await request(app)
        .post('/connexion')
        .send({ mail: 'u2@ex.com', password: 'pw' });

      expect(res.status).toBe(500);
    });
  });

  // --- GET /deconnexion
  test('GET /deconnexion détruit la session et redirige /', async () => {
    const res = await request(app).get('/deconnexion');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/');
  });

  // --- GET /profil
  describe('GET /profil', () => {
    test('redirige vers /connexion si non connecté', async () => {
      const res = await request(app).get('/profil');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    test('affiche le message de profil si connecté', async () => {
      const sess = session(app);

      // Simuler login
      userModel.areValid.mockImplementation((m, p, cb) => cb(true, 'uidX'));
      authModel.isAdmin.mockImplementation((uid, cb) => cb(null, false));
      authModel.isRecruteur.mockImplementation((uid, cb) => cb(null, false));

      await sess
        .post('/connexion')
        .send({ mail: 'u@u.com', password: 'pw' })
        .expect(302);

      const res = await sess.get('/profil');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Bienvenue sur votre profil, u@u.com');
    });
  });
});
