const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  type: { type: String, required: true }, // e.g., 'focus_loss', 'object_detected', 'no_face'
  message: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  candidateId: { type: String, default: 'default' }, // For multiple candidates
});

module.exports = mongoose.model('Event', eventSchema);
