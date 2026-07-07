// config/config.js
// Central place all scripts pull settings from, so nothing is hardcoded twice.
require('dotenv').config();
const path = require('path');

module.exports = {
  mongo: {
    uri: process.env.MONGO_URI || 'mongodb://localhost:27017',
    dbName: process.env.MONGO_DB || 'airportdb',
    collection: process.env.MONGO_COLLECTION || 'airports',
  },
  es: {
    node: process.env.ES_NODE || 'http://localhost:9200',
    index: process.env.ES_INDEX || 'airports',
    auth: (process.env.ES_USERNAME && process.env.ES_PASSWORD)
      ? { username: process.env.ES_USERNAME, password: process.env.ES_PASSWORD }
      : undefined,
  },
  files: {
    sourceCsv: path.resolve(process.env.SOURCE_CSV || './data/airports.csv'),
    exportJson: path.resolve(process.env.EXPORT_JSON || './data/airports_export.json'),
  },
};
