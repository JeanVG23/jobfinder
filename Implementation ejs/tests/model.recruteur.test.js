// tests/recruteur.test.js
jest.mock('../model/connexion.js');
const db = require('../model/connexion.js');
const recruteur = require('../model/recruteur.js');

describe('Modèle Recruteur', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('readall', () => {
    it('doit appeler db.query et renvoyer les résultats', done => {
      const fakeRows = [
        { id: 1, organisation_siren: '123', organisation_nom: 'Org1', nom: 'Dupont', mail: 'dupont@example.com', status: 'en_attente' }
      ];
      db.query.mockImplementation((sql, cb) => {
        expect(sql).toMatch(/FROM\s+Recruteur\s+r/i);
        expect(sql).toMatch(/JOIN\s+Organisation\s+o/i);
        expect(sql).toMatch(/JOIN\s+Utilisateur\s+u/i);
        cb(null, fakeRows);
      });

      recruteur.readall((err, rows) => {
        expect(err).toBeNull();
        expect(rows).toBe(fakeRows);
        done();
      });
    });
    it("doit propager l'erreur si db.query échoue", done => {
      const fakeError = new Error('query failed');
      db.query.mockImplementation((sql, cb) => cb(fakeError));
      recruteur.readall((err, rows) => {
        expect(err).toBe(fakeError);
        expect(rows).toBeUndefined();
        done();
      });
    });
  });

  describe('readFromId', () => {
    it('doit appeler db.query et renvoyer le premier résultat', done => {
      const fakeRows = [
        { id: 42, organisation_siren: '321', organisation_nom: 'Org42', siege_social: 'Adr', organisation_type: 'SARL', nom: 'Martin', mail: 'martin@example.com', telephone: '0102030405', status: 'validé' }
      ];
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/WHERE\s+r\.id\s*=\s*\?/i);
        expect(params).toEqual([42]);
        cb(null, fakeRows);
      });

      recruteur.readFromId(42, (err, rec) => {
        expect(err).toBeNull();
        expect(rec).toBe(fakeRows[0]);
        done();
      });
    });

    it('doit renvoyer null si aucun résultat', done => {
      db.query.mockImplementation((sql, params, cb) => cb(null, []));
      recruteur.readFromId(99, (err, rec) => {
        expect(err).toBeNull();
        expect(rec).toBeNull();
        done();
      });
    });

    it('doit propager l’erreur si db.query échoue', done => {
      const fakeError = new Error('query failed');
      db.query.mockImplementation((sql, params, cb) => cb(fakeError));
      recruteur.readFromId(99, (err, rec) => {
        expect(err).toBe(fakeError);
        expect(rec).toBeUndefined();
        done();
      });
    });
  });

  describe('rejoindre', () => {
    it('doit insérer puis mettre à jour le statut', done => {
      const userId = 5, siren = '123456789';
      // première query INSERT IGNORE
      db.query
        .mockImplementationOnce((sql, params, cb) => {
          expect(sql).toMatch(/INSERT IGNORE INTO Recruteur/);
          expect(params).toEqual([userId, siren]);
          cb(null);
        })
        // deuxième query UPDATE Utilisateur
        .mockImplementationOnce((sql, params, cb) => {
          expect(sql).toMatch(/UPDATE Utilisateur SET statut = 2/);
          expect(params).toEqual([userId]);
          cb(null, { affectedRows: 1 });
        });

      recruteur.rejoindre(userId, siren, (err, res) => {
        expect(err).toBeNull();
        expect(res).toEqual({ affectedRows: 1 });
        done();
      });
    });

    it('doit propager l’erreur du premier INSERT', done => {
      const err1 = new Error('insert fail');
      db.query.mockImplementationOnce((sql, params, cb) => cb(err1));
      recruteur.rejoindre(1, 'SIREN', (err, res) => {
        expect(err).toBe(err1);
        expect(res).toBeUndefined();
        done();
      });
    });

    it('doit propager l’erreur du UPDATE', done => {
      db.query
        .mockImplementationOnce((sql, params, cb) => cb(null))
        .mockImplementationOnce((sql, params, cb) => cb(new Error('update fail')));
      recruteur.rejoindre(2, 'SIREN2', (err, res) => {
        expect(err).toBeInstanceOf(Error);
        expect(err.message).toBe('update fail');
        expect(res).toBeUndefined();
        done();
      });
    });
  });

  describe('supprimerRecruteur', () => {
    it('doit appeler db.query avec DELETE et renvoyer le résultat', done => {
      const fakeRes = { affectedRows: 1 };
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/DELETE FROM Recruteur WHERE id = \?/);
        expect(params).toEqual([10]);
        cb(null, fakeRes);
      });

      recruteur.supprimerRecruteur(10, (err, res) => {
        expect(err).toBeNull();
        expect(res).toBe(fakeRes);
        done();
      });
    });

    it('doit propager l’erreur', done => {
      const fakeErr = new Error('del fail');
      db.query.mockImplementation((sql, params, cb) => cb(fakeErr));
      recruteur.supprimerRecruteur(11, (err, res) => {
        expect(err).toBe(fakeErr);
        expect(res).toBeUndefined();
        done();
      });
    });
  });

  describe('updateOrganisation', () => {
    it('doit appeler db.query avec UPDATE et renvoyer le résultat', done => {
      const fakeRes = { affectedRows: 2 };
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/UPDATE Recruteur/);
        expect(params).toEqual(['NEW_SIREN', 20]);
        cb(null, fakeRes);
      });

      recruteur.updateOrganisation(20, 'NEW_SIREN', (err, res) => {
        expect(err).toBeNull();
        expect(res).toBe(fakeRes);
        done();
      });
    });

    it('doit propager l’erreur', done => {
      const fakeErr = new Error('upd fail');
      db.query.mockImplementation((sql, params, cb) => cb(fakeErr));
      recruteur.updateOrganisation(21, 'SIREN', (err, res) => {
        expect(err).toBe(fakeErr);
        expect(res).toBeUndefined();
        done();
      });
    });
  });

  describe('validerRecruteur', () => {
    it('doit mettre le status à validé', done => {
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/SET status = 'validé'/);
        expect(params).toEqual([30]);
        cb(null, { changedRows: 1 });
      });

      recruteur.validerRecruteur(30, (err, res) => {
        expect(err).toBeNull();
        expect(res).toEqual({ changedRows: 1 });
        done();
      });
    });

    it('doit propager l’erreur', done => {
      const fakeErr = new Error('val fail');
      db.query.mockImplementation((sql, params, cb) => cb(fakeErr));
      recruteur.validerRecruteur(31, (err, res) => {
        expect(err).toBe(fakeErr);
        expect(res).toBeUndefined();
        done();
      });
    });
  });

  describe('refuserRecruteur', () => {
    it('doit mettre le status à refusé', done => {
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/SET status = 'refusé'/);
        expect(params).toEqual([40]);
        cb(null, { changedRows: 2 });
      });

      recruteur.refuserRecruteur(40, (err, res) => {
        expect(err).toBeNull();
        expect(res).toEqual({ changedRows: 2 });
        done();
      });
    });

    it('doit propager l’erreur', done => {
      const fakeErr = new Error('ref fail');
      db.query.mockImplementation((sql, params, cb) => cb(fakeErr));
      recruteur.refuserRecruteur(41, (err, res) => {
        expect(err).toBe(fakeErr);
        expect(res).toBeUndefined();
        done();
      });
    });
  });
});
