const express = require('express');
const demoController = require('../controllers/demoController');
const validateRequest = require('../middleware/validation');

const router = express.Router();

router.get('/transactions', demoController.transactionValidation, validateRequest, demoController.listTransactions);
router.get('/dashboard', demoController.getDashboard);

module.exports = router;
