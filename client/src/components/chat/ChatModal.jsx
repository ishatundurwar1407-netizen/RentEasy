import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Send,
  Image as ImageIcon,
  CheckCheck,
  Clock,
  Sparkles,
  User,
  ShieldCheck,
  Building2,
  Paperclip,
  Smile,
  PhoneCall,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getSocket } from '../../services/socket';
import chatService from '../../services/chatService';
import showToast from '../common/Toast';
import Button from '../common/Button';

const QUICK_QUESTIONS = [
  'Is this room available for immediate move-in?',
  'Can I schedule an in-person visit this weekend?',
  'Are electricity, water, and WiFi included in rent?',
  'What are the curfew and visitor rules for students?',
];

const ChatModal = ({ isOpen, onClose, listing = {} }) => {
  const { user, isAuthenticated } = useAuth();
  const socket = getSocket();

  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [showAttachmentInput, setShowAttachmentInput] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isHostTyping, setIsHostTyping] = useState(false);
  const [hostOnline, setHostOnline] = useState(true);

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const provider = listing.provider || {};
  const providerId = provider._id || provider.id;
  const providerName = provider.name || 'Property Host';
  const providerPhone = provider.phone || '9876543210';

  // Scroll to bottom whenever messages update
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isHostTyping]);

  // Load or start conversation when modal opens
  useEffect(() => {
    if (!isOpen || !isAuthenticated || !providerId) return;

    let isMounted = true;
    setIsLoading(true);

    const initChat = async () => {
      try {
        const res = await chatService.startConversation({
          recipientId: providerId,
          listingId: listing._id,
        });

        if (isMounted && res.conversation) {
          setConversation(res.conversation);

          // Fetch message history
          const hist = await chatService.getConversationMessages(res.conversation._id);
          if (isMounted) {
            setMessages(hist.messages || []);
          }

          // Join conversation socket room
          socket.emit('join_conversation', res.conversation._id);

          // Tell socket we are authenticated user
          if (user?.id || user?._id) {
            socket.emit('join_user', user.id || user._id);
          }
        }
      } catch (err) {
        console.warn('Chat init error:', err.message);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    initChat();

    // Socket.io real-time listeners
    const handleNewMessage = (newMsg) => {
      setMessages((prev) => {
        // Prevent duplicate append
        if (prev.some((m) => m._id === newMsg._id)) return prev;
        return [...prev, newMsg];
      });
      // Mark read if it was received from other user
      if (newMsg.sender?._id !== (user?.id || user?._id) && conversation?._id) {
        chatService.markAsRead(conversation._id).catch(() => {});
      }
    };

    const handleUserTyping = (data) => {
      if (data.userId !== (user?.id || user?._id)) {
        setIsHostTyping(true);
      }
    };

    const handleUserStopTyping = (data) => {
      if (data.userId !== (user?.id || user?._id)) {
        setIsHostTyping(false);
      }
    };

    const handlePresence = (data) => {
      if (data.userId === providerId) {
        setHostOnline(data.isOnline);
      }
    };

    socket.on('new_message', handleNewMessage);
    socket.on('user_typing', handleUserTyping);
    socket.on('user_stop_typing', handleUserStopTyping);
    socket.on('user_presence_change', handlePresence);

    return () => {
      isMounted = false;
      if (conversation?._id) {
        socket.emit('leave_conversation', conversation._id);
      }
      socket.off('new_message', handleNewMessage);
      socket.off('user_typing', handleUserTyping);
      socket.off('user_stop_typing', handleUserStopTyping);
      socket.off('user_presence_change', handlePresence);
    };
  }, [isOpen, isAuthenticated, providerId, listing._id]);

  // Handle typing indicator emission
  const handleInputChange = (e) => {
    setInputValue(e.target.value);

    if (!conversation?._id) return;

    socket.emit('typing', {
      conversationId: conversation._id,
      userId: user?.id || user?._id,
      userName: user?.name,
    });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop_typing', {
        conversationId: conversation._id,
        userId: user?.id || user?._id,
      });
    }, 1500);
  };

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!inputValue.trim() && !attachmentUrl.trim()) return;

    if (!isAuthenticated) {
      showToast.error('Please sign in to send messages.');
      return;
    }

    if (!conversation?._id) {
      showToast.error('Chat session connecting... please try again in a moment.');
      return;
    }

    const content = inputValue.trim();
    const attachments = attachmentUrl.trim() ? [attachmentUrl.trim()] : [];

    setInputValue('');
    setAttachmentUrl('');
    setShowAttachmentInput(false);

    try {
      socket.emit('stop_typing', {
        conversationId: conversation._id,
        userId: user?.id || user?._id,
      });

      const res = await chatService.sendMessage(conversation._id, {
        content,
        attachments,
      });

      if (res?.message) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === res.message._id)) return prev;
          return [...prev, res.message];
        });
      }
    } catch (err) {
      showToast.error(err.message || 'Failed to send message.');
    }
  };

  const handleQuickQuestionClick = (q) => {
    setInputValue(q);
  };

  const handleOpenWhatsApp = () => {
    const text = encodeURIComponent(
      `Hi ${providerName}, I found your property "${listing.title}" on RentEasy (https://renteasy.in/listings/${listing._id}). I would like to inquire about room availability and rules.`
    );
    window.open(`https://wa.me/91${providerPhone}?text=${text}`, '_blank');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col h-[600px] max-h-[90vh] overflow-hidden"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-2xl bg-brand-blue text-white flex items-center justify-center font-bold text-sm shadow-xs">
                {providerName.charAt(0)}
              </div>
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-900 ${
                  hostOnline ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
                title={hostOnline ? 'Online' : 'Offline'}
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">
                  {providerName}
                </h3>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 bg-blue-100 dark:bg-blue-950/60 text-brand-blue rounded">
                  Verified Host
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                {listing.title || 'RentEasy Property'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleOpenWhatsApp}
              className="p-2 rounded-xl text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
              title="Chat on WhatsApp"
            >
              <PhoneCall className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Message Stream */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/30 dark:bg-slate-900/40">
          {/* Property Context Pill */}
          <div className="p-2.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/40 flex items-center justify-between text-xs text-slate-700 dark:text-slate-300">
            <div className="flex items-center gap-2 line-clamp-1">
              <Building2 className="w-4 h-4 text-brand-blue shrink-0" />
              <span className="font-semibold line-clamp-1">{listing.title}</span>
            </div>
            <span className="font-bold text-brand-blue shrink-0 ml-2">
              ₹{Number(listing.price || 0).toLocaleString('en-IN')}/mo
            </span>
          </div>

          {/* Quick Question Chips (shown if few messages) */}
          {messages.length <= 1 && (
            <div className="pt-2">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Suggested Questions
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_QUESTIONS.map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleQuickQuestionClick(q)}
                    className="text-xs px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-brand-blue hover:text-brand-blue transition-all text-left shadow-2xs"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="py-8 text-center text-xs text-slate-400 animate-pulse">
              Connecting real-time chat with host...
            </div>
          )}

          {/* Message Bubbles */}
          {messages.map((msg) => {
            const currentUserId = user?.id || user?._id;
            const isMe =
              msg.sender?._id === currentUserId ||
              msg.sender === currentUserId ||
              msg.sender?.id === currentUserId;

            return (
              <div
                key={msg._id || Math.random()}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl p-3 text-xs leading-relaxed shadow-xs ${
                    isMe
                      ? 'bg-brand-blue text-white rounded-tr-xs'
                      : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200/80 dark:border-slate-700/80 rounded-tl-xs'
                  }`}
                >
                  {/* Text content */}
                  {msg.content && <p className="whitespace-pre-wrap">{msg.content}</p>}

                  {/* Attachments */}
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {msg.attachments.map((url, i) => (
                        <img
                          key={i}
                          src={url}
                          alt="Attachment"
                          className="max-h-48 w-full object-cover rounded-xl border border-black/10"
                        />
                      ))}
                    </div>
                  )}

                  {/* Timestamp & read status */}
                  <div
                    className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${
                      isMe ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    <span>
                      {new Date(msg.createdAt || Date.now()).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {isMe && <CheckCheck className="w-3 h-3 text-blue-200" />}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Live Typing Indicator */}
          {isHostTyping && (
            <div className="flex items-center gap-1.5 text-xs text-slate-400 italic bg-white dark:bg-slate-800 px-3 py-1.5 rounded-full w-fit shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-brand-orange animate-ping" />
              <span>{providerName} is typing...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Attachment URL Input Drawer */}
        {showAttachmentInput && (
          <div className="p-3 bg-slate-100 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700 flex items-center gap-2 text-xs">
            <ImageIcon className="w-4 h-4 text-brand-blue shrink-0" />
            <input
              type="url"
              placeholder="Paste image URL (https://images.unsplash.com/...)"
              value={attachmentUrl}
              onChange={(e) => setAttachmentUrl(e.target.value)}
              className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-brand-blue"
            />
            <button
              type="button"
              onClick={() => setShowAttachmentInput(false)}
              className="text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Footer Input Area */}
        <form
          onSubmit={handleSendMessage}
          className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2"
        >
          <button
            type="button"
            onClick={() => setShowAttachmentInput(!showAttachmentInput)}
            className="p-2 text-slate-400 hover:text-brand-blue hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors shrink-0"
            title="Attach image link"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          <input
            type="text"
            placeholder={`Message ${providerName}...`}
            value={inputValue}
            onChange={handleInputChange}
            className="flex-1 bg-slate-100 dark:bg-slate-800/60 text-slate-900 dark:text-white rounded-2xl px-4 py-2.5 text-xs border border-transparent focus:border-brand-blue focus:bg-white dark:focus:bg-slate-800 focus:outline-none transition-all"
          />

          <button
            type="submit"
            disabled={!inputValue.trim() && !attachmentUrl.trim()}
            className="w-9 h-9 rounded-2xl bg-brand-blue hover:bg-brand-blueHover disabled:opacity-40 disabled:hover:bg-brand-blue text-white flex items-center justify-center transition-all shadow-xs shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </motion.div>
    </div>
  );
};

export default ChatModal;
