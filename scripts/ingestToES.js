// scripts/ingestToES.js
// Reads the JSON exported from MongoDB and bulk-loads it into Elasticsearch,
// using the index template defined in esIndexTemplate.js.
//
// Usage: node scripts/ingestToES.js

const fs = require('fs');
const { Client } = require('@elastic/elasticsearch');
const config = require('../config/config');

const client = new Client({
  node: config.es.node,
  auth: config.es.auth,
});

async function ingestToES() {
  const raw = fs.readFileSync(config.files.exportJson, 'utf-8');
  const docs = JSON.parse(raw);

  if (docs.length === 0) {
    console.warn('No documents found in export file. Nothing to ingest.');
    return;
  }

  // Build the bulk request body: one action line + one document line per record.
  // airportCode is used as the ES _id so re-running ingestion is idempotent (upsert-like).
  const bulkBody = docs.flatMap((doc) => [
    { index: { _index: config.es.index, _id: doc.airportCode } },
    doc,
  ]);

  const response = await client.bulk({ refresh: true, body: bulkBody });

  if (response.errors) {
    const failed = response.items.filter((item) => item.index && item.index.error);
    console.error(`Bulk ingest completed with ${failed.length} errors.`);
    console.error(JSON.stringify(failed.slice(0, 5), null, 2));
    process.exitCode = 1;
  } else {
    console.log(`Successfully ingested ${docs.length} documents into index "${config.es.index}"`);
  }
}

if (require.main === module) {
  ingestToES().catch((err) => {
    console.error('ingestToES failed:', err);
    process.exit(1);
  });
}

module.exports = ingestToES;
