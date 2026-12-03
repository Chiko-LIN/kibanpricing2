const adapt = require('./_lib/adapt');
const { handler } = require('../netlify/functions/exchange-rate');

module.exports = adapt(handler);
