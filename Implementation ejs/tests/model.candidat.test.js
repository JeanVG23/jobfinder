// tests/candidat.test.js
jest.mock('../model/connexion.js');
const db = require('../model/connexion.js');
const candidat = require('../model/candidat.js');

describe('candidat.readByOffre', () => {
  it('doit appeler db.query avec le bon SQL et renvoyer les résultats', done => {
    const fakeResults = [{ id: 1 }, { id: 2 }];
    db.query.mockImplementation((sql, params, cb) => {
      // On vérifie que la requête contient la clause WHERE c.offre = ?
      expect(sql).toMatch(/WHERE\s+c\.offre\s*=\s*\?/);
      expect(params).toEqual([42]);
      cb(null, fakeResults);
    });

    candidat.readByOffre(42, (err, results) => {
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

    candidat.readByOffre(7, (err, results) => {
      expect(err).toBe(fakeError);
      expect(results).toBeUndefined();
      done();
    });
  });
});

describe('candidat.readByUserOffre', () => {
  it('doit appeler db.query avec le bon SQL et renvoyer le premier résultat', done => {
    const fakeRows = [{ id: 10, date_candidature: '2020-01-01' }];
    db.query.mockImplementation((sql, params, cb) => {
      // Vérifie que l'alias date AS date_candidature est présent
      expect(sql).toMatch(/SELECT\s+id,\s+date\s+AS\s+date_candidature/);
      expect(params).toEqual([5, 8]);
      cb(null, fakeRows);
    });

    candidat.readByUserOffre(5, 8, (err, result) => {
      expect(err).toBeNull();
      expect(result).toEqual(fakeRows[0]);
      done();
    });
  });

  it('doit renvoyer null si aucune ligne n’est trouvée', done => {
    db.query.mockImplementation((sql, params, cb) => {
      cb(null, []);
    });

    candidat.readByUserOffre(1, 2, (err, result) => {
      expect(err).toBeNull();
      expect(result).toBeNull();
      done();
    });
  });

  it('doit renvoyer l’erreur si db.query échoue', done => {
    const fakeError = new Error('query fail');
    db.query.mockImplementation((sql, params, cb) => {
      cb(fakeError);
    });

    candidat.readByUserOffre(1, 2, (err, result) => {
      expect(err).toBe(fakeError);
      expect(result).toBeUndefined();
      done();
    });
  });
});
