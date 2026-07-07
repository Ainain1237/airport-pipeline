// scripts/importToMongo.js
// Reads the pipe-delimited Kaggle CSV and loads it into MongoDB.
//
// Usage: node scripts/importToMongo.js

const fs = require('fs');
const csv = require('csv-parser');
const { MongoClient } = require('mongodb');
const config = require('../config/config');

// Map raw CSV headers -> clean field names + types.
// Keeping this mapping in one place makes it easy to reuse in the ES template too.
function transformRow(row) {
  return {
    cityName: (row['City name'] || '').trim(),
    airportCode: (row['Airport Code'] || '').trim().toUpperCase(),
    airportName: (row['Airport Name'] || '').trim(),
    countryName: (row['Country name'] || '').trim(),
    countryAbbrev: (row['Country Abbrev.'] || '').trim().toUpperCase(),
    worldAreaCode: parseInt(row['World Area Code'], 10) || null,
  };
}

async function importToMongo() {
  const rows = [];

  await new Promise((resolve, reject) => {
    fs.createReadStream(config.files.sourceCsv)
      .pipe(csv({ separator: '|' }))
      .on('data', (row) => rows.push(transformRow(row)))
      .on('end', resolve)
      .on('error', reject);
  });

  if (rows.length === 0) {
    console.warn('No rows parsed from source CSV. Check the file path/delimiter.');
    return;
  }

  const client = new MongoClient(config.mongo.uri);
  try {
    await client.connect();
    const db = client.db(config.mongo.dbName);
    const collection = db.collection(config.mongo.collection);

    // Clear out old data so re-running the script is idempotent for this exercise.
    await collection.deleteMany({});

    // Unique index on airportCode prevents duplicate airports on repeat imports.
    await collection.createIndex({ airportCode: 1 }, { unique: true });

    const result = await collection.insertMany(rows, { ordered: false });
    console.log(`Imported ${result.insertedCount} documents into ${config.mongo.dbName}.${config.mongo.collection}`);
  } finally {
    await client.close();
  }
}

if (require.main === module) {
  importToMongo().catch((err) => {
    console.error('importToMongo failed:', err);
    process.exit(1);
  });
}

module.exports = importToMongo;
