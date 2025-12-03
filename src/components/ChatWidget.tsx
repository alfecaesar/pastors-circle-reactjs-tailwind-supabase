import { useEffect, useMemo, useState } from 'react';
import {
  MessageCircle,
  X,
  Send,
  Plus,
  ArrowLeft,
  Loader2,
  Search,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface PastorPreview {
  id: string;
  full_name: string;
  photo_url: string | null;
}

interface ThreadParticipant {
  user_id: string;
  profile: PastorPreview | null;
}

interface ChatThread {
  id: string;
  last_message_at: string | null;
  participants: ThreadParticipant[];
}

interface ChatMessage {
  id: string;
  thread_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  sender_profile?: PastorPreview | null;
}

export default function ChatWidget() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [loadingThreads, setLoadingThreads] = useState(false);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [pastors, setPastors] = useState<PastorPreview[]>([]);
  const [isStartingNew, setIsStartingNew] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [creatingThread, setCreatingThread] = useState(false);
  const [sending, setSending] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const activeThread = useMemo(
    () => threads.find((thread) => thread.id === activeThreadId) ?? null,
    [threads, activeThreadId]
  );

  const partnerProfile = useMemo(() => {
    if (!activeThread || !user) return null;
    return (
      activeThread.participants.find((participant) => participant.user_id !== user.id)
        ?.profile ?? null
    );
  }, [activeThread, user]);

  const filteredPastors = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return pastors;
    return pastors.filter((pastor) => pastor.full_name.toLowerCase().includes(term));
  }, [pastors, searchTerm]);

  useEffect(() => {
    if (!isOpen || !user) return;
    loadThreads();
    loadPastors();
  }, [isOpen, user?.id]);

  useEffect(() => {
    if (!activeThreadId) return;

    const channel = supabase
      .channel(`pastor-chat-${activeThreadId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'pastor_chat_messages',
          filter: `thread_id=eq.${activeThreadId}`,
        },
        () => {
          fetchMessages(activeThreadId);
          loadThreads();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeThreadId]);

  const loadThreads = async () => {
    if (!user) return;
    setLoadingThreads(true);
    setStatusMessage(null);

    const { data: memberships, error } = await supabase
      .from('pastor_chat_participants')
      .select('thread_id')
      .eq('user_id', user.id);

    if (error) {
      console.error('loadThreads membership error', error);
      setStatusMessage('Unable to load chats right now.');
      setLoadingThreads(false);
      return;
    }

    if (!memberships || memberships.length === 0) {
      setThreads([]);
      setLoadingThreads(false);
      return;
    }

    const threadIds = memberships.map((membership) => membership.thread_id);

    const { data: chats, error: chatsError } = await supabase
      .from('pastor_chats')
      .select(
        `
        id,
        last_message_at,
        participants:pastor_chat_participants (
          user_id,
          profile:pastor_profiles (
            id,
            full_name,
            photo_url
          )
        )
      `
      )
      .in('id', threadIds)
      .order('last_message_at', { ascending: false, nullsLast: false });

    if (chatsError) {
      console.error('loadThreads chats error', chatsError);
      setStatusMessage('Unable to load chats right now.');
    } else {
      setThreads((chats ?? []) as ChatThread[]);
    }

    setLoadingThreads(false);
  };

  const loadPastors = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('pastor_profiles')
      .select('id, full_name, photo_url')
      .neq('id', user.id)
      .order('full_name', { ascending: true });

    if (error) {
      console.error('loadPastors error', error);
      setStatusMessage('Unable to load pastors list.');
    } else {
      setPastors(data ?? []);
    }
  };

  const fetchMessages = async (threadId: string) => {
    const { data, error } = await supabase
      .from('pastor_chat_messages')
      .select(
        `
        id,
        thread_id,
        sender_id,
        content,
        created_at,
        sender_profile:pastor_profiles (
          id,
          full_name,
          photo_url
        )
      `
      )
      .eq('thread_id', threadId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('fetchMessages error', error);
      setStatusMessage('Unable to load messages.');
      return;
    }

    setMessages((data ?? []) as ChatMessage[]);
  };

  const handleOpenThread = async (threadId: string) => {
    setActiveThreadId(threadId);
    setIsStartingNew(false);
    await fetchMessages(threadId);
  };

  const handleStartChat = async (partnerId: string) => {
    if (!user) return;
    setCreatingThread(true);
    setStatusMessage(null);

    const { data, error } = await supabase.rpc('create_direct_chat', {
      partner_id: partnerId,
    });

    setCreatingThread(false);

    if (error) {
      console.error('handleStartChat error', error);
      setStatusMessage(error.message ?? 'Unable to start chat.');
      return;
    }

    if (typeof data === 'string') {
      await loadThreads();
      setActiveThreadId(data);
      await fetchMessages(data);
      setIsStartingNew(false);
    }
  };

  const handleSendMessage = async () => {
    if (!activeThreadId || !user || !messageInput.trim()) return;
    setSending(true);
    setStatusMessage(null);

    const { error } = await supabase.from('pastor_chat_messages').insert({
      thread_id: activeThreadId,
      sender_id: user.id,
      content: messageInput.trim(),
    });

    setSending(false);

    if (error) {
      console.error('handleSendMessage error', error);
      setStatusMessage('Unable to send message.');
      return;
    }

    setMessageInput('');
    await fetchMessages(activeThreadId);
  };

  const handleToggle = () => {
    if (isOpen) {
      setIsOpen(false);
      setActiveThreadId(null);
      setMessages([]);
      setStatusMessage(null);
    } else {
      setIsOpen(true);
    }
  };

  const renderAvatar = (profile: PastorPreview | null, size = 'w-10 h-10 text-base') => {
    if (profile?.photo_url) {
      return (
        <img
          src={profile.photo_url}
          alt={profile.full_name}
          className={`${size} rounded-full object-cover border border-white/60 shadow-sm`}
        />
      );
    }

    const initials = profile?.full_name
      ? profile.full_name
          .split(' ')
          .map((part) => part[0])
          .slice(0, 2)
          .join('')
          .toUpperCase()
      : '?';

    return (
      <div
        className={`${size} rounded-full bg-gradient-to-br from-slate-900 to-slate-700 text-white flex items-center justify-center font-semibold`}
      >
        {initials}
      </div>
    );
  };

  const formatTimestamp = (timestamp: string | null) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  };

  const formatMessageTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  };

  if (!user) return null;

  return (
    <div className="fixed bottom-6 right-4 sm:right-6 z-50">
      {!isOpen && (
        <button
          onClick={handleToggle}
          className="bg-slate-900 text-white flex items-center gap-2 px-4 py-3 rounded-full shadow-2xl hover:bg-slate-800 transition-all"
        >
          <MessageCircle className="w-5 h-5" />
          <span className="font-semibold hidden sm:inline">Messages</span>
        </button>
      )}

      {isOpen && (
        <div className="w-[320px] sm:w-[380px] h-[480px] bg-white rounded-3xl shadow-2xl border border-white/20 backdrop-blur-xl flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-white/80">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400">Pastor Chats</p>
              <p className="font-semibold text-slate-900">
                {partnerProfile?.full_name ?? 'Inbox'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {activeThreadId ? (
                <button
                  onClick={() => setActiveThreadId(null)}
                  className="p-2 rounded-full hover:bg-slate-100 text-slate-500"
                  aria-label="Back to chats list"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
              ) : (
                <button
                  onClick={() => setIsStartingNew((prev) => !prev)}
                  className={`p-2 rounded-full ${
                    isStartingNew ? 'bg-slate-900 text-white' : 'hover:bg-slate-100 text-slate-500'
                  }`}
                  aria-label="Start new chat"
                >
                  <Plus className="w-5 h-5" />
                </button>
              )}
              <button
                onClick={handleToggle}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500"
                aria-label="Close chat widget"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 bg-slate-50/80">
            {!activeThreadId && !isStartingNew && (
              <div className="h-full flex flex-col">
                <div className="px-4 py-3">
                  <div className="flex items-center gap-2 px-3 py-2 bg-white rounded-2xl border border-slate-200">
                    <Search className="w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search chats"
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                      className="flex-1 text-sm bg-transparent focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-2">
                  {loadingThreads ? (
                    <div className="h-full flex items-center justify-center text-slate-500">
                      <Loader2 className="w-5 h-5 animate-spin" />
                    </div>
                  ) : threads.length === 0 ? (
                    <div className="mx-2 mt-12 text-center text-slate-500">
                      <MessageCircle className="w-10 h-10 mx-auto mb-3 text-slate-400" />
                      <p className="font-medium">No conversations yet</p>
                      <p className="text-sm">Start a chat to connect instantly.</p>
                      <button
                        onClick={() => setIsStartingNew(true)}
                        className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-full hover:bg-slate-800 transition"
                      >
                        <Plus className="w-4 h-4" />
                        New Chat
                      </button>
                    </div>
                  ) : (
                    threads
                      .filter((thread) => {
                        if (!searchTerm.trim()) return true;
                        const partner = thread.participants.find(
                          (participant) => participant.user_id !== user.id
                        )?.profile;
                        return partner?.full_name
                          .toLowerCase()
                          .includes(searchTerm.trim().toLowerCase());
                      })
                      .map((thread) => {
                        const partner = thread.participants.find(
                          (participant) => participant.user_id !== user.id
                        )?.profile;

                        if (!partner) return null;

                        return (
                          <button
                            key={thread.id}
                            onClick={() => handleOpenThread(thread.id)}
                            className="w-full flex items-center gap-3 px-3 py-2 bg-white rounded-2xl border border-transparent hover:border-slate-200 text-left transition"
                          >
                            {renderAvatar(partner)}
                            <div className="flex-1">
                              <p className="font-semibold text-sm text-slate-900">
                                {partner.full_name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {thread.last_message_at
                                  ? `Active · ${formatTimestamp(thread.last_message_at)}`
                                  : 'Tap to start chatting'}
                              </p>
                            </div>
                            <span className="text-[11px] text-slate-400">
                              {formatTimestamp(thread.last_message_at)}
                            </span>
                          </button>
                        );
                      })
                  )}
                </div>
              </div>
            )}

            {!activeThreadId && isStartingNew && (
              <div className="h-full flex flex-col">
                <div className="px-4 py-3">
                  <div className="flex items-center gap-2 px-3 py-2 bg-white rounded-2xl border border-slate-200">
                    <Search className="w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search pastors"
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                      className="flex-1 text-sm bg-transparent focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-2">
                  {filteredPastors.length === 0 ? (
                    <p className="text-center text-sm text-slate-500 mt-16">
                      No matching pastors found.
                    </p>
                  ) : (
                    filteredPastors.map((pastor) => (
                      <div
                        key={pastor.id}
                        className="flex items-center justify-between px-3 py-2 bg-white rounded-2xl border border-transparent hover:border-slate-200 transition"
                      >
                        <div className="flex items-center gap-3">
                          {renderAvatar(pastor)}
                          <div>
                            <p className="font-semibold text-sm text-slate-900">{pastor.full_name}</p>
                            <p className="text-xs text-slate-500">Tap to connect</p>
                          </div>
                        </div>
                        <button
                          disabled={creatingThread}
                          onClick={() => handleStartChat(pastor.id)}
                          className="px-3 py-1 text-xs font-semibold text-white bg-slate-900 rounded-full hover:bg-slate-800 disabled:opacity-50"
                        >
                          {creatingThread ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            'Chat'
                          )}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeThreadId && (
              <div className="h-full flex flex-col">
                <div className="flex items-center gap-2 px-4 py-3 bg-white border-b border-slate-100">
                  {renderAvatar(partnerProfile, 'w-12 h-12 text-lg')}
                  <div>
                    <p className="font-semibold text-slate-900">
                      {partnerProfile?.full_name ?? 'Conversation'}
                    </p>
                    <p className="text-xs text-slate-500">Direct message</p>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto px-3 py-4 space-y-3">
                  {messages.length === 0 ? (
                    <div className="text-center text-sm text-slate-500 mt-16">
                      Say hi to kick off the conversation.
                    </div>
                  ) : (
                    messages.map((message) => {
                      const isOwn = message.sender_id === user.id;
                      return (
                        <div
                          key={message.id}
                          className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[80%] rounded-2xl px-4 py-2 shadow-sm ${
                              isOwn
                                ? 'bg-slate-900 text-white rounded-br-sm'
                                : 'bg-white text-slate-800 rounded-bl-sm border border-slate-100'
                            }`}
                          >
                            <p className="text-sm leading-relaxed">{message.content}</p>
                            <span
                              className={`text-[10px] block mt-1 ${
                                isOwn ? 'text-white/70' : 'text-slate-400'
                              }`}
                            >
                              {formatMessageTime(message.created_at)}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {activeThreadId && (
            <div className="p-3 border-t border-slate-100 bg-white flex items-center gap-2">
              <input
                type="text"
                value={messageInput}
                placeholder="Message..."
                onChange={(event) => setMessageInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    handleSendMessage();
                  }
                }}
                className="flex-1 rounded-full border border-slate-200 px-4 py-2 text-sm focus:outline-none focus:border-slate-900"
              />
              <button
                onClick={handleSendMessage}
                disabled={sending || !messageInput.trim()}
                className="bg-slate-900 text-white rounded-full p-3 hover:bg-slate-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </div>
          )}

          {statusMessage && (
            <div className="px-4 py-2 text-center text-xs text-red-500 bg-red-50 border-t border-red-100">
              {statusMessage}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

