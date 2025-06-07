jest.mock('../model/connexion.js');
jest.mock('../model/administrateur.js');
jest.mock('../model/candidat.js');
jest.mock('../model/fichier.js');
jest.mock('../model/recruteur.js');
jest.mock('../model/offre.js');

const db = require('../model/connexion.js');
const adminModel = require('../model/administrateur.js');
const candidatModel = require('../model/candidat.js');
const fichierModel = require('../model/fichier.js');
const recruteurModel = require('../model/recruteur.js');
const offreModel = require('../model/offre.js');
const userModel = require('../model/utilisateur.js');

describe('Modèle Utilisateur', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('readfromname', () => {
    it('doit appeler db.query avec le bon SQL et renvoyer les résultats', done => {
      const fake = [{ id: 1, nom: 'Toto' }];
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/FROM Utilisateur u WHERE nom = \?/);
        expect(params).toEqual(['Toto']);
        cb(null, fake);
      });

      userModel.readfromname('Toto', result => {
        expect(result).toBe(fake);
        done();
      });
    });

    it('doit lever si db.query renvoie une erreur', () => {
      const err = new Error('db fail');
      db.query.mockImplementation((sql, params, cb) => cb(err));
      expect(() => {
        userModel.readfromname('x', () => {});
      }).toThrow('db fail');
    });
  });

  describe('readoffer', () => {
    it('doit appeler db.query sans params et renvoyer les résultats', done => {
      const fake = [{ numero_offre: 1 }];
      db.query.mockImplementation((sql, cb) => {
        expect(sql).toMatch(/SELECT o\.numero as numero_offre/);
        cb(null, fake);
      });

      userModel.readoffer(result => {
        expect(result).toBe(fake);
        done();
      });
    });

    it('doit lever si db.query renvoie une erreur', () => {
      const err = new Error('oops');
      db.query.mockImplementation((sql, cb) => cb(err));
      expect(() => userModel.readoffer(() => {})).toThrow('oops');
    });
  });

  describe('readOpenOffers', () => {
    it('doit appeler db.query avec la clause de date et état et renvoyer les résultats', done => {
      const fake = [{ numero_offre: 2 }];
      db.query.mockImplementation((sql, cb) => {
        expect(sql).toMatch(/WHERE\s+o\.date_validite\s+>=\s+CURDATE\(\)/);
        expect(sql).toMatch(/AND\s+o\.etat\s+=\s+'publié'/i);
        expect(sql).toMatch(/ORDER BY o\.date_validite ASC/);
        cb(null, fake);
      });

      userModel.readOpenOffers(result => {
        expect(result).toBe(fake);
        done();
      });
    });

    it('doit lever si db.query renvoie une erreur', () => {
      db.query.mockImplementation((sql, cb) => cb(new Error('fail')));
      expect(() => userModel.readOpenOffers(() => {})).toThrow('fail');
    });
  });

  describe('readofferfromnumero', () => {
    it('doit renvoyer la première ligne', done => {
      const rows = [{ numero_offre: 42 }];
      db.query.mockImplementation((sql, params, cb) => {
        expect(params).toEqual([42]);
        cb(null, rows);
      });

      userModel.readofferfromnumero(42, row => {
        expect(row).toBe(rows[0]);
        done();
      });
    });
    it('doit lever si db.query échoue', () => {
      db.query.mockImplementation((_, __, cb) => cb(new Error('err')));
      expect(() => userModel.readofferfromnumero(1, () => {})).toThrow('err');
    });
  });

  describe('readFromId', () => {
    it('doit renvoyer le premier résultat ou null', done => {
      const rows = [{ id: 7 }];
      db.query.mockImplementation((sql, params, cb) => {
        expect(params).toEqual([7]);
        cb(null, rows);
      });
      userModel.readFromId(7, (err, result) => {
        expect(err).toBeNull();
        expect(result).toBe(rows[0]);
        done();
      });
    });
    it('doit renvoyer null si aucun résultat', done => {
      db.query.mockImplementation((sql, params, cb) => cb(null, []));
      userModel.readFromId(8, (err, result) => {
        expect(err).toBeNull();
        expect(result).toBeNull();
        done();
      });
    });
    it('doit propager l’erreur', done => {
      const err = new Error('fail');
      db.query.mockImplementation((sql, params, cb) => cb(err));
      userModel.readFromId(9, (e, r) => {
        expect(e).toBe(err);
        expect(r).toBeUndefined();
        done();
      });
    });
  });

  describe('readFromIdOrga', () => {
    it('doit renvoyer la première ligne', done => {
      const rows = [{ id: 5, organisation_siren: '123' }];
      db.query.mockImplementation((sql, params, cb) => {
        expect(params).toEqual([5]);
        cb(null, rows);
      });
      userModel.readFromIdOrga(5, result => {
        expect(result).toBe(rows[0]);
        done();
      });
    });
    it('doit lever si db.query échoue', () => {
      db.query.mockImplementation((_, __, cb) => cb(new Error('err')));
      expect(() => userModel.readFromIdOrga(1, () => {})).toThrow('err');
    });
  });

  describe('readall', () => {
    it('doit renvoyer tous les utilisateurs', done => {
      const fake = [{ id: 1 }, { id: 2 }];
      db.query.mockImplementation((sql, cb) => {
        expect(sql).toMatch(/FROM Utilisateur u$/);
        cb(null, fake);
      });
      userModel.readall(result => {
        expect(result).toBe(fake);
        done();
      });
    });
    it('doit lever si erreur', () => {
      db.query.mockImplementation((_, cb) => cb(new Error('bad')));
      expect(() => userModel.readall(() => {})).toThrow('bad');
    });
  });

  describe('areValid', () => {
    it('doit renvoyer true si mot de passe correct', done => {
      const row = [{ mdp: 'pwd', id: 10 }];
      db.query.mockImplementation((sql, mail, cb) => {
        expect(mail).toBe('m@e');
        cb(null, row);
      });
      userModel.areValid('m@e', 'pwd', (ok, id) => {
        expect(ok).toBe(true);
        expect(id).toBe(10);
        done();
      });
    });
    it('doit renvoyer false sinon', done => {
      const rows = [{ mdp: "mismatch", id: 123}];
      db.query.mockImplementation((sql, mail, cb) => {
        cb(null, rows);
      });
      userModel.areValid('x', 'y', (ok, id) => {
        expect(ok).toBe(false);
        expect(id).toBe(123);
        done();
      });
    });
    it('doit lever si erreur', () => {
      db.query.mockImplementation((sql, mail, cb) => cb(new Error('auth')));
      expect(() => userModel.areValid('a','b',()=>{})).toThrow('auth');
    });
  });

  describe('insererUtilisateur', () => {
    it('doit appeler INSERT et renvoyer le résultat', done => {
      const fake = { insertId: 20 };
      db.query.mockImplementation((sql, params, cb) => {
        expect(params.slice(0,4)).toEqual(['N', 'm', 'p', 't']);
        cb(null, fake);
      });
      userModel.insererUtilisateur('N','m','p','t',(err, res) => {
        expect(err).toBeNull();
        expect(res).toBe(fake);
        done();
      });
    });
    it('doit propager l’erreur', done => {
      const e = new Error('ins');
      db.query.mockImplementation((_,__,cb) => cb(e));
      userModel.insererUtilisateur('a','b','c','d',(err,_) => {
        expect(err).toBe(e);
        done();
      });
    });
  });

  describe('update', () => {
    it('doit UPDATE et renvoyer le résultat', done => {
      const fake = { affectedRows: 1 };
      db.query.mockImplementation((sql, params, cb) => {
        expect(params).toEqual(['N','m','t',7]);
        cb(null, fake);
      });
      userModel.update(7,'N','m','t',(err,res) => {
        expect(err).toBeNull();
        expect(res).toBe(fake);
        done();
      });
    });
    it('doit propager l’erreur', done => {
      const e = new Error('up');
      db.query.mockImplementation((_,__,cb) => cb(e));
      userModel.update(1,'','','',(err) => {
        expect(err).toBe(e);
        done();
      });
    });
  });

  describe('ajoutCandidature', () => {
    it('doit INSERT candidature et renvoyer le résultat', done => {
      const fake = { insertId: 3 };
      db.query.mockImplementation((sql, params, cb) => {
        expect(params).toEqual([4,5]);
        cb(null, fake);
      });
      userModel.ajoutCandidature(4,5,(err,res) => {
        expect(err).toBeNull();
        expect(res).toBe(fake);
        done();
      });
    });
    it('doit propager l’erreur', done => {
      const e = new Error('cand');
      db.query.mockImplementation((_,__,cb) => cb(e));
      userModel.ajoutCandidature(1,2,(err,res) => {
        expect(err).toBe(e);
        expect(res).toBeNull();
        done();
      });
    });
  });

  describe('verificationCandidature', () => {
    it('doit SELECT et renvoyer les candidatures', done => {
      const fake = [{ offre: 9 }];
      db.query.mockImplementation((sql, params, cb) => {
        expect(params).toEqual([7]);
        cb(null, fake);
      });
      userModel.verificationCandidature(7,(err,res) => {
        expect(err).toBeNull();
        expect(res).toBe(fake);
        done();
      });
    });
    it('doit propager l’erreur', done => {
      const e = new Error('verif');
      db.query.mockImplementation((_,__,cb) => cb(e));
      userModel.verificationCandidature(1,(err,res) => {
        expect(err).toBe(e);
        expect(res).toBeNull();
        done();
      });
    });
  });

  describe('deleteUserCascade', () => {
    const uid = 99;

    it('doit échouer si administrateur', done => {
      adminModel.readall.mockImplementation(cb => cb(null, [{ id: uid }]));
      userModel.deleteUserCascade(uid, err => {
        expect(err).toEqual(new Error("Impossible de supprimer un administrateur."));
        done();
      });
    });

    it('doit supprimer utilisateur sans candidatures ni offres', done => {
      adminModel.readall.mockImplementation(cb => cb(null, []));
      // simule qu'il n'est pas recruteur
      recruteurModel.readFromId.mockImplementation((id, cb) => cb(null, null));
      db.query
        // select candidatures
        .mockImplementationOnce((sql, params, cb) => cb(null, []))
        // delete utilisateur
        .mockImplementationOnce((sql, params, cb) => {
          expect(sql).toMatch(/DELETE FROM Utilisateur/);
          cb(null);
        });

      userModel.deleteUserCascade(uid, err => {
        expect(err).toBeNull();
        done();
      });
    });

    it('doit retirer candidatures puis utilisateur', done => {
      adminModel.readall.mockImplementation(cb => cb(null, []));
      // 1) select candidatures returns two
      db.query
        .mockImplementationOnce((sql, params, cb) => cb(null, [{ id: 1 }, { id: 2 }]))
        // delete utilisateur delayed until after purge
        .mockImplementationOnce((sql, params, cb) => cb(null));
      // fichier deletion
      fichierModel.supprimerByCandidature.mockImplementation((cid, cb) => {
        expect([1,2]).toContain(cid);
        cb(null);
      });
      candidatModel.supprimerCandidature.mockImplementation((cid, cb) => cb(null));
      // non recruteur
      recruteurModel.readFromId.mockImplementation((id, cb) => cb(null, null));

      userModel.deleteUserCascade(uid, err => {
        expect(err).toBeNull();
        done();
      });
    });

    it('doit supprimer offres et recruteur si recruteur', done => {
      adminModel.readall.mockImplementation(cb => cb(null, []));
      db.query
        // select candidatures -> none
        .mockImplementationOnce((sql, params, cb) => cb(null, []));
      recruteurModel.readFromId.mockImplementation((id, cb) => cb(null, { id }));
      offreModel.supprimerOffresParRecruteur.mockImplementation((rid, cb) => {
        expect(rid).toBe(uid);
        cb(null);
      });
      recruteurModel.supprimerRecruteur.mockImplementation((rid, cb) => {
        expect(rid).toBe(uid);
        cb(null);
      });
      // delete user
      db.query.mockImplementationOnce((sql, params, cb) => cb(null));

      userModel.deleteUserCascade(uid, err => {
        expect(err).toBeNull();
        done();
      });
    });

    it('doit propager erreur en cascade', done => {
      adminModel.readall.mockImplementation(cb => cb(null, []));
      db.query.mockImplementation((sql, params, cb) => cb(new Error('oops')));
      userModel.deleteUserCascade(uid, err => {
        expect(err).toEqual(new Error('oops'));
        done();
      });
    });
  });
});
