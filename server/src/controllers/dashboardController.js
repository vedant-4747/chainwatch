const { authenticate } = require('../middleware/authenticate');
const asyncHandler = require('../utils/asyncHandler');
const { getDashboardSummary } = require('../services/transactionQueryService');

const getSummary = asyncHandler(async (req, res) => {
  const summary = await getDashboardSummary(req.userId);
  return res.status(200).json({ success: true, data: summary });
});

module.exports = { authenticate, getSummary };
