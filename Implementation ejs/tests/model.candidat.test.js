jest.mock('../model/connexion.js');
const db = require('../model/connexion.js');
const candidat = require('../model/candidat.js');

describe('Modèle candidat', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('readByOffre', () => {
    it('devrait appeler db.query avec le bon SQL et retourner les résultats', done => {
      const fakeResults = [{ candidature_id: 1 }, { candidature_id: 2 }];
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/FROM\s+Candidature\s+c/);
        expect(params).toEqual([42]);
        cb(null, fakeResults);
      });

      candidat.readByOffre(42, (err, results) => {
        expect(err).toBeNull();
        expect(results).toBe(fakeResults);
        done();
      });
    });

    it('devrait propager l’erreur de db.query', done => {
      const fakeError = new Error('db error');
      db.query.mockImplementation((sql, params, cb) => cb(fakeError));

      candidat.readByOffre(7, (err, results) => {
        expect(err).toBe(fakeError);
        expect(results).toBeUndefined();
        done();
      });
    });
  });

  describe('readByUserOffre', () => {
    it('devrait retourner la première candidature trouvée', done => {
      const fakeRows = [{ id: 10, date_candidature: '2020-01-01' }];
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/WHERE\s+utilisateur\s*=\s*\?/i);
        expect(params).toEqual([5, 8]);
        cb(null, fakeRows);
      });

      candidat.readByUserOffre(5, 8, (err, result) => {
        expect(err).toBeNull();
        expect(result).toEqual(fakeRows[0]);
        done();
      });
    });

    it('devrait retourner null si aucune ligne trouvée', done => {
      db.query.mockImplementation((sql, params, cb) => cb(null, []));
      candidat.readByUserOffre(1, 2, (err, result) => {
        expect(err).toBeNull();
        expect(result).toBeNull();
        done();
      });
    });

    it('devrait propager l’erreur de db.query', done => {
      const fakeError = new Error('query fail');
      db.query.mockImplementation((sql, params, cb) => cb(fakeError));
      candidat.readByUserOffre(1, 2, (err, result) => {
        expect(err).toBe(fakeError);
        expect(result).toBeUndefined();
        done();
      });
    });
  });

  describe('readByUser', () => {
    it('devrait appeler db.query et retourner les lignes', done => {
      const fakeRows = [{ id: 5, intitule: 'Dev', responsable: 'Alice', date_candidature: '2025-05-01' }];
      db.query.mockImplementation((sql, params, cb) => {
        const norm = sql.replace(/\s+/g, ' ').toUpperCase();
        expect(norm).toContain('FROM CANDIDATURE C');
        expect(norm).toContain('JOIN OFFRE O');
        expect(norm).toContain('JOIN FICHE_POSTE F');
        expect(params).toEqual([3]);
        cb(null, fakeRows);
      });

      candidat.readByUser(3, (err, rows) => {
        expect(err).toBeNull();
        expect(rows).toEqual(fakeRows);
        done();
      });
    });

    it('devrait propager l’erreur de db.query', done => {
      const fakeError = new Error('read error');
      db.query.mockImplementation((sql, params, cb) => cb(fakeError));
      candidat.readByUser(4, (err, rows) => {
        expect(err).toBe(fakeError);
        expect(rows).toBeUndefined();
        done();
      });
    });
  });

  describe('insererCandidature', () => {
    const data = { utilisateur: 7, offre: 9, date: '2025-06-01' };

    it('devrait insérer et retourner l’ID', done => {
      const fakeResult = { insertId: 123 };
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/INSERT INTO Candidature/);
        expect(params).toEqual([7, 9, '2025-06-01']);
        cb(null, fakeResult);
      });

      candidat.insererCandidature(data, (err, insertId) => {
        expect(err).toBeNull();
        expect(insertId).toBe(123);
        done();
      });
    });

    it('devrait renvoyer un message d’erreur en cas de DUP_ENTRY', done => {
      const dupErr = new Error('dup');
      dupErr.code = 'ER_DUP_ENTRY';
      db.query.mockImplementation((sql, params, cb) => cb(dupErr));

      candidat.insererCandidature(data, (err, insertId) => {
        expect(err).toBeInstanceOf(Error);
        expect(err.message).toBe('Vous avez déjà candidaté à cette offre.');
        expect(insertId).toBeUndefined();
        done();
      });
    });

    it('devrait propager toute autre erreur', done => {
      const otherErr = new Error('other');
      otherErr.code = 'SOME_OTHER';
      db.query.mockImplementation((sql, params, cb) => cb(otherErr));

      candidat.insererCandidature(data, (err, insertId) => {
        expect(err).toBe(otherErr);
        expect(insertId).toBeUndefined();
        done();
      });
    });
  });

  describe('updateStatut', () => {
    it('devrait mettre à jour et retourner affectedRows', done => {
      const fakeRes = { affectedRows: 2 };
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/UPDATE\s+Candidature\s+SET\s+statut/);
        expect(params).toEqual(['OK', 15]);
        cb(null, fakeRes);
      });

      candidat.updateStatut(15, 'OK', (err, count) => {
        expect(err).toBeNull();
        expect(count).toBe(2);
        done();
      });
    });

    it('devrait propager l’erreur de db.query', done => {
      const fakeError = new Error('update fail');
      db.query.mockImplementation((sql, params, cb) => cb(fakeError));

      candidat.updateStatut(20, 'KO', (err, count) => {
        expect(err).toBe(fakeError);
        expect(count).toBeUndefined();
        done();
      });
    });
  });

  describe('readById', () => {
    it('devrait retourner un objet quand trouvé', done => {
      const fakeRows = [{ id: 33, numero_offre: 5, intitule_poste: 'Chef' }];
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/WHERE\s+c\.id\s*=\s*\?/);
        expect(params).toEqual([33]);
        cb(null, fakeRows);
      });

      candidat.readById(33, (err, row) => {
        expect(err).toBeNull();
        expect(row).toEqual(fakeRows[0]);
        done();
      });
    });

    it('devrait retourner null si aucune ligne', done => {
      db.query.mockImplementation((sql, params, cb) => cb(null, []));
      candidat.readById(99, (err, row) => {
        expect(err).toBeNull();
        expect(row).toBeNull();
        done();
      });
    });

    it('devrait propager l’erreur de db.query', done => {
      const fakeError = new Error('id error');
      db.query.mockImplementation((sql, params, cb) => cb(fakeError));
      candidat.readById(55, (err, row) => {
        expect(err).toBe(fakeError);
        expect(row).toBeUndefined();
        done();
      });
    });
  });

  describe('readFiles', () => {
    it('devrait appeler db.query et retourner les fichiers', done => {
      const fakeFiles = [{ id: 1, nom_fichier: 'a.pdf' }];
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/FROM\s+Fichier/);
        expect(params).toEqual([11]);
        cb(null, fakeFiles);
      });

      candidat.readFiles(11, (err, files) => {
        expect(err).toBeNull();
        expect(files).toBe(fakeFiles);
        done();
      });
    });

    it('devrait propager l’erreur de db.query', done => {
      const fakeError = new Error('files error');
      db.query.mockImplementation((sql, params, cb) => cb(fakeError));
      candidat.readFiles(22, (err, files) => {
        expect(err).toBe(fakeError);
        expect(files).toBeUndefined();
        done();
      });
    });
  });

  describe('insererFichier', () => {
    const file = { candidature: 12, nom_fichier: 'cv.pdf' };

    it('devrait insérer et retourner le résultat', done => {
      const fakeRes = { insertId: 77 };
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/INSERT INTO\s+Fichier/);
        expect(params).toEqual([12, 'cv.pdf']);
        cb(null, fakeRes);
      });

      candidat.insererFichier(file, (err, res) => {
        expect(err).toBeNull();
        expect(res).toBe(fakeRes);
        done();
      });
    });

    it('devrait propager l’erreur de db.query', done => {
      const fakeError = new Error('file insert fail');
      db.query.mockImplementation((sql, params, cb) => cb(fakeError));
      candidat.insererFichier(file, (err, res) => {
        expect(err).toBe(fakeError);
        expect(res).toBeUndefined();
        done();
      });
    });
  });

  describe('supprimerCandidature', () => {
    it('devrait supprimer et retourner le résultat', done => {
      const fakeRes = { affectedRows: 1 };
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/DELETE\s+FROM\s+Candidature/);
        expect(params).toEqual([88]);
        cb(null, fakeRes);
      });

      candidat.supprimerCandidature(88, (err, res) => {
        expect(err).toBeNull();
        expect(res).toBe(fakeRes);
        done();
      });
    });

    it('devrait propager l’erreur de db.query', done => {
      const fakeError = new Error('delete fail');
      db.query.mockImplementation((sql, params, cb) => cb(fakeError));
      candidat.supprimerCandidature(99, (err, res) => {
        expect(err).toBe(fakeError);
        expect(res).toBeUndefined();
        done();
      });
    });
  });

  describe('getCandidaturesByOffre', () => {
    it('devrait retourner la liste des IDs', done => {
      const fakeRows = [{ id: 5 }, { id: 6 }];
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/WHERE\s+offre\s*=\s*\?/);
        expect(params).toEqual([5]);
        cb(null, fakeRows);
      });

      candidat.getCandidaturesByOffre(5, (err, rows) => {
        expect(err).toBeNull();
        expect(rows).toBe(fakeRows);
        done();
      });
    });

    it('devrait propager l’erreur de db.query', done => {
      const fakeError = new Error('get fail');
      db.query.mockImplementation((sql, params, cb) => cb(fakeError));
      candidat.getCandidaturesByOffre(3, (err, rows) => {
        expect(err).toBe(fakeError);
        expect(rows).toBeUndefined();
        done();
      });
    });
  });
});
