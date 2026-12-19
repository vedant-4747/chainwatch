function getEnv() {
  const port = Number(process.env.PORT || 5000);
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const nodeEnv = process.env.NODE_ENV || 'development';
  const flagThresholdEth = process.env.FLAG_THRESHOLD_ETH || '10';

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  if (!['development', 'test', 'production'].includes(nodeEnv)) {
    throw new Error('NODE_ENV must be development, test, or production');
  }
  if (!/^(?:0|[1-9]\d{0,35})(?:\.\d{1,18})?$/.test(flagThresholdEth)) {
    throw new Error('FLAG_THRESHOLD_ETH must be a non-negative ETH value with up to 18 decimal places');
  }

  return {
    port,
    clientUrl,
    nodeEnv,
    mongoUri: process.env.MONGO_URI,
    jwtSecret: process.env.JWT_SECRET,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
    etherscanApiKey: process.env.ETHERSCAN_API_KEY,
    flagThresholdEth,
  };
}

function assertRuntimeConfig(config = getEnv()) {
  const missing = [];

  if (!config.mongoUri) missing.push('MONGO_URI');
  if (!config.jwtSecret) missing.push('JWT_SECRET');

  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  if (config.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
  }

  return config;
}

module.exports = { assertRuntimeConfig, getEnv };
