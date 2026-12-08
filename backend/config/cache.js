const NodeCache = require('node-cache');

const responseCache = new NodeCache({ stdTTL: 60 });

module.exports = responseCache;
