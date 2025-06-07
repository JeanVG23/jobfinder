// tests/organisation.test.js
jest.mock('../model/connexion.js');
const db = require('../model/connexion.js');
const orgModel = require('../model/organisation.js');

describe('Modèle Organisation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('readall', () => {
    it('doit appeler db.query et renvoyer les résultats', done => {
      const fakeRows = [
        { siren: '123', nom: 'Org1', siege_social: 'Adr1', type: 'T1', verification: true }
      ];
      db.query.mockImplementation((sql, cb) => {
        expect(sql).toMatch(/SELECT\s+o\.siren\s+as\s+siren/);
        cb(null, fakeRows);
      });

      orgModel.readall((err, rows) => {
        expect(err).toBeNull();
        expect(rows).toBe(fakeRows);
        done();
      });
    });

    it("doit propager l'erreur si db.query échoue", done => {
      const fakeError = new Error('query failed');
      db.query.mockImplementation((sql, cb) => cb(fakeError));
      orgModel.readall((err, rows) => {
        expect(err).toBe(fakeError);
        expect(rows).toBeUndefined();
        done();
      });
    });
  });

  describe('readFromSiren', () => {
    it('doit appeler db.query et renvoyer le premier résultat', done => {
      const fakeRows = [
        { siren: '456', nom: 'Org2', siege_social: 'Adr2', type: 'T2', verification: false }
      ];
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/WHERE\s+o\.siren\s*=\s*\?/i);
        expect(params).toEqual([456]);
        cb(null, fakeRows);
      });

      orgModel.readFromSiren(456, result => {
        expect(result).toBe(fakeRows[0]);
        done();
      });
    });

    it('doit renvoyer undefined si aucun résultat', done => {
      db.query.mockImplementation((sql, params, cb) => {
        cb(null, []);
      });

      orgModel.readFromSiren(111, result => {
        expect(result).toBeUndefined();
        done();
      });
    });

    it('doit lever une erreur si db.query échoue', () => {
      const fakeError = new Error('query error');
      db.query.mockImplementation((sql, params, cb) => {
        cb(fakeError);
      });
      expect(() => {
        orgModel.readFromSiren(789, () => {});
      }).toThrow('query error');
    });
  });

  describe('insererOrga', () => {
    const data = {
      siren: '999999999',
      nom: 'Nouvelle',
      siege_social: 'Paris',
      type: 'Assoc'
    };

    it('propage l’erreur du premier INSERT IGNORE', done => {
      const firstErr = new Error('type fail');
      db.query.mockImplementationOnce((sql, params, cb) => {
        expect(sql).toMatch(/INSERT IGNORE INTO Type/);
        cb(firstErr);
      });

      orgModel.insererOrga(data, (err, res) => {
        expect(err).toBe(firstErr);
        expect(res).toBeUndefined();
        done();
      });
    });

    it('propage l’erreur autre que ER_DUP_ENTRY du second INSERT', done => {
      const secondErr = new Error('insert org fail');
      db.query
        .mockImplementationOnce((sql, params, cb) => cb(null))  // premier INSERT IGNORE
        .mockImplementationOnce((sql, params, cb) => {
          expect(sql).toMatch(/INSERT INTO Organisation/);
          cb(secondErr);
        });

      orgModel.insererOrga(data, (err, res) => {
        expect(err).toBe(secondErr);
        expect(res).toBeUndefined();
        done();
      });
    });

    it('signale un doublon si ER_DUP_ENTRY', done => {
      const dupErr = { code: 'ER_DUP_ENTRY' };
      db.query
        .mockImplementationOnce((sql, params, cb) => cb(null))
        .mockImplementationOnce((sql, params, cb) => cb(dupErr));

      orgModel.insererOrga(data, (err, res) => {
        expect(err).toBeInstanceOf(Error);
        expect(err.message).toBe('Ce numéro SIREN est déjà enregistré.');
        expect(res).toBeUndefined();
        done();
      });
    });

    it('renvoie le résultat quand tout réussit', done => {
      const fakeResult = { insertId: 77 };
      db.query
        .mockImplementationOnce((sql, params, cb) => cb(null))
        .mockImplementationOnce((sql, params, cb) => cb(null, fakeResult));

      orgModel.insererOrga(data, (err, result) => {
        expect(err).toBeNull();
        expect(result).toBe(fakeResult);
        done();
      });
    });
  });

  describe('acceptOrga', () => {
    it('met à jour la verification en "validé" et renvoie le résultat', () => {
      const fakeRes = { affectedRows: 1 };
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/UPDATE Organisation/);
        expect(params).toEqual([321]);
        cb(null, fakeRes);
      });
      let out;
      orgModel.acceptOrga(321, result => { out = result; });
      expect(out).toBe(fakeRes);
    });

    it('lance une erreur si db.query échoue', () => {
      const fakeErr = new Error('update fail');
      db.query.mockImplementation((sql, params, cb) => {
        cb(fakeErr);
      });
      expect(() => {
        orgModel.acceptOrga(123, () => {});
      }).toThrow('update fail');
    });
  });

  describe('refusOrga', () => {
    it('met à jour la verification en "non_validé" et renvoie le résultat', () => {
      const fakeRes = { affectedRows: 2 };
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/SET verification = 'non_validé'/);
        expect(params).toEqual([555]);
        cb(null, fakeRes);
      });
      let out;
      orgModel.refusOrga(555, result => { out = result; });
      expect(out).toBe(fakeRes);
    });

    it('lance une erreur si db.query échoue', () => {
      const fakeErr = new Error('refus fail');
      db.query.mockImplementation((sql, params, cb) => {
        cb(fakeErr);
      });
      expect(() => {
        orgModel.refusOrga(999, () => {});
      }).toThrow('refus fail');
    });
  });

  describe('readAllTypes', () => {
    it('doit renvoyer la liste des types', done => {
      const fakeRows = [{ type: 'A' }, { type: 'B' }];
      db.query.mockImplementation((sql, cb) => {
        expect(sql).toBe('SELECT type FROM Type');
        cb(null, fakeRows);
      });
      orgModel.readAllTypes((err, types) => {
        expect(err).toBeNull();
        expect(types).toEqual(['A', 'B']);
        done();
      });
    });

    it('propage l’erreur si db.query échoue', done => {
      const fakeErr = new Error('select fail');
      db.query.mockImplementation((sql, cb) => cb(fakeErr));
      orgModel.readAllTypes((err, types) => {
        expect(err).toBe(fakeErr);
        expect(types).toBeUndefined();
        done();
      });
    });
  });

  describe('updateOrganisationDetails', () => {
    const upd = {
      siren: '321',
      nom: 'NomModif',
      siege_social: 'Lyon',
      type: 'SARL'
    };

    it('met à jour les champs et renvoie le résultat', done => {
      const fakeRes = { affectedRows: 1 };
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/UPDATE Organisation/);
        expect(params).toEqual([
          upd.nom,
          upd.siege_social,
          upd.type,
          upd.siren
        ]);
        cb(null, fakeRes);
      });
      orgModel.updateOrganisationDetails(upd, (err, res) => {
        expect(err).toBeNull();
        expect(res).toBe(fakeRes);
        done();
      });
    });

    it('propage l’erreur si db.query échoue', done => {
      const fakeErr = new Error('update details fail');
      db.query.mockImplementation((sql, params, cb) => cb(fakeErr));
      orgModel.updateOrganisationDetails(upd, (err, res) => {
        expect(err).toBe(fakeErr);
        expect(res).toBeUndefined();
        done();
      });
    });
  });
});
