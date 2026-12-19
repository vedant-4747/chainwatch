const { query } = require('express-validator');
const { getDemoDashboard, getDemoTransactions } = require('../services/demoService');
const asyncHandler = require('../utils/asyncHandler');

const transactionValidation = [
  query('page').optional().isInt({ min: 1, max: 1000000 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isIn(['success', 'failed', 'pending']),
  query('direction').optional().isIn(['incoming', 'outgoing', 'internal']),
  query('flagged').optional().isIn(['true', 'false']),
];

const listTransactions = asyncHandler(async (req, res) => {
  const result = getDemoTransactions(req.query);
  return res.status(200).json({ success: true, data: { ...result, synthetic: true, source: 'demo' } });
});

const getDashboard = asyncHandler(async (req, res) => {
  return res.status(200).json({ success: true, data: getDemoDashboard() });
});

module.exports = { getDashboard, listTransactions, transactionValidation };
