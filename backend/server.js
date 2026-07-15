// Ulazna tačka aplikacije.
// Učitava promenljive okruženja iz .env, uvozi Express app i pokreće server.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true });
const app = require('./src/app');

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`Queen Tracker backend sluša na http://localhost:${PORT}`);
});
