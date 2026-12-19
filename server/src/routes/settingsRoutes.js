const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const settingsController = require('../controllers/settingsController');
const validateRequest = require('../middleware/validation');

const router = express.Router();

router.use(authenticate);
router.get('/', settingsController.getSettings);
router.patch(
  '/threshold',
  settingsController.thresholdValidation,
  validateRequest,
  settingsController.setThreshold,
);

module.exports = router;
