const request = require('supertest');
const app = require('../app');

describe('Homepage Routes', () => {
  test('GET / should render home page', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Accueil');
  });

  test('GET /inscription should render inscription page', async () => {
    const res = await request(app).get('/inscription');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Inscription');
  });

  test('GET /connexion should render connexion page', async () => {
    const res = await request(app).get('/connexion');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Connexion');
  });
});
