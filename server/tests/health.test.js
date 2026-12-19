const request = require('supertest');

const app = require('../src/app');

describe('GET /api/health', () => {
  it('confirms that the ChainWatch API is running', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: 'ok',
      message: 'ChainWatch API is running',
    });
  });
});
