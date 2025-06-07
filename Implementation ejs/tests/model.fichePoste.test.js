jest.mock('../model/connexion.js');
const db = require('../model/connexion.js');
const fichePoste = require('../model/fichePoste.js');

describe('Modèle fichePoste', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('readAll', () => {
    it('doit appeler db.query avec la bonne requête et renvoyer les résultats', done => {
      const fakeRows = [{ id: 1 }, { id: 2 }];
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/SELECT[\s\S]*FROM\s+Fiche_poste/);
        expect(params).toEqual([]);
        cb(null, fakeRows);
      });

      fichePoste.readAll((err, results) => {
        expect(err).toBeNull();
        expect(results).toBe(fakeRows);
        done();
      });
    });

    it('doit remonter l’erreur via le callback', done => {
      const fakeErr = new Error('boom');
      db.query.mockImplementation((sql, params, cb) => cb(fakeErr));

      fichePoste.readAll((err, results) => {
        expect(err).toBe(fakeErr);
        expect(results).toBeUndefined();
        done();
      });
    });
  });

  describe('readByIntitule', () => {
    it('doit retourner le premier enregistrement trouvé', done => {
      const fakeRows = [{ id: 3, intitule: 'Test' }];
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/WHERE\s+intitule\s*=\s*\?/);
        expect(params).toEqual(['Test']);
        cb(null, fakeRows);
      });

      fichePoste.readByIntitule('Test', (err, result) => {
        expect(err).toBeNull();
        expect(result).toEqual(fakeRows[0]);
        done();
      });
    });

    it('doit retourner null si aucune ligne', done => {
      db.query.mockImplementation((sql, params, cb) => cb(null, []));
      fichePoste.readByIntitule('Aucun', (err, result) => {
        expect(err).toBeNull();
        expect(result).toBeNull();
        done();
      });
    });

    it('doit remonter l’erreur via le callback', done => {
      const fakeErr = new Error('fail');
      db.query.mockImplementation((sql, params, cb) => cb(fakeErr));
      fichePoste.readByIntitule('X', (err, result) => {
        expect(err).toBe(fakeErr);
        expect(result).toBeUndefined();
        done();
      });
    });
  });

  describe('insererFdP', () => {
    const newFdP = {
      intitule:     'DevOps',
      statut_poste: 'Ouvert',
      responsable:  'Bob',
      type_metier:  'CDI',
      lieu:         'Paris',
      rythme:       '35h',
      salaire:      4500,
      description:  'Ops & CI/CD',
    };

    it('doit appeler db.query avec tous les statements IGNORE + INSERT et renvoyer le 4ᵉ résultat', done => {
      // Préparer un tableau de 4 résultats simulés
      const fakeRes0 = { warningCount: 0 };
      const fakeRes1 = { warningCount: 0 };
      const fakeRes2 = { warningCount: 0 };
      const fakeRes3 = { insertId: 12, affectedRows: 1 };

      db.query.mockImplementation((sql, params, cb) => {
        // Vérifier que la requête contient les 3 INSERT IGNORE et le INSERT INTO Fiche_poste
        expect(sql).toMatch(/INSERT\s+IGNORE\s+INTO\s+Statut/i);
        expect(sql).toMatch(/INSERT\s+IGNORE\s+INTO\s+Metier/i);
        expect(sql).toMatch(/INSERT\s+IGNORE\s+INTO\s+Rythme/i);
        expect(sql).toMatch(/INSERT\s+INTO\s+Fiche_poste/i);

        // On doit avoir 11 paramètres : 3 pour les IGNORE + 8 pour le INSERT final
        expect(params).toEqual([
          newFdP.statut_poste,
          newFdP.type_metier,
          newFdP.rythme,
          newFdP.intitule,
          newFdP.statut_poste,
          newFdP.responsable,
          newFdP.type_metier,
          newFdP.lieu,
          newFdP.rythme,
          newFdP.salaire,
          newFdP.description,
        ]);

        // On retourne un tableau de 4 résultats
        cb(null, [fakeRes0, fakeRes1, fakeRes2, fakeRes3]);
      });

      fichePoste.insererFdP(newFdP, (err, result) => {
        expect(err).toBeNull();
        expect(result).toBe(fakeRes3);
        done();
      });
    });

    it('doit remonter l’erreur via le callback', done => {
      const boom = new Error('insert fail');
      db.query.mockImplementation((s, p, cb) => cb(boom));
      fichePoste.insererFdP(newFdP, (err, result) => {
        expect(err).toBe(boom);
        expect(result).toBeUndefined();
        done();
      });
    });
  });

  describe('supprimerFiche', () => {
    it('doit appeler db.query avec le bon SQL et renvoyer le résultat', done => {
      const fakeRes = { affectedRows: 1 };
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/DELETE\s+FROM\s+Fiche_poste\s+WHERE\s+id\s*=\s*\?/i);
        expect(params).toEqual([99]);
        cb(null, fakeRes);
      });

      fichePoste.supprimerFiche(99, (err, result) => {
        expect(err).toBeNull();
        expect(result).toBe(fakeRes);
        done();
      });
    });

    it('doit remonter l’erreur via le callback', done => {
      const fakeErr = new Error('delete fail');
      db.query.mockImplementation((sql, params, cb) => cb(fakeErr));
      fichePoste.supprimerFiche(77, (err, result) => {
        expect(err).toBe(fakeErr);
        expect(result).toBeUndefined();
        done();
      });
    });
  });
});
