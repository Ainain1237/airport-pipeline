// wrapper.js
// Consolidates the full pipeline into one run:
//   1. Import CSV -> MongoDB
//   2. Export MongoDB -> JSON
//   3. Create/update ES index template
//   4. Ingest JSON -> Elasticsearch
//
// Usage: node wrapper.js
// (This is the script cron will call on a schedule - see cron/README.md)

const fs = require('fs');
const path = require('path');

const importToMongo = require('./scripts/importToMongo');
const exportFromMongo = require('./scripts/exportFromMongo');
const createIndexTemplate = require('./scripts/esIndexTemplate');
const ingestToES = require('./scripts/ingestToES');

const LOG_DIR = path.resolve(__dirname, 'logs');
const LOG_FILE = path.join(LOG_DIR, 'pipeline.log');

function log(message) {
  const line = `[${new Date().toISOString()}] ${message}`;
  console.log(line);
  if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });
  fs.appendFileSync(LOG_FILE, line + '\n');
}

async function runPipeline() {
  const steps = [
    { name: 'Import CSV -> MongoDB', fn: importToMongo },
    { name: 'Export MongoDB -> JSON', fn: exportFromMongo },
    { name: 'Create/Update ES index template', fn: createIndexTemplate },
    { name: 'Ingest JSON -> Elasticsearch', fn: ingestToES },
  ];

  log('=== Pipeline run started ===');

  for (const step of steps) {
    const start = Date.now();
    try {
      log(`-> Starting: ${step.name}`);
      await step.fn();
      log(`   Done (${Date.now() - start}ms): ${step.name}`);
    } catch (err) {
      log(`   FAILED: ${step.name} - ${err.message}`);
      log('=== Pipeline run aborted ===');
      // Non-zero exit code so cron / monitoring can detect failure.
      process.exit(1);
    }
  }

  log('=== Pipeline run completed successfully ===');
}

if (require.main === module) {
  runPipeline();
}

module.exports = runPipeline;
