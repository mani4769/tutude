const express = require('express');
const Event = require('../models/Event');

const router = express.Router();

// GET /api/reports - Generate proctoring report
router.get('/', async (req, res) => {
  try {
    const events = await Event.find().sort({ timestamp: 1 });
    const startTime = events.length > 0 ? events[0].timestamp : new Date();
    const endTime = events.length > 0 ? events[events.length - 1].timestamp : new Date();
    const duration = (endTime - startTime) / 1000 / 60; // minutes

    const focusLossCount = events.filter(e => e.message.includes('looking away')).length;
    const noFaceCount = events.filter(e => e.message.includes('No face')).length;
    const objectDetections = events.filter(e => e.message.includes('detected')).length;

    const deductions = (focusLossCount * 5) + (noFaceCount * 10) + (objectDetections * 10);
    const integrityScore = Math.max(0, 100 - deductions);

    const report = {
      candidateName: 'John Doe', // Placeholder
      interviewDuration: duration.toFixed(2) + ' minutes',
      focusLossCount,
      suspiciousEvents: noFaceCount + objectDetections,
      integrityScore,
      events,
    };

    res.json(report);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
