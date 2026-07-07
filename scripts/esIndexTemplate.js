// scripts/esIndexTemplate.js
// Defines an index template so that the "airports" index (and any future
// index matching the pattern) always gets consistent field types and analyzers,
// regardless of what Elasticsearch would have guessed via dynamic mapping.
//
// Usage: node scripts/esIndexTemplate.js

const { Client } = require('@elastic/elasticsearch');
const config = require('../config/config');

const client = new Client({
  node: config.es.node,
  auth: config.es.auth,
});

const TEMPLATE_NAME = `${config.es.index}-template`;

const indexTemplateBody = {
  index_patterns: [`${config.es.index}*`],
  template: {
    settings: {
      number_of_shards: 1,
      number_of_replicas: 1,
      analysis: {
        analyzer: {
          // Custom analyzer for free-text name fields: lowercase + folds accents
          // (e.g. "Aarhus" vs "aarhus", "Cote d'Ivoire" style diacritics).
          name_analyzer: {
            type: 'custom',
            tokenizer: 'standard',
            filter: ['lowercase', 'asciifolding'],
          },
        },
      },
    },
    mappings: {
      properties: {
        cityName: {
          type: 'text',
          analyzer: 'name_analyzer',
          fields: {
            keyword: { type: 'keyword', ignore_above: 256 },
          },
        },
        airportCode: {
          // Codes are short, exact-match, used for filtering/sorting -> keyword only.
          type: 'keyword',
        },
        airportName: {
          type: 'text',
          analyzer: 'name_analyzer',
          fields: {
            keyword: { type: 'keyword', ignore_above: 256 },
          },
        },
        countryName: {
          type: 'text',
          analyzer: 'name_analyzer',
          fields: {
            keyword: { type: 'keyword', ignore_above: 256 },
          },
        },
        countryAbbrev: {
          type: 'keyword',
        },
        worldAreaCode: {
          type: 'integer',
        },
      },
    },
  },
  _meta: {
    description: 'Index template for airport reference data (city, code, name, country, WAC).',
  },
};

async function createIndexTemplate() {
  await client.indices.putIndexTemplate({
    name: TEMPLATE_NAME,
    body: indexTemplateBody,
  });
  console.log(`Index template "${TEMPLATE_NAME}" created/updated for pattern "${config.es.index}*"`);
}

if (require.main === module) {
  createIndexTemplate().catch((err) => {
    console.error('esIndexTemplate failed:', err);
    process.exit(1);
  });
}

module.exports = createIndexTemplate;
