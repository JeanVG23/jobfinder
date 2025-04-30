// tests/organisation.test.js
jest.mock('../model/connexion.js');
const db = require('../model/connexion.js');
const orgModel = require('../model/organisation.js');

describe('orgModel.readall', () => {
  it('doit appeler db.query avec le bon SQL et renvoyer les résultats', done => {
    const fakeRows = [
      { siren: '123', nom: 'Org1', siege_social: 'Adresse 1', type: 'TypeA', verification: true }
    ];
    db.query.mockImplementation((sql, cb) => {
      // On vérifie que la requête est bien celle attendue
      expect(sql).toMatch(/SELECT\s+o\.siren\s+as\s+siren,([\s\S]*?)FROM\s+Organisation\s+o/);
      cb(null, fakeRows);
    });

    orgModel.readall(rows => {
      expect(rows).toBe(fakeRows);
      done();
    });
  });

  it('doit lever une erreur si db.query échoue', () => {
    const fakeError = new Error('connexion fail');
    db.query.mockImplementation((sql, cb) => {
      cb(fakeError);
    });
    // readall lance l'erreur, on vérifie que ça throwe
    expect(() => {
      orgModel.readall(() => {});
    }).toThrow('connexion fail');
  });
});

describe('orgModel.readFromSiren', () => {
  it('doit appeler db.query avec le bon SQL et renvoyer le premier résultat', done => {
    const fakeRows = [
      { siren: '456', nom: 'Org2', siege_social: 'Adresse 2', type: 'TypeB', verification: false }
    ];
    db.query.mockImplementation((sql, params, cb) => {
      // On vérifie la clause WHERE o.siren = ?
      expect(sql).toMatch(/WHERE\s+o\.siren\s*=\s*\?/i);
      expect(params).toEqual([456]);
      cb(null, fakeRows);
    });

    orgModel.readFromSiren(456, result => {
      expect(result).toBe(fakeRows[0]);
      done();
    });
  });

  it('doit lever une erreur si db.query échoue', () => {
    const fakeError = new Error('query error');
    db.query.mockImplementation((sql, params, cb) => {
      cb(fakeError);
    });
    // readFromSiren lance l'erreur, on vérifie que ça throwe
    expect(() => {
      orgModel.readFromSiren(789, () => {});
    }).toThrow('query error');
  });

  it('doit renvoyer undefined si aucun résultat', done => {
    db.query.mockImplementation((sql, params, cb) => {
      cb(null, []);
    });

    orgModel.readFromSiren(111, result => {
      // result[0] n'existe pas → callback(undefined)
      expect(result).toBeUndefined();
      done();
    });
  });
});
