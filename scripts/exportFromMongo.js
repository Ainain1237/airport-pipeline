// scripts/exportFromMongo.js
// Reads all documents back out of MongoDB and writes them to a JSON file
// that the Elasticsearch ingest script will consume.
//
// Usage: node scripts/exportFromMongo.js

const fs = require('fs');
const { MongoClient } = require('mongodb');
const config = require('../config/config');

async function exportFromMongo() {
  const client = new MongoClient(config.mongo.uri);
  try {
    await client.connect();
    const db = client.db(config.mongo.dbName);
    const collection = db.collection(config.mongo.collection);

    // Drop Mongo's internal _id so ES can generate its own document ids
    // (we use airportCode as the ES _id instead, see ingestToES.js).
    const docs = await collection.find({}, { projection: { _id: 0 } }).toArray();

    fs.writeFileSync(config.files.exportJson, JSON.stringify(docs, null, 2));
    console.log(`Exported ${docs.length} documents to ${config.files.exportJson}`);
  } finally {
    await client.close();
  }
}

if (require.main === module) {
  exportFromMongo().catch((err) => {
    console.error('exportFromMongo failed:', err);
    process.exit(1);
  });
}

module.exports = exportFromMongo;
