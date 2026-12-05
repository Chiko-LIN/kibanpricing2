const adapt = require('./_lib/adapt');
const { handler } = require('../netlify/functions/contact');

module.exports = adapt(handler);
