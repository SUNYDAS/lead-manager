const bcrypt = require('bcryptjs');
const { Types } = require('mongoose');
const Client = require('../models/Client.model');

// Every sensitive action on a client funnels through here. Resolves the client
// and checks the access key in one step, so a caller can never act on a tenant
// without presenting it. Returns the client, or null after sending the response.
async function loadClientWithAccessKey(req, res) {
  // An id from the URL is caller-controlled: hand a malformed one straight to
  // mongoose and it throws a CastError rather than returning nothing.
  const client = Types.ObjectId.isValid(req.params.id) ? await Client.findById(req.params.id) : null;
  if (!client) {
    res.status(404).json({ error: 'Not Found' });
    return null;
  }

  // Legacy clients created before access keys existed have no hash yet. They
  // stay locked until an admin sets one via POST /clients/:id/access-key.
  if (!client.accessKeyHash) {
    res.status(409).json({ error: 'This client has no access key yet — set one before continuing' });
    return null;
  }

  const accessKey = req.body?.accessKey;
  if (!accessKey || typeof accessKey !== 'string') {
    res.status(400).json({ error: 'accessKey is required' });
    return null;
  }

  if (!(await bcrypt.compare(accessKey, client.accessKeyHash))) {
    res.status(403).json({ error: 'Incorrect access key' });
    return null;
  }

  return client;
}

module.exports = { loadClientWithAccessKey };
