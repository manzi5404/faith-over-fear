const crypto = require('crypto');

// Kigali dates, both ends included. Change the rule here only.
const SCHEDULE = [
  { from: '2026-12-27', to: '2026-12-31', min: 1, max: 15 },
  { from: '2027-01-01', to: '2027-01-02', min: 18, max: 20 },
  { from: '2027-01-03', to: '2027-01-08', min: 1, max: 9 },
];

function getDiscount(product, now = new Date()) {
  const full = Number(product.price) || 0;
  const today = new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const range = SCHEDULE.find((r) => today >= r.from && today <= r.to);
  if (!range) return { percent: 0, originalPrice: full, price: full };

  const secret = process.env.DISCOUNT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const hash = crypto.createHmac('sha256', secret).update(`${product.id}:${today}`).digest();
  const percent = range.min + (hash.readUInt32BE(0) % (range.max - range.min + 1));
  const price = Math.round((full * (100 - percent)) / 1000) * 10;
  return { percent, originalPrice: full, price };
}

module.exports = { getDiscount };
