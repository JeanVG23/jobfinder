jest.mock('../model/connexion.js');
const db = require('../model/connexion.js');
const fichePoste = require('../model/fichePoste.js');

describe('fichePoste.readAll', () => {
  it('doit appeler db.query avec le bon SQL et renvoyer les résultats', done => {
    const fakeRows = [{ intitule: "ingenieur" }, { intitule: "artisan" }];
    db.query.mockImplementation((sql, params, cb) => {
      // on vérifie la bonne requête et le bon paramètre (tableau vide)
      expect(sql).toMatch(/FROM Fiche_poste/);
      expect(params).toEqual([]);
      cb(null, fakeRows);
    });

    fichePoste.readAll((err, results) => {
      expect(err).toBeNull();
      expect(results).toEqual(fakeRows);
      done();
    });
  });

  it('doit remonter l’erreur via le callback', done => {
    const fakeError = new Error('boom');
    db.query.mockImplementation((sql, params, cb) => cb(fakeError, null));

    fichePoste.readAll((err, results) => {
      expect(err).toBe(fakeError);
      expect(results).toBeUndefined();
      done();
    });
  });
});


describe('fichePoste.readByIntitule', () => {
    it('retourne le premier enregistrement trouvé', done => {
      const fakeRows = [{ intitule: "ingenieur" }];
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/WHERE intitule = \?/);
        expect(params).toEqual(['ingenieur']);
        cb(null, fakeRows);
      });
  
      fichePoste.readByIntitule('ingenieur', (err, result) => {
        expect(err).toBeNull();
        expect(result).toEqual(fakeRows[0]);
        done();
      });
    });
  
    it('retourne null si pas de ligne', done => {
      db.query.mockImplementation((sql, params, cb) => cb(null, []));
      fichePoste.readByIntitule('ingenieur', (err, result) => {
        expect(err).toBeNull();
        expect(result).toBeNull();
        done();
      });
    });
  
    it('remonte l’erreur via le callback', done => {
      const fakeError = new Error('query fail');
      db.query.mockImplementation((sql, params, cb) => cb(fakeError));
      fichePoste.readByIntitule('ingenieur', (err, result) => {
        expect(err).toBe(fakeError);
        expect(result).toBeUndefined();
        done();
      });
    });
  });

// ------------------------------------------------------------------
// Tests pour fichePoste.insererFdP   (nouvelle signature data, cb)
// ------------------------------------------------------------------
describe('fichePoste.insererFdP', () => {
  const newFdP = {
    intitule:     'DevOps',
    statut_poste: 'Ouvert',
    responsable:  'Bob',
    type_metier:  'CDI',
    lieu:         'Paris',
    rythme:       35,
    salaire:      4500,
    description:  'Ops & CI/CD',
  };

  afterEach(() => jest.resetAllMocks());

  it('insère la fiche avec les bonnes valeurs et renvoie le résultat', (done) => {
    const fakeResult = { insertId: 12, affectedRows: 1 };

    db.query.mockImplementation((sql, params, cb) => {
      expect(sql).toMatch(/^INSERT INTO Fiche_poste/i);
      expect(params).toEqual(Object.values(newFdP));
      cb(null, fakeResult);
    });

    fichePoste.insererFdP(newFdP, (err, res) => {
      expect(err).toBeNull();
      expect(res).toBe(fakeResult);
      done();
    });
  });

  it('propage l’erreur via le callback', (done) => {
    const boom = new Error('insert fail');
    db.query.mockImplementation((s, p, cb) => cb(boom));

    fichePoste.insererFdP(newFdP, (err, res) => {
      expect(err).toBe(boom);
      expect(res).toBeUndefined();
      done();
    });
  });
});




  