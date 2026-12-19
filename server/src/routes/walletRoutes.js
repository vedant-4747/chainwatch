const express = require('express');
const { rateLimit } = require('express-rate-limit');
const walletController = require('../controllers/walletController');
const { authenticate } = require('../middleware/authenticate');
const validateRequest = require('../middleware/validation');

const router = express.Router();
const syncLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Too many wallet sync requests' },
  },
});

router.use(authenticate);
router.get('/', walletController.listWallets);
router.post('/', walletController.createWalletValidation, validateRequest, walletController.addWallet);
router.patch(
  '/:walletId',
  walletController.renameWalletValidation,
  validateRequest,
  walletController.renameWallet,
);
router.delete('/:walletId', walletController.walletIdValidation, validateRequest, walletController.deleteWallet);
router.post(
  '/:walletId/sync',
  walletController.walletIdValidation,
  validateRequest,
  syncLimiter,
  walletController.syncWallet,
);

module.exports = router;
