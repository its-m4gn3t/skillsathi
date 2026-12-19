const express = require('express');
const { protect } = require('../middlewares/auth');
const { authorize } = require('../middlewares/role');
const { runTurn, getSummary, generateGuruDraft } = require('../services/ai/engine');

const router = express.Router();

router.post('/tutor/turn', protect, (req, res) => {
  const idempotencyKey = req.get('Idempotency-Key');
  runTurn({ user: req.user, payload: req.body || {}, idempotencyKey })
    .then((data) => res.json(data))
    .catch((error) => {
      if (error && error.statusCode) {
        const body = { message: error.message, code: error.code || 'ERROR' };
        if (error.refundTransactionId) body.refundTransactionId = error.refundTransactionId;
        return res.status(error.statusCode).json(body);
      }
      return res.status(500).json({ message: 'AI turn failed', code: 'INTERNAL_ERROR' });
    });
});

router.get('/sessions/:id/summary', protect, (req, res) => {
  getSummary(req.user, req.params.id)
    .then((data) => res.json(data))
    .catch((error) => {
      if (error && error.statusCode) return res.status(error.statusCode).json({ message: error.message, code: error.code || 'ERROR' });
      return res.status(500).json({ message: 'Summary failed', code: 'INTERNAL_ERROR' });
    });
});

router.post('/guru-copilot/draft', protect, authorize('Guru'), (req, res) => {
  generateGuruDraft(req.user, req.body || {})
    .then((data) => res.json(data))
    .catch((error) => {
      if (error && error.statusCode) return res.status(error.statusCode).json({ message: error.message, code: error.code || 'ERROR' });
      return res.status(500).json({ message: 'Guru copilot draft failed', code: 'INTERNAL_ERROR' });
    });
});

module.exports = router;
