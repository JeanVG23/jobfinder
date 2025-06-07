// tests/admin.routes.test.js
jest.mock('express-session', () => () => (req, res, next) => {
  // Always treat as logged in for the “logged‐in” tests
  req.session = { userID: 1, user: 'admin@example.com' };
  next();
});

const request = require('supertest');
const express = require('express');
const app = require('../app'); // your Express app

// Mock all the models used by admin.js
jest.mock('../model/utilisateur');
jest.mock('../model/organisation');
jest.mock('../model/recruteur');
jest.mock('../model/administrateur');
jest.mock('../model/authentification');

const utilisateurModel     = require('../model/utilisateur');
const organisationModel    = require('../model/organisation');
const recruteurModel       = require('../model/recruteur');
const administrateurModel  = require('../model/administrateur');
const authentificationModel = require('../model/authentification');

beforeEach(() => {
  jest.clearAllMocks();
});

describe('Admin routes → when not logged in', () => {
  it('redirects GET /admin/adminAccueil → /connexion', async () => {
    // Temporarily remove session
    jest.mock('express-session', () => () => (req,res,next)=>{ req.session = {}; next(); });
    const res = await request(app).get('/admin/adminAccueil');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/connexion');
  });

  it('redirects GET /admin/adminOrga → /connexion', async () => {
    const res = await request(app).get('/admin/adminOrga');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/connexion');
  });

  it('redirects GET /admin/adminRecruteurs → /connexion', async () => {
    const res = await request(app).get('/admin/adminRecruteurs');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/connexion');
  });
});

describe('Admin routes → when logged in', () => {
  beforeEach(() => {
    // Make sure session mock is active
    jest.mock('express-session', () => () => (req, res, next) => {
      req.session = { userID: 1, user: 'admin@example.com' };
      next();
    });
  });

  describe('GET /admin/adminAccueil', () => {
    it('renders the user list', async () => {
      administrateurModel.readall.mockImplementation(cb =>
        cb(null, [ { id: 1, mail: 'admin@example.com' } ])
      );
      utilisateurModel.readall.mockImplementation(cb =>
        cb([ { id: 2, nom: 'Alice', mail: 'alice@test.com', statut: 'actif' } ])
      );
      authentificationModel.isAdmin.mockImplementation((id, cb) => cb(null, false));
      recruteurModel.readFromId.mockImplementation((id, cb) => cb(null, null));

      const res = await request(app).get('/admin/adminAccueil');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Liste des utilisateurs');
      expect(res.text).toContain('Alice');
    });

    it('handles supprimerUtilisateur POST and redirects back', async () => {
      utilisateurModel.deleteUserCascade.mockImplementation((id, cb) => cb(null));
      const res = await request(app)
        .post('/admin/adminAccueil/supprimerUtilisateur/5');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/adminAccueil');
    });

    it('POST supprimerUtilisateur with bad id → 400', async () => {
      const res = await request(app)
        .post('/admin/adminAccueil/supprimerUtilisateur/xyz');
      expect(res.status).toBe(400);
      expect(res.text).toMatch(/ID utilisateur invalide/);
    });
  });

  describe('GET /admin/adminAccueil/modifUtilisateur/:id', () => {
    it('renders form with user, orgs and admin flag', async () => {
      utilisateurModel.readFromId.mockImplementation((id, cb) => cb(null, { id, nom: 'Bob', mail: 'b@test', telephone: '0101' }));
      recruteurModel.readFromId.mockImplementation((id, cb) => cb(null, { organisation: '123' }));
      administrateurModel.readall.mockImplementation(cb => cb(null, [ { id: 1 } ]));
      organisationModel.readall.mockImplementation(cb => cb(null, [ { siren: '123', nom: 'OrgX' } ]));

      const res = await request(app).get('/admin/adminAccueil/modifUtilisateur/2');
      expect(res.status).toBe(200);
      expect(res.text).toContain("Modification d'un utilisateur");
      expect(res.text).toContain('Bob');
      expect(res.text).toContain('OrgX');
    });

    it('modifies user via POST and toggles roles then redirects', async () => {
      // stub update
      utilisateurModel.update.mockImplementation((id,n,m,t,cb)=>cb(null));
      recruteurModel.readFromId.mockImplementation((id,cb)=>cb(null,null));
      // simulate adding admin
      administrateurModel.readall.mockImplementation(cb=>cb(null,[]));
      administrateurModel.insert.mockImplementation((id,cb)=>cb(null));

      const res = await request(app)
        .post('/admin/adminAccueil/modifUtilisateur')
        .send('id=2&name=Bob&mail=b@test&telephone=0101&organisation=&adminRole=on');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/adminAccueil');
    });
  });

  describe('Organisations', () => {
    it('GET /admin/adminOrga', async () => {
      organisationModel.readall.mockImplementation(cb => cb(null, [ { siren:'999', nom:'Z' } ]));
      const res = await request(app).get('/admin/adminOrga');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Liste des organisations');
      expect(res.text).toContain('Z');
    });

    it('GET /admin/adminOrga/descriptifOrga/:siren', async () => {
      organisationModel.readFromSiren.mockImplementation((siren, cb) => cb({ siren, nom:'Y' }));
      const res = await request(app).get('/admin/adminOrga/descriptifOrga/999');
      expect(res.status).toBe(200);
      expect(res.text).toContain("Descriptif d'une organisation");
      expect(res.text).toContain('Y');
    });

    it('POST /admin/adminOrga/descriptifOrga/:siren/validerOrga', async () => {
      organisationModel.acceptOrga.mockImplementation((s, cb) => cb(null));
      const res = await request(app).post('/admin/adminOrga/descriptifOrga/999/validerOrga');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/adminOrga');
    });

    it('POST /admin/adminOrga/descriptifOrga/:siren/refuserOrga', async () => {
      organisationModel.refusOrga.mockImplementation((s, cb) => cb(null));
      const res = await request(app).post('/admin/adminOrga/descriptifOrga/999/refuserOrga');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/adminOrga');
    });
  });

  describe('Recruteurs', () => {
    it('GET /admin/adminRecruteurs', async () => {
      administrateurModel.readall.mockImplementation(cb => cb(null, [ { id:1, mail:'admin@example.com' } ]));
      recruteurModel.readall.mockImplementation(cb => cb(null, [ { id: 7, nom:'C', mail:'c@c' } ]));
      const res = await request(app).get('/admin/adminRecruteurs');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Liste des recruteurs');
      expect(res.text).toContain('C');
    });

    it('GET /admin/adminRecruteurs/descriptifRecr/:id', async () => {
      administrateurModel.readall.mockImplementation(cb => cb(null, [ { id:1, mail:'admin@example.com' } ]));
      recruteurModel.readFromId.mockImplementation((id, cb) => cb(null, { id, nom:'D' }));
      const res = await request(app).get('/admin/adminRecruteurs/descriptifRecr/8');
      expect(res.status).toBe(200);
      expect(res.text).toContain("Descriptif d’un recruteur");
      expect(res.text).toContain('D');
    });

    it('POST /adminRecruteurs/descriptifRecr/:id/valider', async () => {
      recruteurModel.validerRecruteur.mockImplementation((id, cb) => cb(null));
      const res = await request(app).post('/admin/adminRecruteurs/descriptifRecr/9/valider');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/adminRecruteurs');
    });

    it('POST /adminRecruteurs/descriptifRecr/:id/refuser', async () => {
      recruteurModel.refuserRecruteur.mockImplementation((id, cb) => cb(null));
      const res = await request(app).post('/admin/adminRecruteurs/descriptifRecr/9/refuser');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/adminRecruteurs');
    });

    it('also supports the alternative validerRecruteur/refuserRecruteur paths', async () => {
      recruteurModel.validerRecruteur.mockImplementation((id, cb) => cb(null));
      recruteurModel.refuserRecruteur.mockImplementation((id, cb) => cb(null));
      let res = await request(app).post('/admin/adminRecruteurs/9/validerRecruteur');
      expect(res.status).toBe(302);

      res = await request(app).post('/admin/adminRecruteurs/9/refuserRecruteur');
      expect(res.status).toBe(302);
    });
  });
});

describe('Admin routes – edge cases', () => {
  beforeEach(() => {
    // ensure we're “logged in”
    jest.mock('express-session', () => () => (req, res, next) => {
      req.session = { userID: 1, user: 'admin@example.com' };
      next();
    });
    jest.clearAllMocks();
  });

  describe('GET /admin/adminAccueil – no users', () => {
    it('renders with empty utilisateurs when readall returns []', async () => {
      administrateurModel.readall.mockImplementation(cb => cb(null, [{ id:1, mail:'admin@example.com' }]));
      utilisateurModel.readall.mockImplementation(cb => cb([]));
      const res = await request(app).get('/admin/adminAccueil');
      expect(res.status).toBe(200);
      // view should render an empty table – we check that no “tr” for users appears
      expect(res.text).not.toMatch(/<tr>.*Alice.*<\/tr>/);
    });
  });

  describe('GET /admin/adminAccueil – error propagation', () => {
    it('500 if isAdmin errors', async () => {
      administrateurModel.readall.mockImplementation(cb => cb(null, [{ id:1, mail:'admin@example.com' }]));
      utilisateurModel.readall.mockImplementation(cb => cb([{ id:2, nom:'X', mail:'x', statut:'s' }]));
      authentificationModel.isAdmin.mockImplementation((_, cb) => cb(new Error('whoops')));
      const res = await request(app).get('/admin/adminAccueil');
      expect(res.status).toBe(500);
    });

    it('500 if readFromId on recruiter errors', async () => {
      administrateurModel.readall.mockImplementation(cb => cb(null, [{ id:1, mail:'admin@example.com' }]));
      utilisateurModel.readall.mockImplementation(cb => cb([{ id:2, nom:'X', mail:'x', statut:'s' }]));
      authentificationModel.isAdmin.mockImplementation((_, cb) => cb(null, false));
      recruteurModel.readFromId.mockImplementation((_, cb) => cb(new Error('db bad')));
      const res = await request(app).get('/admin/adminAccueil');
      expect(res.status).toBe(500);
    });
  });

  describe('GET /admin/adminAccueil/modifUtilisateur/:id – param & missing user', () => {
    it('400 when id is NaN', async () => {
      const res = await request(app).get('/admin/adminAccueil/modifUtilisateur/NaN');
      expect(res.status).toBe(400);
      expect(res.text).toMatch(/ID utilisateur invalide/);
    });

    it('404 when readFromId returns null', async () => {
      utilisateurModel.readFromId.mockImplementation((_, cb) => cb(null, null));
      const res = await request(app).get('/admin/adminAccueil/modifUtilisateur/2');
      expect(res.status).toBe(404);
      expect(res.text).toMatch(/Utilisateur non trouvé/);
    });

    it('500 if readFromId errors', async () => {
      utilisateurModel.readFromId.mockImplementation((_, cb) => cb(new Error('bad read')));
      const res = await request(app).get('/admin/adminAccueil/modifUtilisateur/2');
      expect(res.status).toBe(500);
    });
  });

  describe('GET /admin/adminRecruteurs – auth & missing recruiter', () => {
    it('redirects to /connexion if session.user not in admin list', async () => {
      administrateurModel.readall.mockImplementation(cb => cb(null, [{ id:9, mail:'other@x' }]));
      const res = await request(app).get('/admin/adminRecruteurs');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('400 on bad :id in descriptifRecr', async () => {
      const res = await request(app).get('/admin/adminRecruteurs/descriptifRecr/NaN');
      expect(res.status).toBe(400);
      expect(res.text).toMatch(/ID invalide/);
    });

    it('404 when recruiter not found', async () => {
      administrateurModel.readall.mockImplementation(cb => cb(null, [{ id:1, mail:'admin@example.com' }]));
      recruteurModel.readFromId.mockImplementation((_, cb) => cb(null, null));
      const res = await request(app).get('/admin/adminRecruteurs/descriptifRecr/5');
      expect(res.status).toBe(404);
      expect(res.text).toMatch(/Recruteur introuvable/);
    });

    it('500 if administrateurModel.readall errors', async () => {
      administrateurModel.readall.mockImplementation(cb => cb(new Error('failAuth')));
      const res = await request(app).get('/admin/adminRecruteurs');
      expect(res.status).toBe(500);
    });
  });

  describe('POST /admin/adminAccueil/modifUtilisateur – recruiter branches', () => {
    beforeEach(() => {
      utilisateurModel.update.mockImplementation((id,n,m,t,cb)=>cb(null));
    });

    it('when newSiren≠"" & isRecr=true → calls updateOrganisation', async () => {
      recruteurModel.readFromId.mockImplementation((_, cb) => cb(null, { organisation:'123' }));
      recruteurModel.updateOrganisation.mockImplementation((id,siren,cb) => cb(null));
      administrateurModel.readall.mockImplementation(cb => cb(null, []));
      administrateurModel.insert.mockImplementation((id,cb) => cb(null));

      const res = await request(app)
        .post('/admin/adminAccueil/modifUtilisateur')
        .send('id=2&name=A&mail=b@b&telephone=0101&organisation=123&adminRole=');
      expect(recruteurModel.updateOrganisation).toHaveBeenCalledWith(2, '123', expect.any(Function));
      expect(res.status).toBe(302);
    });

    it('when newSiren≠"" & isRecr=false → calls rejoindre', async () => {
      recruteurModel.readFromId.mockImplementation((_, cb) => cb(null, null));
      recruteurModel.rejoindre.mockImplementation((id,siren,cb) => cb(null));
      administrateurModel.readall.mockImplementation(cb => cb(null, []));
      administrateurModel.insert.mockImplementation((id,cb) => cb(null));

      const res = await request(app)
        .post('/admin/adminAccueil/modifUtilisateur')
        .send('id=3&name=A&mail=b@b&telephone=0101&organisation=999&adminRole=');
      expect(recruteurModel.rejoindre).toHaveBeenCalledWith(3, '999', expect.any(Function));
      expect(res.status).toBe(302);
    });

    it('500 if update errors', async () => {
      utilisateurModel.update.mockImplementation((i,n,m,t,cb)=>cb(new Error('badU')));
      const res = await request(app)
        .post('/admin/adminAccueil/modifUtilisateur')
        .send('id=2&name=A&mail=b@b&telephone=0101');
      expect(res.status).toBe(500);
    });
  });
});

describe('Admin routes – remaining error paths', () => {
  beforeEach(() => {
    jest.mock('express-session', () => () => (req, res, next) => {
      req.session = { userID: 1, user: 'admin@example.com' };
      next();
    });
    jest.clearAllMocks();
  });

  test('GET /admin/adminAccueil – error in administrateurModel.readall', async () => {
    administrateurModel.readall.mockImplementation(cb => cb(new Error('boom')));
    const res = await request(app).get('/admin/adminAccueil');
    expect(res.status).toBe(500);
  });

  test('GET /admin/adminAccueil – error in utilisateurModel.readall', async () => {
    administrateurModel.readall.mockImplementation(cb => cb(null, [{ id:1, mail:'admin@example.com' }]));
    utilisateurModel.readall.mockImplementation(cb => { throw new Error('oops'); });
    const res = await request(app).get('/admin/adminAccueil');
    expect(res.status).toBe(500);
  });

  test('GET /admin/adminOrga/descriptifOrga/:siren – model error', async () => {
    organisationModel.readFromSiren.mockImplementation((s, cb) => { throw new Error('nope'); });
    const res = await request(app).get('/admin/adminOrga/descriptifOrga/123');
    expect(res.status).toBe(500);
  });

  test('POST /admin/adminOrga/descriptifOrga/:siren/validerOrga – model error', async () => {
    organisationModel.acceptOrga.mockImplementation((s, cb) => cb(new Error('fail')));
    const res = await request(app).post('/admin/adminOrga/descriptifOrga/123/validerOrga');
    expect(res.status).toBe(500);
  });

  test('POST /admin/adminOrga/descriptifOrga/:siren/refuserOrga – model error', async () => {
    organisationModel.refusOrga.mockImplementation((s, cb) => cb(new Error('fail')));
    const res = await request(app).post('/admin/adminOrga/descriptifOrga/123/refuserOrga');
    expect(res.status).toBe(500);
  });

  test('POST /admin/adminRecruteurs/descriptifRecr/:id/valider – model error', async () => {
    recruteurModel.validerRecruteur.mockImplementation((i, cb) => cb(new Error('no')));
    const res = await request(app).post('/admin/adminRecruteurs/descriptifRecr/5/valider');
    expect(res.status).toBe(500);
  });

  test('POST /admin/adminRecruteurs/descriptifRecr/:id/refuser – model error', async () => {
    recruteurModel.refuserRecruteur.mockImplementation((i, cb) => cb(new Error('no')));
    const res = await request(app).post('/admin/adminRecruteurs/descriptifRecr/5/refuser');
    expect(res.status).toBe(500);
  });

  test('POST /admin/adminRecruteurs/:id/validerRecruteur – model error', async () => {
    recruteurModel.validerRecruteur.mockImplementation((i, cb) => cb(new Error('err')));
    const res = await request(app).post('/admin/adminRecruteurs/5/validerRecruteur');
    expect(res.status).toBe(500);
  });

  test('POST /admin/adminRecruteurs/:id/refuserRecruteur – model error', async () => {
    recruteurModel.refuserRecruteur.mockImplementation((i, cb) => cb(new Error('err')));
    const res = await request(app).post('/admin/adminRecruteurs/5/refuserRecruteur');
    expect(res.status).toBe(500);
  });
});

describe('Admin routes – missing branches & error paths', () => {
  beforeEach(() => {
    // ensure “logged in as admin”
    jest.mock('express-session', () => () => (req, res, next) => {
      req.session = { userID: 1, user: 'admin@example.com' };
      next();
    });
    jest.clearAllMocks();
  });

  // 1) GET /admin/adminAccueil when user is logged in but not an admin
  it('GET /admin/adminAccueil → redirect when session.user not in admin list', async () => {
    administrateurModel.readall.mockImplementation(cb => cb(null, [{ id:2, mail:'other@example.com' }]));
    const res = await request(app).get('/admin/adminAccueil');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/connexion');
  });

  // 2) POST supprimerUtilisateur → error path
  it('POST /admin/adminAccueil/supprimerUtilisateur/:id → 500 on deleteUserCascade error', async () => {
    utilisateurModel.deleteUserCascade.mockImplementation((id, cb) => cb(new Error('boom')));
    const res = await request(app).post('/admin/adminAccueil/supprimerUtilisateur/5');
    expect(res.status).toBe(500);
  });

  // 3) GET /admin/adminRecruteurs → error in recruteurModel.readall
  it('GET /admin/adminRecruteurs → 500 on recruteurModel.readall error', async () => {
    administrateurModel.readall.mockImplementation(cb => cb(null, [{ id:1, mail:'admin@example.com' }]));
    recruteurModel.readall.mockImplementation(cb => cb(new Error('db fail')));
    const res = await request(app).get('/admin/adminRecruteurs');
    expect(res.status).toBe(500);
  });

  // 4) GET /admin/adminRecruteurs/descriptifRecr/:id → admin-list error
  it('GET /admin/adminRecruteurs/descriptifRecr/:id → 500 on administrateurModel.readall error', async () => {
    administrateurModel.readall.mockImplementation(cb => cb(new Error('auth fail')));
    const res = await request(app).get('/admin/adminRecruteurs/descriptifRecr/5');
    expect(res.status).toBe(500);
  });

  // 5) GET /admin/adminRecruteurs/descriptifRecr/:id → recruteurModel.readFromId error
  it('GET /admin/adminRecruteurs/descriptifRecr/:id → 500 on recruteurModel.readFromId error', async () => {
    administrateurModel.readall.mockImplementation(cb => cb(null, [{ id:1, mail:'admin@example.com' }]));
    recruteurModel.readFromId.mockImplementation((i, cb) => cb(new Error('oops')));
    const res = await request(app).get('/admin/adminRecruteurs/descriptifRecr/5');
    expect(res.status).toBe(500);
  });

  // 6) GET /admin/adminAccueil/modifUtilisateur/:id → recruteurModel.readFromId error
  it('GET /admin/adminAccueil/modifUtilisateur/:id → 500 on recruteurModel.readFromId error', async () => {
    utilisateurModel.readFromId.mockImplementation((i, cb) => cb(null, { id:2, nom:'X' }));
    recruteurModel.readFromId.mockImplementation((i, cb) => cb(new Error('bad')));
    const res = await request(app).get('/admin/adminAccueil/modifUtilisateur/2');
    expect(res.status).toBe(500);
  });

  // 7) GET /admin/adminAccueil/modifUtilisateur/:id → administrateurModel.readall error
  it('GET /admin/adminAccueil/modifUtilisateur/:id → 500 on administrateurModel.readall error', async () => {
    utilisateurModel.readFromId.mockImplementation((i, cb) => cb(null, { id:2, nom:'X' }));
    recruteurModel.readFromId.mockImplementation((i, cb) => cb(null, null));
    administrateurModel.readall.mockImplementation(cb => cb(new Error('errA')));
    const res = await request(app).get('/admin/adminAccueil/modifUtilisateur/2');
    expect(res.status).toBe(500);
  });

  // 8) GET /admin/adminAccueil/modifUtilisateur/:id → organisationModel.readall error
  it('GET /admin/adminAccueil/modifUtilisateur/:id → 500 on organisationModel.readall error', async () => {
    utilisateurModel.readFromId.mockImplementation((i, cb) => cb(null, { id:2, nom:'X' }));
    recruteurModel.readFromId.mockImplementation((i, cb) => cb(null, null));
    administrateurModel.readall.mockImplementation(cb => cb(null, [ { id:1 } ]));
    organisationModel.readall.mockImplementation(cb => cb(cb=new Error('orgfail')));
    const res = await request(app).get('/admin/adminAccueil/modifUtilisateur/2');
    expect(res.status).toBe(500);
  });

  // 9) GET /admin/adminOrga → error in organisationModel.readall
  it('GET /admin/adminOrga → 500 on organisationModel.readall error', async () => {
    organisationModel.readall.mockImplementation(cb => cb(new Error('oops')));
    const res = await request(app).get('/admin/adminOrga');
    expect(res.status).toBe(500);
  });

  // 10) GET /admin/adminOrga/descriptifOrga/:siren → model error
  it('GET /admin/adminOrga/descriptifOrga/:siren → 500 on readFromSiren error', async () => {
    organisationModel.readFromSiren.mockImplementation((s, cb) => { throw new Error('boom'); });
    const res = await request(app).get('/admin/adminOrga/descriptifOrga/123');
    expect(res.status).toBe(500);
  });

  // 11) POST /admin/adminOrga/descriptifOrga/:siren/validerOrga → model error
  it('POST /admin/adminOrga/descriptifOrga/:siren/validerOrga → 500 on acceptOrga error', async () => {
    organisationModel.acceptOrga.mockImplementation((s, cb) => cb(new Error('fail')));
    const res = await request(app).post('/admin/adminOrga/descriptifOrga/123/validerOrga');
    expect(res.status).toBe(500);
  });

  // 12) POST /admin/adminOrga/descriptifOrga/:siren/refuserOrga → model error
  it('POST /admin/adminOrga/descriptifOrga/:siren/refuserOrga → 500 on refusOrga error', async () => {
    organisationModel.refusOrga.mockImplementation((s, cb) => cb(new Error('fail')));
    const res = await request(app).post('/admin/adminOrga/descriptifOrga/123/refuserOrga');
    expect(res.status).toBe(500);
  });

  // 13) Role‐handling in adminAccueil: true→“Administrateur”, recruiter→“Recruteur”
  it('GET /admin/adminAccueil → shows “Administrateur” when isAdmin=true', async () => {
    administrateurModel.readall.mockImplementation(cb => cb(null, [{ id:2, mail:'admin@example.com' }]));
    utilisateurModel.readall.mockImplementation(cb => cb([{ id:2, nom:'Bob', mail:'admin@example.com', statut:'actif' }]));
    authentificationModel.isAdmin.mockImplementation((i, cb) => cb(null, true));
    recruteurModel.readFromId.mockImplementation((i, cb) => cb(null, { status:'validé' }));
    const res = await request(app).get('/admin/adminAccueil');
    expect(res.text).toMatch(/Administrateur/);
  });

  it('GET /admin/adminAccueil → shows “Recruteur” when isAdmin=false & recr.status=validé', async () => {
    administrateurModel.readall.mockImplementation(cb => cb(null, [{ id:99, mail:'x@x' }]));
    utilisateurModel.readall.mockImplementation(cb => cb([{ id:3, nom:'Carol', mail:'carol@x', statut:'actif' }]));
    authentificationModel.isAdmin.mockImplementation((i, cb) => cb(null, false));
    recruteurModel.readFromId.mockImplementation((i, cb) => cb(null, { status:'validé' }));
    const res = await request(app).get('/admin/adminAccueil');
    expect(res.text).toMatch(/Recruteur/);
  });

  // 14) Duplicate endpoints at bottom
  it('POST /admin/adminRecruteurs/:id/validerRecruteur → 500 on model error', async () => {
    recruteurModel.validerRecruteur.mockImplementation((i, cb) => cb(new Error('err')));
    const res = await request(app).post('/admin/adminRecruteurs/5/validerRecruteur');
    expect(res.status).toBe(500);
  });

  it('POST /admin/adminRecruteurs/:id/refuserRecruteur → 500 on model error', async () => {
    recruteurModel.refuserRecruteur.mockImplementation((i, cb) => cb(new Error('err')));
    const res = await request(app).post('/admin/adminRecruteurs/5/refuserRecruteur');
    expect(res.status).toBe(500);
  });
});



