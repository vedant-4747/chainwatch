const { body } = require('express-validator');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { updateThreshold } = require('../services/transactionQueryService');

const thresholdValidation = [
  body('thresholdEth')
    .isString()
    .matches(/^(?:0|[1-9]\d{0,35})(?:\.\d{1,18})?$/)
    .withMessage('thresholdEth must be a non-negative ETH value with up to 18 decimal places'),
];

async function getSettings(req, res) {
  const user = await User.findById(req.userId).select('thresholdEth');
  if (!user) throw new AppError('User account was not found', 404, 'USER_NOT_FOUND');
  return res.status(200).json({ success: true, data: { thresholdEth: user.thresholdEth } });
}

async function setThreshold(req, res) {
  const user = await updateThreshold(req.userId, req.body.thresholdEth);
  return res.status(200).json({
    success: true,
    data: { thresholdEth: user.thresholdEth },
  });
}

module.exports = {
  getSettings: asyncHandler(getSettings),
  setThreshold: asyncHandler(setThreshold),
  thresholdValidation,
};
