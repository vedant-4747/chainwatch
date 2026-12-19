process.env.NODE_ENV = 'test';
process.env.PORT = '5000';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.JWT_SECRET = 'test-only-secret-that-is-never-used-outside-tests';
process.env.JWT_EXPIRES_IN = '1d';
process.env.FLAG_THRESHOLD_ETH = '10';
process.env.ETHERSCAN_API_KEY = 'test-only-etherscan-key';
