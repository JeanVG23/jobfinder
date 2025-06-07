const authModel = require('../model/authentification');
const db = require('../model/connexion');

jest.mock('../model/connexion', () => ({
  query: jest.fn(),
}));

describe('authModel', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('isAdmin', () => {
    it('should return true when an admin record exists', (done) => {
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/FROM Administrateur/);
        expect(params).toEqual([42]);
        cb(null, [{ id: 42, mail: 'admin@example.com' }]);
      });

      authModel.isAdmin(42, (err, isAdmin) => {
        expect(err).toBeNull();
        expect(isAdmin).toBe(true);
        done();
      });
    });

    it('should return false when no admin record is found', (done) => {
      db.query.mockImplementation((sql, params, cb) => {
        cb(null, []);
      });

      authModel.isAdmin(99, (err, isAdmin) => {
        expect(err).toBeNull();
        expect(isAdmin).toBe(false);
        done();
      });
    });

    it('should propagate database errors', (done) => {
      const dbError = new Error('DB failure');
      db.query.mockImplementation((sql, params, cb) => {
        cb(dbError, null);
      });

      authModel.isAdmin(1, (err, isAdmin) => {
        expect(err).toBe(dbError);
        expect(isAdmin).toBe(false);
        done();
      });
    });
  });

  describe('isRecruteur', () => {
    it('should return true when a valid recruteur exists', (done) => {
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/FROM Recruteur/);
        expect(params).toEqual([7]);
        cb(null, [{ id: 7, mail: 'rec@example.com' }]);
      });

      authModel.isRecruteur(7, (err, isRec) => {
        expect(err).toBeNull();
        expect(isRec).toBe(true);
        done();
      });
    });

    it('should return false when no valid recruteur is found', (done) => {
      db.query.mockImplementation((sql, params, cb) => {
        cb(null, []);
      });

      authModel.isRecruteur(123, (err, isRec) => {
        expect(err).toBeNull();
        expect(isRec).toBe(false);
        done();
      });
    });

    it('should propagate database errors', (done) => {
      const dbError = new Error('Connection failed');
      db.query.mockImplementation((sql, params, cb) => {
        cb(dbError, null);
      });

      authModel.isRecruteur(5, (err, isRec) => {
        expect(err).toBe(dbError);
        expect(isRec).toBe(false);
        done();
      });
    });
  });
});
