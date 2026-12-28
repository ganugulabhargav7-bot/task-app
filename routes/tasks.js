const express = require('express');
const { Task } = require('../models');

const router = express.Router();

// Users can only touch their own tasks; admins can touch all of them.
const allowed = (req) => (req.user.role === 'admin' ? {} : { owner: req.user.id });

// Create
router.post('/', async (req, res) => {
  const task = await Task.create({ title: req.body.title, owner: req.user.id });
  await task.populate('owner', 'name');
  res.status(201).json(task);
});

// Read all
router.get('/', async (req, res) => {
  res.json(await Task.find(allowed(req)).populate('owner', 'name').sort('-createdAt'));
});

// Read one
router.get('/:id', async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, ...allowed(req) }).populate('owner', 'name');
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json(task);
});

// Update
router.put('/:id', async (req, res) => {
  const { title, done } = req.body;
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, ...allowed(req) },
    { $set: { title, done } }, // fields left out of the request are not changed
    { returnDocument: 'after', runValidators: true, omitUndefined: true },
  ).populate('owner', 'name');
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json(task);
});

// Delete
router.delete('/:id', async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, ...allowed(req) });
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json({ message: 'Task deleted' });
});

module.exports = router;
