// tests/offre.test.js
jest.mock('../model/connexion.js');
jest.mock('../model/candidat.js');
jest.mock('../model/fichier.js');

const db = require('../model/connexion.js');
const candidatModel = require('../model/candidat.js');
const fichierModel = require('../model/fichier.js');
const offreModel = require('../model/offre.js');

describe('Modèle offre', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('readFromNumero_FdP', () => {
    it('doit appeler db.query avec le bon SQL et renvoyer le premier résultat', done => {
      const fakeRows = [
        { numero: 123, intitule: 'Dev' },
        { numero: 123, intitule: 'QA' }
      ];
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/WHERE\s+o\.numero\s*=\s*\?/i);
        expect(params).toEqual([123]);
        cb(null, fakeRows);
      });

      offreModel.readFromNumero_FdP(123, (err, result) => {
        expect(err).toBeNull();
        expect(result).toBe(fakeRows[0]);
        done();
      });
    });

    it('doit renvoyer null si aucun résultat', done => {
      db.query.mockImplementation((sql, params, cb) => cb(null, []));
      offreModel.readFromNumero_FdP(555, (err, result) => {
        expect(err).toBeNull();
        expect(result).toBeNull();
        done();
      });
    });

    it('doit renvoyer l’erreur si db.query échoue', done => {
      const fakeError = new Error('db error');
      db.query.mockImplementation((sql, params, cb) => cb(fakeError));
      offreModel.readFromNumero_FdP(999, (err, result) => {
        expect(err).toBe(fakeError);
        expect(result).toBeUndefined();
        done();
      });
    });
  });

  describe('readItems', () => {
    it('doit appeler db.query avec le bon SQL et renvoyer tous les résultats', done => {
      const fakeRows = [
        { numero: 1, intitule: 'Dev' },
        { numero: 2, intitule: 'QA' }
      ];
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/FROM\s+Offre\s+o/i);
        expect(sql).toMatch(/WHERE\s+o\.recruteur\s*=\s*\?/i);
        expect(params).toEqual([7]);
        cb(null, fakeRows);
      });

      offreModel.readItems(7, (err, results) => {
        expect(err).toBeNull();
        expect(results).toBe(fakeRows);
        done();
      });
    });

    it('doit renvoyer l’erreur si db.query échoue', done => {
      const fakeError = new Error('query fail');
      db.query.mockImplementation((sql, params, cb) => cb(fakeError));
      offreModel.readItems(8, (err, results) => {
        expect(err).toBe(fakeError);
        expect(results).toBeUndefined();
        done();
      });
    });
  });

  describe('insererOffre', () => {
    it('doit appeler db.query avec le bon SQL et les bons paramètres', done => {
      const payload = {
        etat: 'ouvert',
        date_validite: '2025-06-01',
        pieces_demandees: 3,
        nombre_pieces_demandees: 2,
        fiche_poste: 5,
        recruteur: 9
      };
      const fakeResult = { insertId: 11 };
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/INSERT INTO Offre/);
        expect(params).toEqual([
          payload.etat,
          payload.date_validite,
          payload.pieces_demandees,
          payload.nombre_pieces_demandees,
          payload.fiche_poste,
          payload.recruteur
        ]);
        cb(null, fakeResult);
      });

      offreModel.insererOffre(payload, (err, res) => {
        expect(err).toBeNull();
        expect(res).toBe(fakeResult);
        done();
      });
    });

    it('doit remonter l’erreur si l’insertion échoue', done => {
      const boom = new Error('insert fail');
      db.query.mockImplementation((sql, params, cb) => cb(boom));
      offreModel.insererOffre({}, (err, res) => {
        expect(err).toBe(boom);
        expect(res).toBeUndefined();
        done();
      });
    });
  });

  describe('supprimerOffresByFiche', () => {
    it('doit supprimer les offres par fiche', done => {
      const fakeRes = { affectedRows: 2 };
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toBe('DELETE FROM Offre WHERE fiche_poste = ?');
        expect(params).toEqual([42]);
        cb(null, fakeRes);
      });
      offreModel.supprimerOffresByFiche(42, (err, res) => {
        expect(err).toBeNull();
        expect(res).toBe(fakeRes);
        done();
      });
    });

    it('doit remonter l’erreur si la suppression échoue', done => {
      const fakeError = new Error('delete fail');
      db.query.mockImplementation((sql, params, cb) => cb(fakeError));
      offreModel.supprimerOffresByFiche(1, (err, res) => {
        expect(err).toBe(fakeError);
        expect(res).toBeUndefined();
        done();
      });
    });
  });

  describe('supprimerOffre', () => {
    it('doit supprimer une offre par numéro', done => {
      const fakeRes = { affectedRows: 1 };
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toBe('DELETE FROM Offre WHERE numero = ?');
        expect(params).toEqual([77]);
        cb(null, fakeRes);
      });
      offreModel.supprimerOffre(77, (err, res) => {
        expect(err).toBeNull();
        expect(res).toBe(fakeRes);
        done();
      });
    });

    it('doit remonter l’erreur si la suppression échoue', done => {
      const fakeError = new Error('del error');
      db.query.mockImplementation((sql, params, cb) => cb(fakeError));
      offreModel.supprimerOffre(2, (err, res) => {
        expect(err).toBe(fakeError);
        expect(res).toBeUndefined();
        done();
      });
    });
  });

  describe('getOffresByFiche', () => {
    it('doit retourner les numéros d’offres pour une fiche', done => {
      const fakeRows = [{ numero: 5 }, { numero: 6 }];
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toBe('SELECT numero FROM Offre WHERE fiche_poste = ?');
        expect(params).toEqual([13]);
        cb(null, fakeRows);
      });
      offreModel.getOffresByFiche(13, (err, rows) => {
        expect(err).toBeNull();
        expect(rows).toBe(fakeRows);
        done();
      });
    });

    it('doit remonter l’erreur si db.query échoue', done => {
      const fakeError = new Error('select fail');
      db.query.mockImplementation((sql, params, cb) => cb(fakeError));
      offreModel.getOffresByFiche(3, (err, rows) => {
        expect(err).toBe(fakeError);
        expect(rows).toBeUndefined();
        done();
      });
    });
  });

  describe('modifierOffre', () => {
    it('doit mettre à jour une offre avec les bons paramètres', done => {
      const data = {
        numero: 88,
        date_validite: '2025-07-01',
        nombre_pieces_demandees: 4,
        etat: 'fermé',
        fiche_poste: 8
      };
      const fakeRes = { affectedRows: 1 };
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/UPDATE Offre/);
        expect(params).toEqual([
          data.date_validite,
          data.nombre_pieces_demandees,
          data.etat,
          data.fiche_poste,
          data.numero
        ]);
        cb(null, fakeRes);
      });

      offreModel.modifierOffre(data, (err, res) => {
        expect(err).toBeNull();
        expect(res).toBe(fakeRes);
        done();
      });
    });

    it('doit remonter l’erreur si la mise à jour échoue', done => {
      const boom = new Error('update fail');
      db.query.mockImplementation((sql, params, cb) => cb(boom));
      offreModel.modifierOffre({}, (err, res) => {
        expect(err).toBe(boom);
        expect(res).toBeUndefined();
        done();
      });
    });
  });

  describe('getOffresByRecruteur', () => {
    it('doit retourner les numéros d’offres pour un recruteur', done => {
      const fakeRows = [{ numero: 9 }];
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toBe('SELECT numero FROM Offre WHERE recruteur = ?');
        expect(params).toEqual([21]);
        cb(null, fakeRows);
      });
      offreModel.getOffresByRecruteur(21, (err, rows) => {
        expect(err).toBeNull();
        expect(rows).toBe(fakeRows);
        done();
      });
    });

    it('doit remonter l’erreur si db.query échoue', done => {
      const fakeError = new Error('select fail');
      db.query.mockImplementation((sql, params, cb) => cb(fakeError));
      offreModel.getOffresByRecruteur(2, (err, rows) => {
        expect(err).toBe(fakeError);
        expect(rows).toBeUndefined();
        done();
      });
    });
  });

  describe('supprimerOffresParRecruteur', () => {
    it('ne fait rien si pas d’offres', done => {
      // pas d’offres => getOffresByRecruteur renvoie []
      offreModel.getOffresByRecruteur = jest
        .fn((rid, cb) => cb(null, []));
      const spy = jest.fn();
      offreModel.supprimerOffresParRecruteur(99, spy);
      process.nextTick(() => {
        expect(spy).toHaveBeenCalledWith(null);
        done();
      });
    });

    it('supprime l’offre si pas de candidatures', done => {
      // une offre, mais getCandidaturesByOffre renvoie []
      offreModel.getOffresByRecruteur = jest
        .fn((rid, cb) => cb(null, [{ numero: 100 }]));
      candidatModel.getCandidaturesByOffre = jest
        .fn((num, cb) => cb(null, []));
      offreModel.supprimerOffre = jest
        .fn((num, cb) => cb(null, { affectedRows: 1 }));

      offreModel.supprimerOffresParRecruteur(1, (err) => {
        expect(err).toBeNull();
        expect(candidatModel.getCandidaturesByOffre).toHaveBeenCalledWith(100, expect.any(Function));
        expect(offreModel.supprimerOffre).toHaveBeenCalledWith(100, expect.any(Function));
        done();
      });
    });

    it('supprime fichiers, candidatures et offre pour chaque candidature', done => {
      // une offre avec deux candidatures
      offreModel.getOffresByRecruteur = jest
        .fn((rid, cb) => cb(null, [{ numero: 200 }]));
      const candIds = [{ id: 1 }, { id: 2 }];
      candidatModel.getCandidaturesByOffre = jest
        .fn((num, cb) => cb(null, candIds));
      fichierModel.supprimerByCandidature = jest
        .fn((cid, cb) => cb(null));
      candidatModel.supprimerCandidature = jest
        .fn((cid, cb) => cb(null));
      offreModel.supprimerOffre = jest
        .fn((num, cb) => cb(null));

      offreModel.supprimerOffresParRecruteur(2, (err) => {
        expect(err).toBeNull();
        expect(candidatModel.getCandidaturesByOffre).toHaveBeenCalledWith(200, expect.any(Function));
        expect(fichierModel.supprimerByCandidature).toHaveBeenCalledTimes(2);
        expect(candidatModel.supprimerCandidature).toHaveBeenCalledTimes(2);
        expect(offreModel.supprimerOffre).toHaveBeenCalledWith(200, expect.any(Function));
        done();
      });
    });

    it('remonte l’erreur si getOffresByRecruteur échoue', done => {
      const fakeError = new Error('fetch fail');
      offreModel.getOffresByRecruteur = jest
        .fn((rid, cb) => cb(fakeError));
      offreModel.supprimerOffresParRecruteur(3, (err) => {
        expect(err).toBe(fakeError);
        done();
      });
    });

    it('remonte l’erreur si getCandidaturesByOffre échoue', done => {
      offreModel.getOffresByRecruteur = jest
        .fn((rid, cb) => cb(null, [{ numero: 300 }]));
      const candError = new Error('cand fail');
      candidatModel.getCandidaturesByOffre = jest
        .fn((num, cb) => cb(candError));
      offreModel.supprimerOffresParRecruteur(4, (err) => {
        expect(err).toBe(candError);
        done();
      });
    });

    it('remonte l’erreur si supprimerByCandidature échoue', done => {
      offreModel.getOffresByRecruteur = jest
        .fn((rid, cb) => cb(null, [{ numero: 400 }]));
      candidatModel.getCandidaturesByOffre = jest
        .fn((num, cb) => cb(null, [{ id: 7 }]));
      const fileError = new Error('file fail');
      fichierModel.supprimerByCandidature = jest
        .fn((cid, cb) => cb(fileError));
      offreModel.supprimerOffresParRecruteur(5, (err) => {
        expect(err).toBe(fileError);
        done();
      });
    });

    it('remonte l’erreur si supprimerCandidature échoue', done => {
      offreModel.getOffresByRecruteur = jest
        .fn((rid, cb) => cb(null, [{ numero: 500 }]));
      candidatModel.getCandidaturesByOffre = jest
        .fn((num, cb) => cb(null, [{ id: 8 }]));
      fichierModel.supprimerByCandidature = jest
        .fn((cid, cb) => cb(null));
      const delCandError = new Error('del cand fail');
      candidatModel.supprimerCandidature = jest
        .fn((cid, cb) => cb(delCandError));
      offreModel.supprimerOffresParRecruteur(6, (err) => {
        expect(err).toBe(delCandError);
        done();
      });
    });

    it('remonte l’erreur si supprimerOffre échoue', done => {
      offreModel.getOffresByRecruteur = jest
        .fn((rid, cb) => cb(null, [{ numero: 600 }]));
      candidatModel.getCandidaturesByOffre = jest
        .fn((num, cb) => cb(null, []));
      offreModel.supprimerOffre = jest
        .fn((num, cb) => cb(new Error('offre del fail')));
      offreModel.supprimerOffresParRecruteur(7, (err) => {
        expect(err).toEqual(new Error('offre del fail'));
        done();
      });
    });
  });
});
