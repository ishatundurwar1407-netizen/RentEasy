import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  MessageSquare,
  Send,
  Search,
  Building2,
  CheckCheck,
  ArrowLeft,
  ExternalLink,
} from 'lucide-react';
import chatService from '../../../services/chatService';
import { getSocket } from '../../../services/socket';
import { EmptyState } from '../../../components/common/EmptyState';
import showToast from '../../../components/common/Toast';

const formatTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
};

const formatDateShort = (value) => {
  if (!value) return '';
  const date = new Date(value);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return formatTime(value);
  }
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

const MessagesTab = ({
  user,
  subtitle = 'Direct real-time inbox connected to RentEasy hosts.',
  emptyDescription = "Open any listing and click 'Chat Host' to start a real-time conversation with the property owner.",
  searchPlaceholder = 'Search hosts or listings...',
  peerLabel = 'Host',
  showBrowseButton = true,
}) => {
  const currentUserId = user?.id || user?._id;
  const socket = getSocket();

  const [conversations, setConversations] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [inputText, setInputText] = useState('');
  const [search, setSearch] = useState('');
  const [otherTyping, setOtherTyping] = useState(false);

  const messagesEndRef = useRef(null);
  const typingTimerRef = useRef(null);

  const getOtherParticipant = (conv) => {
    if (!conv?.participants) return {};
    return (
      conv.participants.find((p) => String(p._id || p.id) !== String(currentUserId)) ||
      conv.participants[0] ||
      {}
    );
  };

  const fetchConversations = async () => {
    setLoadingConvs(true);
    try {
      const data = await chatService.getMyConversations();
      setConversations(data.conversations || []);
    } catch (err) {
      showToast.error(err.message || 'Could not load conversations.');
    } finally {
      setLoadingConvs(false);
    }
  };

  useEffect(() => {
    fetchConversations();
    if (currentUserId) {
      socket.emit('join_user', currentUserId);
    }
  }, [currentUserId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, otherTyping]);

  // Load selected conversation messages & join Socket.io room
  useEffect(() => {
    if (!selectedConv?._id) return;
    let mounted = true;
    setLoadingMsgs(true);
    setOtherTyping(false);

    chatService
      .getConversationMessages(selectedConv._id)
      .then((data) => {
        if (!mounted) return;
        setMessages(data.messages || []);
        setConversations((prev) =>
          prev.map((c) => (c._id === selectedConv._id ? { ...c, unreadCount: 0 } : c))
        );
      })
      .catch((err) => {
        showToast.error(err.message || 'Could not load messages.');
      })
      .finally(() => {
        if (mounted) setLoadingMsgs(false);
      });

    socket.emit('join_conversation', selectedConv._id);

    const onNewMessage = (msg) => {
      if (String(msg.conversation) !== String(selectedConv._id)) return;
      setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      setConversations((prev) =>
        prev.map((c) =>
          c._id === selectedConv._id
            ? {
                ...c,
                lastMessage: {
                  text: msg.content,
                  sender: msg.sender?._id || msg.sender,
                  sentAt: msg.createdAt,
                },
              }
            : c
        )
      );
      const senderId = msg.sender?._id || msg.sender;
      if (String(senderId) !== String(currentUserId)) {
        chatService.markAsRead(selectedConv._id).catch(() => {});
      }
    };

    const onTyping = (data) => {
      if (String(data.userId) !== String(currentUserId)) setOtherTyping(true);
    };

    const onStopTyping = (data) => {
      if (String(data.userId) !== String(currentUserId)) setOtherTyping(false);
    };

    socket.on('new_message', onNewMessage);
    socket.on('user_typing', onTyping);
    socket.on('user_stop_typing', onStopTyping);

    return () => {
      mounted = false;
      socket.off('new_message', onNewMessage);
      socket.off('user_typing', onTyping);
      socket.off('user_stop_typing', onStopTyping);
    };
  }, [selectedConv?._id, currentUserId]);

  const handleTypingChange = (val) => {
    setInputText(val);
    if (!selectedConv?._id || !currentUserId) return;
    socket.emit('typing', { conversationId: selectedConv._id, userId: currentUserId });
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socket.emit('stop_typing', { conversationId: selectedConv._id, userId: currentUserId });
    }, 1200);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const text = inputText.trim();
    if (!text || !selectedConv?._id) return;

    setSending(true);
    try {
      const data = await chatService.sendMessage(selectedConv._id, { content: text });
      setInputText('');
      if (data?.message) {
        setMessages((prev) =>
          prev.some((m) => m._id === data.message._id) ? prev : [...prev, data.message]
        );
        setConversations((prev) =>
          prev.map((c) =>
            c._id === selectedConv._id
              ? {
                  ...c,
                  lastMessage: {
                    text,
                    sender: currentUserId,
                    sentAt: data.message.createdAt || new Date().toISOString(),
                  },
                }
              : c
          )
        );
      }
      socket.emit('stop_typing', { conversationId: selectedConv._id, userId: currentUserId });
    } catch (err) {
      showToast.error(err.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const filteredConvs = conversations.filter((c) => {
    if (!search.trim()) return true;
    const other = getOtherParticipant(c);
    const haystack = `${other.name || ''} ${c.listing?.title || ''}`.toLowerCase();
    return haystack.includes(search.toLowerCase());
  });

  if (!loadingConvs && conversations.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Messages</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real-time chat with PG owners and service hosts.
          </p>
        </div>
        <EmptyState
          icon={MessageSquare}
          title="No conversations yet"
          description={emptyDescription}
          actionLabel={showBrowseButton ? 'Browse Listings' : undefined}
          onAction={
            showBrowseButton
              ? () => {
                  window.location.href = '/listings';
                }
              : undefined
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Messages</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {subtitle}
        </p>
      </div>

      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft overflow-hidden grid grid-cols-1 lg:grid-cols-12 h-[580px]">
        {/* Conversation List */}
        <div
          className={`lg:col-span-4 border-r border-slate-200 dark:border-slate-800 flex flex-col min-h-0 ${
            selectedConv ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="p-3 border-b border-slate-100 dark:border-slate-800">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {loadingConvs ? (
              <div className="p-6 text-center text-xs text-slate-400">Loading inbox...</div>
            ) : filteredConvs.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">No matching chats.</div>
            ) : (
              filteredConvs.map((conv) => {
                const other = getOtherParticipant(conv);
                const isSelected = selectedConv?._id === conv._id;
                return (
                  <button
                    key={conv._id}
                    type="button"
                    onClick={() => setSelectedConv(conv)}
                    className={`w-full text-left p-3.5 flex items-start gap-3 transition-colors ${
                      isSelected
                        ? 'bg-blue-50/80 dark:bg-blue-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-brand-blue text-white flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden">
                      {other.avatar ? (
                        <img src={other.avatar} alt={other.name} className="w-full h-full object-cover" />
                      ) : (
                        (other.name || 'H').charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {other.name || 'Host'}
                        </p>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {formatDateShort(conv.lastMessage?.sentAt || conv.updatedAt)}
                        </span>
                      </div>
                      {conv.listing?.title && (
                        <p className="text-[11px] text-brand-blue font-semibold truncate flex items-center gap-1">
                          <Building2 className="w-3 h-3 shrink-0" />
                          {conv.listing.title}
                        </p>
                      )}
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {conv.lastMessage?.text || 'No messages yet'}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-brand-orange text-white text-[10px] font-bold shrink-0">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Active Conversation Panel */}
        <div
          className={`lg:col-span-8 flex flex-col min-h-0 ${
            selectedConv ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {!selectedConv ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2">
              <MessageSquare className="w-10 h-10 text-slate-300 dark:text-slate-600" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                Select a conversation
              </p>
              <p className="text-xs text-slate-400">
                Choose a chat from the left to view messages and reply in real time.
              </p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              {(() => {
                const other = getOtherParticipant(selectedConv);
                return (
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => setSelectedConv(null)}
                        className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                        aria-label="Back to conversations"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <div className="w-9 h-9 rounded-xl bg-brand-blue text-white flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                        {other.avatar ? (
                          <img src={other.avatar} alt={other.name} className="w-full h-full object-cover" />
                        ) : (
                          (other.name || 'H').charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {other.name || 'Host'}
                        </p>
                        {selectedConv.listing?.title && (
                          <p className="text-[11px] text-slate-500 truncate">
                            {selectedConv.listing.title}
                          </p>
                        )}
                      </div>
                    </div>
                    {selectedConv.listing?._id && (
                      <Link
                        to={`/listings/${selectedConv.listing._id}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-brand-blue hover:underline shrink-0"
                      >
                        View Listing <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                );
              })()}

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/60 dark:bg-slate-950/40">
                {loadingMsgs ? (
                  <div className="text-center text-xs text-slate-400 py-8">Loading messages...</div>
                ) : messages.length === 0 ? (
                  <div className="text-center text-xs text-slate-400 py-8">
                    No messages yet. Say hello to start the conversation!
                  </div>
                ) : (
                  messages.map((msg) => {
                    const senderId = msg.sender?._id || msg.sender;
                    const isMine = String(senderId) === String(currentUserId);
                    return (
                      <div
                        key={msg._id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-2xs space-y-1 ${
                            isMine
                              ? 'bg-brand-blue text-white rounded-br-sm'
                              : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-bl-sm'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words leading-relaxed">
                            {msg.content}
                          </p>
                          <div
                            className={`flex items-center justify-end gap-1 text-[10px] ${
                              isMine ? 'text-blue-100' : 'text-slate-400'
                            }`}
                          >
                            <span>{formatTime(msg.createdAt)}</span>
                            {isMine && msg.isRead && <CheckCheck className="w-3 h-3" />}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                {otherTyping && (
                  <div className="text-xs text-slate-400 italic px-2">{peerLabel} is typing...</div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Bar */}
              <form
                onSubmit={handleSend}
                className="p-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 bg-white dark:bg-slate-900"
              >
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => handleTypingChange(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                />
                <button
                  type="submit"
                  disabled={sending || !inputText.trim()}
                  className="p-2.5 rounded-xl bg-brand-blue hover:bg-brand-blueHover text-white disabled:opacity-50 transition-colors shrink-0"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessagesTab;
