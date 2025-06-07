jest.mock('../model/connexion.js');
const db = require('../model/connexion.js');
const fichier = require('../model/fichier.js');

describe('Modèle fichier', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('insererFichier', () => {
    it('doit appeler db.query avec le bon SQL et les bons paramètres, puis renvoyer le résultat', done => {
      const payload = { candidature: 10, nom_fichier: 'document.pdf' };
      const fakeResult = { insertId: 123 };

      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toBe(
          'INSERT INTO Fichier (candidature, nom_fichier) VALUES (?, ?)'
        );
        expect(params).toEqual([payload.candidature, payload.nom_fichier]);
        cb(null, fakeResult);
      });

      fichier.insererFichier(payload, (err, result) => {
        expect(err).toBeNull();
        expect(result).toBe(fakeResult);
        done();
      });
    });

    it('doit remonter l’erreur si db.query échoue', done => {
      const payload = { candidature: 5, nom_fichier: 'file.txt' };
      const fakeError = new Error('insert error');

      db.query.mockImplementation((sql, params, cb) => {
        cb(fakeError);
      });

      fichier.insererFichier(payload, (err, result) => {
        expect(err).toBe(fakeError);
        expect(result).toBeUndefined();
        done();
      });
    });
  });

  describe('readByCandidature', () => {
    it('doit appeler db.query avec le bon SQL et renvoyer les résultats', done => {
      const fakeResults = [{ id: 1 }, { id: 2 }];
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/WHERE\s+candidature\s*=\s*\?/i);
        expect(params).toEqual([42]);
        cb(null, fakeResults);
      });

      fichier.readByCandidature(42, (err, results) => {
        expect(err).toBeNull();
        expect(results).toBe(fakeResults);
        done();
      });
    });

    it('doit renvoyer l’erreur si db.query échoue', done => {
      const fakeError = new Error('db error');
      db.query.mockImplementation((sql, params, cb) => {
        cb(fakeError);
      });

      fichier.readByCandidature(7, (err, results) => {
        expect(err).toBe(fakeError);
        expect(results).toBeUndefined();
        done();
      });
    });
  });

  describe('supprimerByCandidature', () => {
    it('doit appeler db.query avec le bon SQL et renvoyer le résultat', done => {
      const fakeRes = { affectedRows: 1 };
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toBe(
          'DELETE FROM Fichier WHERE candidature = ?'
        );
        expect(params).toEqual([99]);
        cb(null, fakeRes);
      });

      fichier.supprimerByCandidature(99, (err, result) => {
        expect(err).toBeNull();
        expect(result).toBe(fakeRes);
        done();
      });
    });

    it('doit remonter l’erreur si la suppression échoue', done => {
      const fakeError = new Error('delete error');
      db.query.mockImplementation((sql, params, cb) => {
        cb(fakeError);
      });

      fichier.supprimerByCandidature(7, (err, result) => {
        expect(err).toBe(fakeError);
        expect(result).toBeUndefined();
        done();
      });
    });
  });
});
