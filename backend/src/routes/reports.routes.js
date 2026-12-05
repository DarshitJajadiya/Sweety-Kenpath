const express = require('express');
const requireAuth = require('../middleware/requireAuth');
const { getReports } = require('../controllers/reports.controller');

const router = express.Router();

router.use(requireAuth);

router.get('/', getReports);

module.exports = router;
