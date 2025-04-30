// tests/recruteur.test.js
jest.mock('../model/connexion.js');
const db = require('../model/connexion.js');
const recruteur = require('../model/recruteur.js');

describe('recruteur.readall', () => {
  it('doit appeler db.query avec le bon SQL et renvoyer les résultats', done => {
    const fakeRows = [
      { id: 1, organisation: 'Org1', nom: 'Dupont', mail: 'dupont@example.com' },
      { id: 2, organisation: 'Org2', nom: 'Durand', mail: 'durand@example.com' }
    ];

    db.query.mockImplementation((sql, cb) => {
      // on vérifie que la requête porte bien sur la table Recruteur et joint Utilisateur
      expect(sql).toMatch(/FROM\s+Recruteur\s+r/i);
      expect(sql).toMatch(/JOIN\s+Utilisateur\s+u/i);
      cb(null, fakeRows);
    });

    recruteur.readall(rows => {
      expect(rows).toBe(fakeRows);
      done();
    });
  });

  it('doit lever une erreur si db.query renvoie une erreur', () => {
    const fakeError = new Error('erreur connexion');
    db.query.mockImplementation((sql, cb) => {
      cb(fakeError);
    });
    expect(() => {
      recruteur.readall(() => {});
    }).toThrow('erreur connexion');
  });
});

describe('recruteur.readFromId', () => {
  it('doit appeler db.query avec le bon SQL et renvoyer le premier résultat', done => {
    const fakeRows = [
      { id: 42, organisation: 'Org42', nom: 'Martin', mail: 'martin@example.com' }
    ];
    db.query.mockImplementation((sql, params, cb) => {
      // on vérifie que le placeholder et le paramètre sont corrects
      expect(sql).toMatch(/ON\s+r\.id\s*=\s*\?/i);
      expect(params).toEqual([42]);
      cb(null, fakeRows);
    });

    recruteur.readFromId(42, result => {
      expect(result).toBe(fakeRows[0]);
      done();
    });
  });

  it('doit renvoyer undefined si aucun résultat n’est retourné', done => {
    db.query.mockImplementation((sql, params, cb) => {
      cb(null, []); // pas de ligne
    });

    recruteur.readFromId(99, result => {
      expect(result).toBeUndefined();
      done();
    });
  });

  it('doit lever une erreur si db.query renvoie une erreur', () => {
    const fakeError = new Error('query fail');
    db.query.mockImplementation((sql, params, cb) => {
      cb(fakeError);
    });

    expect(() => {
      recruteur.readFromId(7, () => {});
    }).toThrow('query fail');
  });
});
