// quick checkGridFS.js
const mongoose = require('mongoose');
require('dotenv').config();

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection.db;
  const collections = await db.listCollections().toArray();
  console.log('collections:', collections.map(c => c.name));
  process.exit(0);
}
run().catch(e => { console.error(e); process.exit(1); });
