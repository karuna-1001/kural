const { ipKeyGenerator } = require('express-rate-limit');

// Whose requests a rate limit counts together. On Render every request comes through Cloudflare and
// then a few proxies of Render's, so req.ip is one of those, shared by all visitors. Cloudflare
// writes the visitor's address in this header itself, whatever the visitor sent. Elsewhere anyone
// could send the header, so it is not used
const visitor = (req) => ipKeyGenerator((process.env.RENDER && req.get('CF-Connecting-IP')) || req.ip);

module.exports = visitor;
