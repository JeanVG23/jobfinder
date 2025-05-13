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

// ------------------------------------------------------------------
// Tests pour candidat.readByUser
// ------------------------------------------------------------------
describe('candidat.readByUser', () => {
  const fakeRows = [
    {
      id: 5,
      intitule: 'Développeur Front‑end',
      responsable: 'Alice',
      date_candidature: '2025-05-01',
    },
  ];

  afterEach(() => jest.resetAllMocks());

  it('appelle db.query avec la bonne requête et renvoie les lignes', (done) => {
    db.query.mockImplementation((sql, params, cb) => {
      // 💡 On normalise le SQL (majuscule, espaces uniques) pour faciliter les tests
      const norm = sql.replace(/\s+/g, ' ').toUpperCase();

      expect(norm).toContain('FROM CANDIDATURE');
      expect(norm).toContain('JOIN OFFRE');
      expect(norm).toContain('JOIN FICHE_POSTE');
      expect(norm).toContain('WHERE C.UTILISATEUR = ?');

      expect(params).toEqual([3]);
      cb(null, fakeRows);
    });

    candidat.readByUser(3, (err, rows) => {
      expect(err).toBeNull();
      expect(rows).toEqual(fakeRows);
      done();
    });
  });

  it('propage l’erreur si db.query échoue', (done) => {
    const fakeError = new Error('read error');
    db.query.mockImplementation((sql, p, cb) => cb(fakeError));

    candidat.readByUser(4, (err, rows) => {
      expect(err).toBe(fakeError);
      expect(rows).toBeUndefined();
      done();
    });
  });
});


