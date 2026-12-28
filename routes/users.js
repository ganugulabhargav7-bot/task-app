const express = require('express');
const { User, Task } = require('../models');

const router = express.Router();

router.get('/', async (req, res) => {
  res.json(await User.find().select('name email role createdAt').sort('createdAt'));
});

router.delete('/:id', async (req, res) => {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ error: 'You cannot delete yourself' });
  }
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  await Task.deleteMany({ owner: user.id });
  res.json({ message: 'User deleted' });
});

module.exports = router;
