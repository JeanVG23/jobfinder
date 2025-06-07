jest.mock('../model/connexion.js');
const db = require('../model/connexion.js');
const adminModel = require('../model/administrateur.js');

describe('administrateur.readall', () => {
  const expectedSql =
    "SELECT a.id, u.mail FROM Administrateur a JOIN Utilisateur u ON a.id = u.id;";

  it('doit appeler db.query avec le SQL correct et renvoyer les résultats', done => {
    const fakeRows = [{ id: 1, mail: 'a@x' }, { id: 2, mail: 'b@y' }];
    db.query.mockImplementation((sql, cb) => {
      expect(sql).toBe(expectedSql);
      cb(null, fakeRows);
    });

    adminModel.readall((err, result) => {
      expect(err).toBeNull();
      expect(result).toEqual(fakeRows);
      done();
    });
  });

  it('doit renvoyer l’erreur si db.query échoue', done => {
    const fakeError = new Error('boom');
    db.query.mockImplementation((sql, cb) => {
      expect(sql).toBe(expectedSql);
      cb(fakeError);
    });

    adminModel.readall((err, result) => {
      expect(err).toBe(fakeError);
      expect(result).toBeUndefined();
      done();
    });
  });
});

describe('administrateur.insert', () => {
  const expectedSql = "INSERT INTO Administrateur (id) VALUES (?)";

  it('doit appeler db.query avec le bon SQL et les bons params, puis renvoyer le résultat', done => {
    const fakeResult = { insertId: 42 };
    db.query.mockImplementation((sql, params, cb) => {
      expect(sql).toBe(expectedSql);
      expect(params).toEqual([123]);
      cb(null, fakeResult);
    });

    adminModel.insert(123, (err, result) => {
      expect(err).toBeNull();
      expect(result).toBe(fakeResult);
      done();
    });
  });

  it('doit renvoyer l’erreur si db.query échoue', done => {
    const fakeError = new Error('insert failed');
    db.query.mockImplementation((sql, params, cb) => {
      expect(sql).toBe(expectedSql);
      expect(params).toEqual([123]);
      cb(fakeError);
    });

    adminModel.insert(123, (err, result) => {
      expect(err).toBe(fakeError);
      expect(result).toBeUndefined();
      done();
    });
  });
});

describe('administrateur.supprimerAdministrateur', () => {
  const expectedSql = "DELETE FROM Administrateur WHERE id = ?";

  it('doit appeler db.query avec le bon SQL et les bons params, puis renvoyer le résultat', done => {
    const fakeResult = { affectedRows: 1 };
    db.query.mockImplementation((sql, params, cb) => {
      expect(sql).toBe(expectedSql);
      expect(params).toEqual([456]);
      cb(null, fakeResult);
    });

    adminModel.supprimerAdministrateur(456, (err, result) => {
      expect(err).toBeNull();
      expect(result).toEqual(fakeResult);
      done();
    });
  });

  it('doit renvoyer l’erreur si db.query échoue', done => {
    const fakeError = new Error('delete failed');
    db.query.mockImplementation((sql, params, cb) => {
      expect(sql).toBe(expectedSql);
      expect(params).toEqual([456]);
      cb(fakeError);
    });

    adminModel.supprimerAdministrateur(456, (err, result) => {
      expect(err).toBe(fakeError);
      expect(result).toBeUndefined();
      done();
    });
  });
});
