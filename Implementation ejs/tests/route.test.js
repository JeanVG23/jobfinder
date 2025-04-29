// tests/route.test.js
const request = require('supertest');
const app     = require('../app');

describe('Test de la route GET /', () => {
    test('doit répondre avec le code HTTP 200', () => {
      return request(app)
        .get('/')
        .expect(200);
    });
  });

test('doit renvoyer du HTML', () => {
    return request(app)
      .get('/')
      .expect('Content-Type', /html/)
      .expect(200);
  });


test('doit contenir un titre Découvrez nos offres', () => {
    return request(app)
      .get('/')
      .expect(/<h2>Découvrez nos offres<\/h2>/);
      
  });

// test route 404
describe('Route non existante', () => {
    test('GET /inexistant → 404', () => {
      return request(app)
        .get('/inexistant')
        .expect(404);
    });
  });

/* test de post
describe('POST /users', () => {
    test('crée un utilisateur et renvoie son ID', () => {
      const newUser = { nom: 'Alice', email: 'a@b.c' };
      return request(app)
        .post('/users')
        .send(newUser)
        .set('Accept', 'application/json')
        .expect('Content-Type', /json/)
        .expect(201)
        .then(response => {
          expect(response.body).toHaveProperty('id');
          expect(response.body.nom).toBe('Alice');
        });
    });
  
test('retourne 400 si données manquantes', () => {
      return request(app)
        .post('/users')
        .send({})               // payload vide
        .expect(400);
    });
  }); */
  
  
  
  
  