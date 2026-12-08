const NodeCache = require('node-cache');

// 60-second TTL for frequently read endpoints such as GET /api/v1/hubs
const cache = new NodeCache({ stdTTL: 60 });

module.exports = cache;
