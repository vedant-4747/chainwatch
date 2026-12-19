const request = require('supertest');
const {
  clearTestDatabase,
  closeTestDatabase,
  connectTestDatabase,
} = require('./dbHelper');
const app = require('../src/app');

const origin = 'http://localhost:5173';
const validUser = {
  email: 'dev@example.com',
  password: 'StrongPass123',
};

async function csrf(agent) {
  const response = await agent.get('/api/auth/csrf').set('Origin', origin);
  return response.body.data.csrfToken;
}

describe('authentication API', () => {
  beforeAll(connectTestDatabase);
  beforeEach(clearTestDatabase);
  afterAll(closeTestDatabase);

  it('requires a valid CSRF token for registration', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .set('Origin', origin)
      .send(validUser);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('CSRF_INVALID');
  });

  it('registers, returns the current user, logs out, and permits login', async () => {
    const agent = request.agent(app);
    const registerCsrf = await csrf(agent);
    const registration = await agent
      .post('/api/auth/register')
      .set('Origin', origin)
      .set('x-csrf-token', registerCsrf)
      .send(validUser);

    expect(registration.status).toBe(201);
    expect(registration.body.data.user).toMatchObject({
      email: validUser.email,
      thresholdEth: '10',
    });
    expect(registration.headers['set-cookie'].join(';')).toContain('HttpOnly');

    const currentUser = await agent.get('/api/auth/me');
    expect(currentUser.status).toBe(200);
    expect(currentUser.body.data.user.email).toBe(validUser.email);

    const logoutCsrf = await csrf(agent);
    const logout = await agent
      .post('/api/auth/logout')
      .set('Origin', origin)
      .set('x-csrf-token', logoutCsrf);
    expect(logout.status).toBe(200);
    expect((await agent.get('/api/auth/me')).status).toBe(401);

    const loginCsrf = await csrf(agent);
    const login = await agent
      .post('/api/auth/login')
      .set('Origin', origin)
      .set('x-csrf-token', loginCsrf)
      .send(validUser);
    expect(login.status).toBe(200);
    expect((await agent.get('/api/auth/me')).status).toBe(200);
  });

  it('rejects invalid registration input and invalid credentials', async () => {
    const agent = request.agent(app);
    const token = await csrf(agent);
    const invalidRegistration = await agent
      .post('/api/auth/register')
      .set('Origin', origin)
      .set('x-csrf-token', token)
      .send({ email: 'not-an-email', password: 'weak' });
    expect(invalidRegistration.status).toBe(400);

    const invalidLogin = await agent
      .post('/api/auth/login')
      .set('Origin', origin)
      .set('x-csrf-token', token)
      .send(validUser);
    expect(invalidLogin.status).toBe(401);
  });
});
