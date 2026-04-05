const express = require('express');
const User = require('../models/User');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

router.get('/profile', async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-passwordHash');
    res.json(user);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.patch('/profile', async (req, res) => {
  try {
    const { assistantName, avatarUrl, soulData, voiceProfile, conversationStyle, theme } = req.body;
    const update = {};
    if (assistantName !== undefined) update.assistantName = assistantName;
    if (avatarUrl !== undefined) update.avatarUrl = avatarUrl;
    if (soulData !== undefined) update.soulData = soulData;
    if (voiceProfile !== undefined) update.voiceProfile = voiceProfile;
    if (conversationStyle !== undefined) update.conversationStyle = conversationStyle;
    if (theme !== undefined) update.theme = theme;
    const user = await User.findByIdAndUpdate(req.user._id, { $set: update }, { new: true }).select('-passwordHash');
    res.json(user);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
