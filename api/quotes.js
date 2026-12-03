const adapt = require('./_lib/adapt');
const { handler } = require('../netlify/functions/quotes');

module.exports = adapt(handler);
