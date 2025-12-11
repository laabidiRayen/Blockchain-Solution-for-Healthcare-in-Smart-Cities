const express = require('express');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;
const root = path.resolve(__dirname, '..', 'frontend');

app.use(express.static(root));

app.listen(port, '127.0.0.1', () => {
  console.log(`Serving ${root} at http://127.0.0.1:${port}`);
});

process.on('uncaughtException', (err) => {
  console.error('Server error:', err && err.stack ? err.stack : err);
  process.exit(1);
});
