jest.mock('../model/connexion.js');
const db = require('../model/connexion.js');
const fichier = require('../model/fichier.js');

describe('fichier.readByCandidature', () => {
  it('doit appeler db.query avec le bon SQL et renvoyer les résultats', done => {
    const fakeResults = [{ id: 1 }, { id: 2 }];
    db.query.mockImplementation((sql, params, cb) => {
      // On vérifie que la requête contient la clause WHERE candidature = ?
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
