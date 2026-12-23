// /academy and /lab (vercel.json rewrites). Served by a function, not as static files, so they're never cached
// and a change goes live for everyone at once.
const fs = require('node:fs');
const path = require('node:path');
module.exports = (req, res) => {
  const page = req.query.page === 'lab' ? 'lab' : 'academy';
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.status(200).end(fs.readFileSync(path.join(process.cwd(), 'launch', page + '-open.html')));
};
