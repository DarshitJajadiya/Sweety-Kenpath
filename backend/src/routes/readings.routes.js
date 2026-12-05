const express = require('express');
const requireAuth = require('../middleware/requireAuth');
const {
  listReadings,
  createReading,
  updateReading,
  deleteReading,
} = require('../controllers/readings.controller');

const router = express.Router();

// Every readings route needs a logged-in user
router.use(requireAuth);

router.get('/', listReadings);
router.post('/', createReading);
router.put('/:id', updateReading);
router.delete('/:id', deleteReading);

module.exports = router;
