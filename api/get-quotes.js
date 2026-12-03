const adapt = require('./_lib/adapt');
const { handler } = require('../netlify/functions/get-quotes');

module.exports = adapt(handler);
