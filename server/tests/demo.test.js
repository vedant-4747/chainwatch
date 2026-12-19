const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');

describe('isolated synthetic demo API', () => {
  it('serves labelled demo dashboard and transactions without a database connection', async () => {
    expect(mongoose.connection.readyState).toBe(0);

    const dashboard = await request(app).get('/api/demo/dashboard');
    expect(dashboard.status).toBe(200);
    expect(dashboard.body.data).toMatchObject({
      synthetic: true,
      source: 'demo',
      walletCount: 3,
      transactionCount: 7,
    });

    const response = await request(app)
      .get('/api/demo/transactions?direction=internal&flagged=false&limit=1');
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      synthetic: true,
      source: 'demo',
    });
    expect(response.body.data.transactions).toHaveLength(1);
    expect(response.body.data.transactions[0].direction).toBe('internal');
    expect(response.body.data.transactions[0].synthetic).toBe(true);
    expect(mongoose.connection.readyState).toBe(0);
  });
});
