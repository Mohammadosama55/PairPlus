const express = require('express');
const Memory = require('../models/Memory');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const list = await Memory.find({ userId: req.user._id }).sort({ updatedAt: -1 });
    res.json(list);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { category, key, value } = req.body;
    if (!key || !value) return res.status(400).json({ error: 'key and value required' });
    const mem = await Memory.findOneAndUpdate(
      { userId: req.user._id, key },
      { category: category || 'personal', value },
      { upsert: true, new: true }
    );
    res.status(201).json(mem);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await Memory.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
