// test/model.administrateur.test.js
jest.mock('../model/connexion.js');
const db = require('../model/connexion.js');
const adminModel = require('../model/administrateur.js');

describe('administrateur.readall', () => {
    it('doit appeler db.query avec le bon SQL et renvoyer les résultats', done => {
      const fakeRows = [{ id: 1 }, { id: 2 }];
      // on simule un appel db.query(sql, cb) avec no error et nos fakeRows
      db.query.mockImplementation((sql, cb) => cb(null, fakeRows));
  
      adminModel.readall(result => {
        expect(db.query).toHaveBeenCalledWith(
          "SELECT * FROM administrateur",
          expect.any(Function)
        );
        expect(result).toEqual(fakeRows);
        done();
      });
    });
  
    it('doit lever une erreur si db.query renvoie une erreur', () => {
      const fakeError = new Error('boom');
      db.query.mockImplementation((sql, cb) => cb(fakeError, null));
  
      expect(() => {
        adminModel.readall(() => {});
      }).toThrow('boom');
    });
  });

describe('administrateur.insert', () => {
    it('doit appeler db.query avec le bon SQL et les bons paramètres, puis renvoyer le résultat', done => {
      const fakeResult = { insertId: 42 };
      db.query.mockImplementation((sql, params, cb) => {
        // on vérifie le SQL et les params
        expect(sql).toBe("INSERT INTO administrateur (id) VALUES (?)");
        expect(params).toEqual([123]);
        cb(null, fakeResult);
      });
  
      adminModel.insert(123, result => {
        expect(result).toBe(fakeResult);
        done();
      });
    });
  
    it('doit lever une erreur si db.query renvoie une erreur', () => {
      const fakeError = new Error('insert failed');
      db.query.mockImplementation((sql, params, cb) => cb(fakeError, null));
  
      expect(() => {
        adminModel.insert(123, () => {});
      }).toThrow('insert failed');
    });
  });
  
  