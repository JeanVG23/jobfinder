const request = require('supertest');
const express = require('express');
const bodyParser = require('body-parser');

const router = require('../routes/utilisateur');

jest.mock('../model/candidat');
jest.mock('../model/fichier');
jest.mock('../model/organisation');
jest.mock('../model/recruteur');
jest.mock('../model/utilisateur');
const candidatureModel   = require('../model/candidat');
const fichierModel       = require('../model/fichier');
const organisationModel  = require('../model/organisation');
const recruteurModel     = require('../model/recruteur');
const utilisateurModel   = require('../model/utilisateur');


describe('Routes Utilisateur', () => {
  function buildApp(sessionData = {}) {
    const app = express();
    app.use(bodyParser.urlencoded({ extended: false }));
    app.use((req, res, next) => {
      req.session = { ...sessionData };
      next();
    });
    app.use((req, res, next) => {
      res.render = (view, locals) => res.send(`${view}|${JSON.stringify(locals)}`);
      next();
    });
    app.use('/utilisateur', router);
    app.use((err, req, res, next) => {
      res.status(500).send(err.message);
    });
    return app;
  }

  describe('GET /utilisateur/', () => {
    it('répond avec "respond with a resource"', async () => {
      const app = buildApp();
      const res = await request(app).get('/utilisateur/');
      expect(res.status).toBe(200);
      expect(res.text).toBe('respond with a resource');
    });
  });

  describe('GET /utilisateur/userAccueil', () => {
    it('redirige vers /connexion si non authentifié', async () => {
      const app = buildApp();
      const res = await request(app).get('/utilisateur/userAccueil');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('500 si verificationCandidature KO', async () => {
      // readoffer appelle callback synchrone avant verification
      utilisateurModel.readoffer.mockImplementation(cb => cb([]));
      utilisateurModel.verificationCandidature.mockImplementation((uid, cb) => cb(new Error('e1')));
      const app = buildApp({ userID: 1 });
      const res = await request(app).get('/utilisateur/userAccueil');
      expect(res.status).toBe(500);
      expect(res.text).toBe('e1');
    });

    it('rend la page si tout va bien', async () => {
      const fakeOffers = [{ numero_offre: 10 }];
      const fakeCands  = [{ offre: 10 }];
      utilisateurModel.readoffer.mockImplementation(cb => cb(fakeOffers));
      utilisateurModel.verificationCandidature.mockImplementation((uid, cb) => cb(null, fakeCands));
      const app = buildApp({ userID: 42, isRecruteur: true });
      const res = await request(app).get('/utilisateur/userAccueil');
      expect(res.status).toBe(200);
      // on vérifie juste que le template est correct et que les locals contiennent nos données
      expect(res.text).toMatch(/^utilisateur\/userAccueil\|/);
      const locals = JSON.parse(res.text.split('|')[1]);
      expect(locals.title).toBe('Liste des offres');
      expect(locals.offers).toEqual(fakeOffers);
      expect(locals.offres_avec_candidature).toEqual(fakeCands);
      expect(locals.isRecruteur).toBe(true);
    });
  });

  describe('POST /utilisateur/userAccueil', () => {
    it('redirige vers /connexion si non authentifié', async () => {
      const app = buildApp();
      const res = await request(app).post('/utilisateur/userAccueil');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('redirige vers la même page en cas d’erreur', async () => {
      utilisateurModel.ajoutCandidature.mockImplementation((u,o,cb) => cb(new Error('fail')));
      const app = buildApp({ userID: 5 });
      const res = await request(app)
        .post('/utilisateur/userAccueil')
        .send('numero_offre=12');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/utilisateur/userAccueil/');
    });

    it('redirige vers la même page si succès', async () => {
      utilisateurModel.ajoutCandidature.mockImplementation((u,o,cb) => cb(null, { affectedRows: 1 }));
      const app = buildApp({ userID: 5 });
      const res = await request(app)
        .post('/utilisateur/userAccueil')
        .send('numero_offre=12');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/utilisateur/userAccueil/');
    });
  });

  describe('GET /utilisateur/userAccueil/descriptifOffre/:numero', () => {
    it('redirige vers /connexion si non authentifié', async () => {
      const app = buildApp();
      const res = await request(app).get('/utilisateur/userAccueil/descriptifOffre/7');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('500 si verificationCandidature KO', async () => {
      utilisateurModel.verificationCandidature.mockImplementation((u,cb) => cb(new Error('e2')));
      const app = buildApp({ userID: 1 });
      const res = await request(app).get('/utilisateur/userAccueil/descriptifOffre/7');
      expect(res.status).toBe(500);
      expect(res.text).toBe('e2');
    });

    it('404 si offre introuvable', async () => {
      utilisateurModel.verificationCandidature.mockImplementation((u,cb) => cb(null, []));
      utilisateurModel.readofferfromnumero.mockImplementation((n, cb) => cb(null));
      const app = buildApp({ userID: 1 });
      const res = await request(app).get('/utilisateur/userAccueil/descriptifOffre/7');
      expect(res.status).toBe(404);
      expect(res.text).toMatch(/error\|/);
    });

    it('rend la page si tout va bien (déjà candidat)', async () => {
      const fakeOffer = { numero_offre: 7, libelle: 'X' };
      utilisateurModel.verificationCandidature.mockImplementation((u,cb) =>
        cb(null, [{ offre: '7' }])
      );
      utilisateurModel.readofferfromnumero.mockImplementation((n, cb) => cb(fakeOffer));
      const app = buildApp({ userID: 1, isRecruteur: false });
      const res = await request(app).get('/utilisateur/userAccueil/descriptifOffre/7');
      expect(res.status).toBe(200);
      expect(res.text).toMatch(/^utilisateur\/descriptifOffre\|/);
      const locals = JSON.parse(res.text.split('|')[1]);
      expect(locals.title).toBe("Descriptif de l'offre");
      expect(locals.offer).toEqual(fakeOffer);
      expect(locals.isRecruteur).toBe(false);
      expect(locals.alreadyCandidate).toBe(true);
    });
  });

  describe('Routes Utilisateur suite', () => {
  // on réutilise buildApp et les mocks déjà déclarés

  describe('GET /utilisateur/gestionCandidature', () => {
    it('redirige vers /connexion si non authentifié', async () => {
      const app = buildApp({});
      const res = await request(app).get('/utilisateur/gestionCandidature');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('500 si readByUser KO', async () => {
      candidatureModel.readByUser.mockImplementation((uid, cb) => cb(new Error('e1')));
      const app = buildApp({ userID: 7 });
      const res = await request(app).get('/utilisateur/gestionCandidature');
      expect(res.status).toBe(500);
      expect(res.text).toBe('e1');
    });

    it('rend la page si succès', async () => {
      const fakeList = [{ id: 1 }, { id: 2 }];
      candidatureModel.readByUser.mockImplementation((uid, cb) => cb(null, fakeList));
      const app = buildApp({ userID: 7, isRecruteur: false });
      const res = await request(app).get('/utilisateur/gestionCandidature');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Gestion de mes candidatures');
    });
  });

  describe('POST /utilisateur/gestionCandidature/:id/delete', () => {
    beforeEach(() => jest.clearAllMocks());
    it('redirige vers /connexion si non authentifié', async () => {
      const app = buildApp({});
      const res = await request(app).post('/utilisateur/gestionCandidature/3/delete');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('500 si erreur suppression fichier', async () => {
      fichierModel.supprimerByCandidature.mockImplementation((cid, cb) => cb(new Error('ferr')));
      const app = buildApp({ userID: 5 });
      const res = await request(app).post('/utilisateur/gestionCandidature/3/delete');
      expect(res.status).toBe(500);
      expect(res.text).toBe('ferr');
    });

    it('500 si erreur suppression candidature', async () => {
      fichierModel.supprimerByCandidature.mockImplementation((cid, cb) => cb(null));
      candidatureModel.supprimerCandidature.mockImplementation((cid, cb) => cb(new Error('cerr')));
      const app = buildApp({ userID: 5 });
      const res = await request(app).post('/utilisateur/gestionCandidature/3/delete');
      expect(res.status).toBe(500);
      expect(res.text).toBe('cerr');
    });

    it('redirige si succès', async () => {
      fichierModel.supprimerByCandidature.mockImplementation((cid, cb) => cb(null));
      candidatureModel.supprimerCandidature.mockImplementation((cid, cb) => cb(null));
      const spy = jest.spyOn(require('../upload'), 'supprimerDossierCandidature').mockImplementation(()=>{});
      const app = buildApp({ userID: 5 });
      const res = await request(app).post('/utilisateur/gestionCandidature/3/delete');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/utilisateur/gestionCandidature');
      spy.mockRestore();
    });
  });

  describe('GET /utilisateur/devenirRecr', () => {
    it('redirige vers /connexion si non authentifié', async () => {
      const app = buildApp({});
      const res = await request(app).get('/utilisateur/devenirRecr');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('500 si readall KO', async () => {
      organisationModel.readall.mockImplementation(cb => cb(new Error('oerr')));
      const app = buildApp({ userID: 8 });
      const res = await request(app).get('/utilisateur/devenirRecr');
      expect(res.status).toBe(500);
      expect(res.text).toBe('oerr');
    });

    it('rend la page si succès', async () => {
      const fakeOrgs = [{ siren: '123' }];
      organisationModel.readall.mockImplementation(cb => cb(null, fakeOrgs));
      const app = buildApp({ userID: 8, isRecruteur: false });
      const res = await request(app).get('/utilisateur/devenirRecr?foo=bar');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Devenir Recruteur');
    });
  });

  describe('POST /utilisateur/rejoindreOrga', () => {
    beforeEach(() => jest.clearAllMocks());
    it('redirige vers /connexion si non authentifié', async () => {
      const app = buildApp({});
      const res = await request(app).post('/utilisateur/rejoindreOrga').send('organisation_siren=123');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('400 si champs manquants', async () => {
      const app = buildApp({ userID: 9 });
      const res = await request(app).post('/utilisateur/rejoindreOrga').send('');
      expect(res.status).toBe(400);
      expect(res.text).toBe('Données manquantes.');
    });

    it('500 si erreur join', async () => {
      recruteurModel.rejoindre.mockImplementation((u,s,cb) => cb(new Error('rerr')));
      const app = buildApp({ userID: 9 });
      const res = await request(app).post('/utilisateur/rejoindreOrga').send('organisation_siren=999');
      expect(res.status).toBe(500);
      expect(res.text).toBe('rerr');
    });

    it('redirige si succès', async () => {
      recruteurModel.rejoindre.mockImplementation((u,s,cb) => cb(null));
      const app = buildApp({ userID: 9, isRecruteur: false, session: {} });
      const res = await request(app).post('/utilisateur/rejoindreOrga').send('organisation_siren=999');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/recruteur/recrAccueil');
    });
  });

  describe('POST /utilisateur/creerOrga', () => {
    beforeEach(() => jest.clearAllMocks());
    it('400 si champs manquants', async () => {
      const app = buildApp({ userID: 10 });
      const res = await request(app).post('/utilisateur/creerOrga').send('nom=&siren=&siege_social=&type=');
      expect(res.status).toBe(400);
      expect(res.text).toContain('Tous les champs sont obligatoires.');
    });

    it('409 si orga déjà existe', async () => {
      const err = new Error('Orga déjà enregistré');
      organisationModel.insererOrga.mockImplementation((data, cb) => cb(err));
      const app = buildApp({ userID: 10 });
      const res = await request(app)
        .post('/utilisateur/creerOrga')
        .send('nom=X&siren=111&siege_social=Y&type=T');
      expect(res.status).toBe(409);
      expect(res.text).toContain('déjà enregistré');
    });

    it('500 si autre erreur', async () => {
      organisationModel.insererOrga.mockImplementation((d,cb) => cb(new Error('oerr2')));
      const app = buildApp({ userID: 10 });
      const res = await request(app)
        .post('/utilisateur/creerOrga')
        .send('nom=X&siren=111&siege_social=Y&type=T');
      expect(res.status).toBe(500);
      expect(res.text).toBe('oerr2');
    });

    it('redirige si succès', async () => {
      organisationModel.insererOrga.mockImplementation((d,cb) => cb(null));
      const app = buildApp({ userID: 10 });
      const res = await request(app)
        .post('/utilisateur/creerOrga')
        .send('nom=X&siren=111&siege_social=Y&type=T');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/utilisateur/devenirRecr?created=1');
    });
  });

  describe('GET /utilisateur/userAccueil/formCandidature/:numero', () => {
    it('redirige vers /connexion si non authentifié', async () => {
      const app = buildApp({});
      const res = await request(app).get('/utilisateur/userAccueil/formCandidature/5');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/connexion');
    });

    it('next() si offre introuvable', async () => {
      utilisateurModel.readofferfromnumero.mockImplementation((n, cb) => cb(null));
      const app = buildApp({ userID: 11 });
      // on stub next pour renvoyer 404
      app.use((req,res,next)=>{next();});
      const res = await request(app).get('/utilisateur/userAccueil/formCandidature/5');
      expect(res.status).toBe(404);
    });

    it('rend le formulaire si offre trouvée', async () => {
      const fakeOffre = { numero_offre: 5, titre: 'X' };
      utilisateurModel.readofferfromnumero.mockImplementation((n, cb) => cb(fakeOffre));
      const app = buildApp({ userID: 11, isRecruteur: false });
      const res = await request(app).get('/utilisateur/userAccueil/formCandidature/5');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Candidater');
    });
  });
});

describe('GET /utilisateur/modifCandidature/:id', () => {
  beforeEach(() => jest.clearAllMocks());

  it('redirige vers /connexion si non authentifié', async () => {
    const app = buildApp();
    const res = await request(app).get('/utilisateur/modifCandidature/7');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/connexion');
  });

  it('500 si readById KO', async () => {
    candidatureModel.readById.mockImplementation((id, cb) => cb(new Error('e1')));
    const app = buildApp({ userID: 1 });
    const res = await request(app).get('/utilisateur/modifCandidature/7');
    expect(res.status).toBe(500);
    expect(res.text).toBe('e1');
  });

  it('404 si candidature introuvable', async () => {
    candidatureModel.readById.mockImplementation((id, cb) => cb(null, null));
    const app = buildApp({ userID: 1 });
    const res = await request(app).get('/utilisateur/modifCandidature/7');
    expect(res.status).toBe(404);
    expect(res.text).toMatch(/Candidature introuvable/);
  });

  it('404 si offre associée introuvable', async () => {
    // première étape OK
    const fakeCand = { id: 7, numero_offre: 8 };
    candidatureModel.readById.mockImplementation((id, cb) => cb(null, fakeCand));
    // offre manquante
    utilisateurModel.readofferfromnumero.mockImplementation((num, cb) => cb(null));
    const app = buildApp({ userID: 1 });
    const res = await request(app).get('/utilisateur/modifCandidature/7');
    expect(res.status).toBe(404);
    expect(res.text).toMatch(/Offre associée introuvable/);
  });

  it('500 si readFiles KO', async () => {
    const fakeCand = { id: 7, numero_offre: 8 };
    candidatureModel.readById.mockImplementation((id, cb) => cb(null, fakeCand));
    utilisateurModel.readofferfromnumero.mockImplementation((num, cb) => cb({ numero_offre: 8 }));
    candidatureModel.readFiles.mockImplementation((id, cb) => cb(new Error('e2')));
    const app = buildApp({ userID: 1 });
    const res = await request(app).get('/utilisateur/modifCandidature/7');
    expect(res.status).toBe(500);
    expect(res.text).toBe('e2');
  });

  it('rend le formulaire si tout va bien', async () => {
    const fakeCand  = { id: 7, numero_offre: 8 };
    const fakeOffre = { numero_offre: 8, intitule_poste: 'X' };
    const fakeFiles = [{ id: 1, nom_fichier: 'f.pdf' }];

    candidatureModel.readById.mockImplementation((id, cb) => cb(null, fakeCand));
    utilisateurModel.readofferfromnumero.mockImplementation((num, cb) => cb(fakeOffre));
    candidatureModel.readFiles.mockImplementation((id, cb) => cb(null, fakeFiles));

    const app = buildApp({ userID: 1, isRecruteur: false });
    const res = await request(app).get('/utilisateur/modifCandidature/7');
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/^utilisateur\/formCandidature\|/);
    const locals = JSON.parse(res.text.split('|')[1]);
    expect(locals.title).toBe('Compléter candidature');
    expect(locals.mode).toBe('update');
    expect(locals.offre).toEqual(fakeOffre);
    expect(locals.cand).toEqual(fakeCand);
    expect(locals.files).toEqual(fakeFiles);
    expect(locals.isRecruteur).toBe(false);
  });
});

describe('GET /utilisateur/monProfil', () => {
  it('redirige vers /connexion si non authentifié', async () => {
    const app = buildApp();
    const res = await request(app).get('/utilisateur/monProfil');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/connexion');
  });

  it('500 si erreur readFromId utilisateur', async () => {
    utilisateurModel.readFromId.mockImplementation((id, cb) => cb(new Error('uErr')));
    const app = buildApp({ userID: 7 });
    const res = await request(app).get('/utilisateur/monProfil');
    expect(res.status).toBe(500);
    expect(res.text).toBe('uErr');
  });

  it('404 si utilisateur introuvable', async () => {
    utilisateurModel.readFromId.mockImplementation((id, cb) => cb(null, null));
    const app = buildApp({ userID: 7 });
    const res = await request(app).get('/utilisateur/monProfil');
    expect(res.status).toBe(404);
    expect(res.text).toBe('Utilisateur introuvable.');
  });

  it('500 si erreur readFromId recruteur', async () => {
    const fakeUser = { id: 7, nom: 'X' };
    utilisateurModel.readFromId.mockImplementation((id, cb) => cb(null, fakeUser));
    recruteurModel.readFromId.mockImplementation((id, cb) => cb(new Error('rErr')));
    const app = buildApp({ userID: 7 });
    const res = await request(app).get('/utilisateur/monProfil');
    expect(res.status).toBe(500);
    expect(res.text).toBe('rErr');
  });

  it('rend la page si tout va bien et utilisateur non recruteur', async () => {
    const fakeUser = { id: 7, nom: 'X' };
    utilisateurModel.readFromId.mockImplementation((id, cb) => cb(null, fakeUser));
    recruteurModel.readFromId.mockImplementation((id, cb) => cb(null, null));
    const app = buildApp({ userID: 7, isRecruteur: false });
    const res = await request(app).get('/utilisateur/monProfil');
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/^utilisateur\/monProfil\|/);
    const locals = JSON.parse(res.text.split('|')[1]);
    expect(locals.title).toBe('Mon profil');
    expect(locals.user).toEqual(fakeUser);
    expect(locals.isRecruteur).toBe(false);
    expect(locals.organisation_siren).toBeNull();
    expect(locals.organisation_nom).toBeNull();
    expect(locals.recr).toBeNull();
  });

  it('rend la page si tout va bien et utilisateur recruteur', async () => {
    const fakeUser = { id: 8, nom: 'Y' };
    const fakeRec  = { utilisateur: 8, organisation_siren: '123', organisation_nom: 'OrgX' };
    utilisateurModel.readFromId.mockImplementation((id, cb) => cb(null, fakeUser));
    recruteurModel.readFromId.mockImplementation((id, cb) => cb(null, fakeRec));
    const app = buildApp({ userID: 8, isRecruteur: true });
    const res = await request(app).get('/utilisateur/monProfil');
    expect(res.status).toBe(200);
    const locals = JSON.parse(res.text.split('|')[1]);
    expect(locals.isRecruteur).toBe(true);
    expect(locals.organisation_siren).toBe('123');
    expect(locals.organisation_nom).toBe('OrgX');
    expect(locals.recr).toEqual(fakeRec);
  });
});

describe('POST /utilisateur/monProfil', () => {
  beforeEach(() => jest.clearAllMocks());

  it('redirige vers /connexion si non authentifié', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/utilisateur/monProfil')
      .send('nom=A&mail=a@b.com&telephone=123');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/connexion');
  });

  it('500 si erreur update utilisateur', async () => {
    utilisateurModel.update.mockImplementation((id,n,m,t,cb) => cb(new Error('upErr')));
    const app = buildApp({ userID: 9 });
    const res = await request(app)
      .post('/utilisateur/monProfil')
      .send('nom=A&mail=a@b.com&telephone=123');
    expect(res.status).toBe(500);
    expect(res.text).toBe('upErr');
  });

  it('redirige si mise à jour OK sans action quit', async () => {
    utilisateurModel.update.mockImplementation((id,n,m,t,cb) => cb(null));
    const app = buildApp({ userID: 9 });
    const res = await request(app)
      .post('/utilisateur/monProfil')
      .send('nom=A&mail=a@b.com&telephone=123');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/utilisateur/monProfil');
  });

  it('500 si refuserRecruteur KO après action quit', async () => {
    utilisateurModel.update.mockImplementation((id,n,m,t,cb) => cb(null));
    recruteurModel.refuserRecruteur.mockImplementation((id,cb) => cb(new Error('rqErr')));
    const app = buildApp({ userID: 10, isRecruteur: true });
    const res = await request(app)
      .post('/utilisateur/monProfil')
      .send('nom=A&mail=a@b.com&telephone=123&action=quit');
    expect(res.status).toBe(500);
    expect(res.text).toBe('rqErr');
  });

  it('redirige et met à jour session si action quit OK', async () => {
    utilisateurModel.update.mockImplementation((id,n,m,t,cb) => cb(null));
    recruteurModel.refuserRecruteur.mockImplementation((id,cb) => cb(null));
    const app = buildApp({ userID: 10, isRecruteur: true });
    const res = await request(app)
      .post('/utilisateur/monProfil')
      .send('nom=A&mail=a@b.com&telephone=123&action=quit');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/utilisateur/monProfil');
  });
});



});


