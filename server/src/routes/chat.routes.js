const express = require('express');
const {
  startConversation,
  getMyConversations,
  getConversationMessages,
  sendMessage,
  markConversationAsRead,
} = require('../controllers/chat.controller');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(protect); // All chat routes require authentication

router.post('/conversations', startConversation);
router.get('/conversations', getMyConversations);
router.get('/conversations/:id/messages', getConversationMessages);
router.post('/conversations/:id/messages', sendMessage);
router.patch('/conversations/:id/read', markConversationAsRead);

module.exports = router;
