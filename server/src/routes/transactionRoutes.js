const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const transactionController = require('../controllers/transactionController');
const validateRequest = require('../middleware/validation');

const router = express.Router();

router.use(authenticate);
router.get(
  '/',
  transactionController.filterValidation,
  validateRequest,
  transactionController.listTransactions,
);

module.exports = router;
