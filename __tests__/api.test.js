const request = require('supertest');
const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, '..', 'storyblocks.db');
process.env.JWT_SECRET = 'testsecret';
process.env.NODE_ENV = 'test';
process.env.SMTP_HOST = ''; // disable email

if (fs.existsSync(DB_FILE)) {
  fs.unlinkSync(DB_FILE);
}

jest.mock('../src/llm', () => ({
  generateBlock: async () => '',
  generateChoices: async () => []
}));

const app = require('../index');

const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database(DB_FILE);

// helper to get verification code
const getCode = () => new Promise((resolve, reject) => {
  db.get('SELECT verification_code FROM users WHERE email=?', ['test@example.com'], (err, row) => {
    if (err) reject(err); else resolve(row && row.verification_code);
  });
});

describe('API basic flow', () => {
  afterAll(() => {
    db.close();
    if (fs.existsSync(DB_FILE)) fs.unlinkSync(DB_FILE);
  });

  test('register and login flow', async () => {
    const reg = await request(app)
      .post('/api/register')
      .send({ username: 'test@example.com', password: 'pass' })
      .expect(201);
    expect(reg.body.message).toBe('registered');

    await request(app)
      .post('/api/login')
      .send({ username: 'test@example.com', password: 'pass' })
      .expect(401);

    const code = await getCode();
    expect(code).toBeDefined();

    await request(app)
      .post('/api/verify')
      .send({ username: 'test@example.com', code })
      .expect(200);

    const login = await request(app)
      .post('/api/login')
      .send({ username: 'test@example.com', password: 'pass' })
      .expect(200);
    expect(login.body.token).toBeDefined();
    const token = login.body.token;

    const profile = await request(app)
      .get('/api/profile')
      .set('Authorization', 'Bearer ' + token)
      .expect(200);
    expect(profile.body.username).toBe('test@example.com');
  });
});
