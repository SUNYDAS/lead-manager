require('dotenv').config();
const mongoose = require('mongoose');
const Client = require('./src/models/Client.model');
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log((await Client.findOne({ name: 'Acme Realty' })).apiKey);
  await mongoose.disconnect();
})();
