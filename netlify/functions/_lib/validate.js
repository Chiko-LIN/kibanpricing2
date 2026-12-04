// Strict allow-list validation for quote parameters. Anything not listed here is dropped.
const ENUMS = {
  layer: [1, 2, 4, 6, 8, 10],
  thickness: [0.4, 0.6, 0.8, 1, 1.2, 1.6, 2],
  outer_cu: ['0.5', '1', '2', '3'],
  color: ['Green', 'Red', 'Blue', 'Black', 'White', 'Yellow'],
  surface_finish: ['HASL Lead Free', 'HASL with Lead', 'ENIG', 'OSP'],
  line_weight: ['3/3mil', '4/4mil', '5/5mil', '6/6mil', '8/8mil']
};
const REQUIRED = ['length', 'width', 'qty', 'layer', 'thickness'];

// Returns { params } on success or { error } describing the first problem.
function validateQuoteParams(input) {
  const out = {};
  const num = (v) => (typeof v === 'number' ? v : (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v.trim()) ? parseFloat(v) : NaN));

  for (const k of ['length', 'width']) {
    if (input[k] === undefined) continue;
    const n = num(input[k]);
    if (!(n >= 1 && n <= 1000)) return { error: `Invalid ${k}` };
    out[k] = n;
  }
  if (input.qty !== undefined) {
    const n = num(input.qty);
    if (!(Number.isInteger(n) && n >= 1 && n <= 100000)) return { error: 'Invalid qty' };
    out.qty = n;
  }
  for (const k of ['layer', 'thickness']) {
    if (input[k] === undefined) continue;
    const n = num(input[k]);
    if (!ENUMS[k].includes(n)) return { error: `Invalid ${k}` };
    out[k] = n;
  }
  for (const k of ['outer_cu', 'color', 'surface_finish', 'line_weight']) {
    if (input[k] === undefined) continue;
    const v = String(input[k]);
    if (!ENUMS[k].includes(v)) return { error: `Invalid ${k}` };
    out[k] = v;
  }
  for (const k of REQUIRED) if (out[k] === undefined) return { error: `Missing ${k}` };
  return { params: out };
}

module.exports = { validateQuoteParams, ENUMS };
