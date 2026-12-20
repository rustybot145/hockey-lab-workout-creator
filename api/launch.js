const fs = require('node:fs');
const path = require('node:path');
const opensAt = Date.parse('2026-12-20T12:00:00-08:00');
module.exports = (req, res) => {
  const page = req.query.page === 'lab' ? 'lab' : 'academy';
  const version = Date.now() >= opensAt ? 'open' : 'waitlist';
  const file = path.join(process.cwd(), 'launch', page + '-' + version + '.html');
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.setHeader('Cache-Control','private, no-store, max-age=0');
  res.status(200).end(fs.readFileSync(file));
};
