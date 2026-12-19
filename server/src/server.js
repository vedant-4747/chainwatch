const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const app = require('./app');
const { assertRuntimeConfig } = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/database');

async function startServer() {
 const config = assertRuntimeConfig();
 await connectDatabase(config.mongoUri);

 const server = app.listen(config.port, () => {
   console.log(`ChainWatch API listening on port ${config.port}`);
 });

 const shutdown = async () => {
   server.close(async () => {
     await disconnectDatabase();
     process.exitCode = 0;
   });
 };

 process.once('SIGINT', shutdown);
 process.once('SIGTERM', shutdown);
 return server;
}

startServer().catch((error) => {
 console.error(`Unable to start ChainWatch API: ${error.message}`);
 process.exitCode = 1;
});
