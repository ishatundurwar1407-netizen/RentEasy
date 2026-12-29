const express = require('express');
const {
  getPosts,
  createPost,
  toggleLike,
  addComment,
  reportPost,
  deletePost,
} = require('../controllers/community.controller');
const { protect, optionalAuth } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/', optionalAuth, getPosts);
router.post('/', protect, createPost);
router.post('/:id/like', protect, toggleLike);
router.post('/:id/comments', protect, addComment);
router.post('/:id/report', protect, reportPost);
router.delete('/:id', protect, deletePost);

module.exports = router;
