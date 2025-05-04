jest.mock('../model/connexion.js')
const db = require('../model/connexion.js')
const userModel = require('../model/utilisateur.js')

describe('Model Utilisateur', () => {
  beforeEach(() => {
    jest.resetAllMocks()
  })

  // ========== readfromname ==========
  describe('readfromname(name, cb)', () => {
    it('doit appeler db.query avec le bon SQL et renvoyer les résultats', done => {
      const fakeRows = [{ id:1, nom:'Toto' }]
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/FROM Utilisateur u WHERE nom = \?/)
        expect(params).toEqual(['Toto'])
        cb(null, fakeRows)
      })

      userModel.readfromname('Toto', rows => {
        expect(rows).toBe(fakeRows)
        done()
      })
    })

    it('doit lever si db.query renvoie une erreur', () => {
      const err = new Error('fail')
      db.query.mockImplementation((_, __, cb) => cb(err, null))
      expect(() => userModel.readfromname('x', ()=>{})).toThrow('fail')
    })
  })

  // ========== readoffer ==========
  describe('readoffer(cb)', () => {
    it('doit appeler db.query sans params et renvoyer le résultat', done => {
      const fake = [ { numero_offre: 1 } ]
      db.query.mockImplementation((sql, cb) => {
        expect(sql).toMatch(/SELECT o\.numero as numero_offre/)
        cb(null, fake)
      })

      userModel.readoffer(result => {
        expect(result).toBe(fake)
        done()
      })
    })

    it('doit lever si db.query renvoie une erreur', () => {
      const err = new Error('oops')
      db.query.mockImplementation((sql, cb) => cb(err, null))
      expect(() => userModel.readoffer(()=>{})).toThrow('oops')
    })
  })

  // ========== readofferfromnumero ==========
  describe('readofferfromnumero(numero, cb)', () => {
    it('doit récupérer la première ligne et la renvoyer', done => {
      const fake = [ { numero_offre: 42 } ]
      db.query.mockImplementation((sql, params, cb) => {
        expect(params).toEqual([42])
        cb(null, fake)
      })

      userModel.readofferfromnumero(42, row => {
        expect(row).toBe(fake[0])
        done()
      })
    })

    it('doit lever si db.query renvoie une erreur', () => {
      const err = new Error('failed')
      db.query.mockImplementation((sql, params, cb) => cb(err, null))
      expect(() => userModel.readofferfromnumero(1, ()=>{})).toThrow('failed')
    })
  })

  // ========== readfromid ==========
  describe('readfromid(id, cb)', () => {
    it('doit renvoyer le premier résultat s’il existe', done => {
      const fake = [ { id: 7 } ]
      db.query.mockImplementation((sql, params, cb) => {
        expect(params).toEqual([7])
        cb(null, fake)
      })

      userModel.readfromid(7, row => {
        expect(row).toBe(fake[0])
        done()
      })
    })

    it('doit renvoyer null si aucun résultat', done => {
      db.query.mockImplementation((sql, params, cb) => cb(null, []))
      userModel.readfromid(8, row => {
        expect(row).toBeNull()
        done()
      })
    })

    it('doit lever si db.query renvoie une erreur', () => {
      const err = new Error('errid')
      db.query.mockImplementation((sql, params, cb) => cb(err, null))
      expect(() => userModel.readfromid(1, ()=>{})).toThrow('errid')
    })
  })

  // ========== readall ==========
  describe('readall(cb)', () => {
    it('doit renvoyer tous les utilisateurs', done => {
      const fake = [{ id:1 }, { id:2 }]
      db.query.mockImplementation((sql, cb) => {
        expect(sql).toMatch(/FROM Utilisateur u$/)
        cb(null, fake)
      })

      userModel.readall(rows => {
        expect(rows).toBe(fake)
        done()
      })
    })

    it('doit lever si db.query renvoie une erreur', () => {
      const err = new Error('nope')
      db.query.mockImplementation((sql, cb) => cb(err, null))
      expect(() => userModel.readall(()=>{})).toThrow('nope')
    })
  })

  // ========== areValid ==========
  describe('areValid(id, password, cb)', () => {
    it('doit renvoyer true si le mot de passe correspond', done => {
      const fakeRow = [{ mdp: 'secret' }]

      db.query.mockImplementation((sql, id, cb) => {
        expect(id).toBe(5)
        cb(null, fakeRow)
      })

      userModel.areValid(5, 'secret', res => {
        expect(res).toBe(true)
        done()
      })
    })

    it('doit renvoyer false si mauvais mot de passe ou pas de ligne', done => {
      db.query.mockImplementation((sql, id, cb) => cb(null, []))
      userModel.areValid(5, 'x', res => {
        expect(res).toBe(false)
        done()
      })
    })

    it('doit lever si db.query renvoie une erreur', () => {
      const err = new Error('auth error')
      db.query.mockImplementation((sql, id, cb) => cb(err, null))
      expect(() => userModel.areValid(1, 'pwd', ()=>{})).toThrow('auth error')
    })
  })

  // ========== insert ==========
  describe('insert(nom, mail, mdp, telephone, statut, cb)', () => {
    it('doit appeler INSERT avec les bons params et renvoyer le résultat', done => {
      const fakeRes = { insertId: 100 }
      db.query.mockImplementation((sql, params, cb) => {
        expect(sql).toMatch(/INSERT INTO Utilisateur/)
        expect(params).toEqual(['N', 'm@e', 'mdp', '0600', 'actif'])
        cb(null, fakeRes)
      })

      userModel.insert('N', 'm@e', 'mdp', '0600', 'actif', res => {
        expect(res).toBe(fakeRes)
        done()
      })
    })

    it('doit lever si l’INSERT échoue', () => {
      const err = new Error('insert err')
      db.query.mockImplementation((sql, params, cb) => cb(err, null))
      expect(() => userModel.insert('a','b','c','d','e', ()=>{})).toThrow('insert err')
    })
  })
})
