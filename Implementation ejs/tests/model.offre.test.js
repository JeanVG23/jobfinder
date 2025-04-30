// tests/offre.test.js
jest.mock('../model/connexion.js');
const db = require('../model/connexion.js');
const offreModel = require('../model/offre.js');

describe('offreModel.readFromNumero_FdP', () => {
  it('doit appeler db.query avec le bon SQL et renvoyer le premier résultat', done => {
    const fakeRows = [
      { numero: 123, date_validite: '2025-05-01', intitule: 'Dev' },
      { numero: 123, date_validite: '2025-05-01', intitule: 'QA' }
    ];
    db.query.mockImplementation((sql, params, cb) => {
      // on vérifie la clause WHERE o.numero = ?
      expect(sql).toMatch(/WHERE\s+o\.numero\s*=\s*\?/i);
      expect(params).toEqual([123]);
      cb(null, fakeRows);
    });

    offreModel.readFromNumero_FdP(123, (err, result) => {
      expect(err).toBeNull();
      // on ne renvoie que le premier élément
      expect(result).toBe(fakeRows[0]);
      done();
    });
  });

  it('doit renvoyer l’erreur si db.query échoue', done => {
    const fakeError = new Error('db error');
    db.query.mockImplementation((sql, params, cb) => {
      cb(fakeError);
    });

    offreModel.readFromNumero_FdP(999, (err, result) => {
      expect(err).toBe(fakeError);
      expect(result).toBeUndefined();
      done();
    });
  });

  it('doit renvoyer null si aucun résultat', done => {
    db.query.mockImplementation((sql, params, cb) => {
      cb(null, []);
    });

    offreModel.readFromNumero_FdP(555, (err, result) => {
      expect(err).toBeNull();
      expect(result).toBeNull();
      done();
    });
  });
});

describe('offreModel.readItems', () => {
  it('doit appeler db.query avec le bon SQL et renvoyer tous les résultats', done => {
    const fakeRows = [
      { numero: 1, intitule: 'Dev' },
      { numero: 2, intitule: 'QA' }
    ];
    db.query.mockImplementation((sql, params, cb) => {
      // on vérifie qu’il n’y a pas de WHERE et que la jointure est bien là
      expect(sql).toMatch(/FROM\s+Offre\s+o/i);
      expect(sql).toMatch(/LEFT\s+JOIN\s+Fiche_poste\s+fp/i);
      expect(params).toEqual([]);
      cb(null, fakeRows);
    });

    offreModel.readItems((err, results) => {
      expect(err).toBeNull();
      expect(results).toBe(fakeRows);
      done();
    });
  });

  it('doit renvoyer l’erreur si db.query échoue', done => {
    const fakeError = new Error('query fail');
    db.query.mockImplementation((sql, params, cb) => {
      cb(fakeError);
    });

    offreModel.readItems((err, results) => {
      expect(err).toBe(fakeError);
      expect(results).toBeUndefined();
      done();
    });
  });
});
