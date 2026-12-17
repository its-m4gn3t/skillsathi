import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft, Loader2, Phone, PhoneCall, Send, Video,
} from 'lucide-react';
import useMessageStore from '@/store/messageStore';
import useCallStore from '@/store/callStore';
import useAuthStore from '@/store/authStore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/Avatar';
import { Skeleton } from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';

const initials = (name = '') => name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'U';

const formatTime = (value) => (
  value ? new Date(value).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''
);

const Chat = ({ activeUserId, contactInfo }) => {
  const navigate = useNavigate();
  const me = useAuthStore((state) => state.user);
  const messagesByUser = useMessageStore((state) => state.messagesByUser);
  const hasMoreByUser = useMessageStore((state) => state.hasMoreByUser);
  const loadingMessages = useMessageStore((state) => state.loadingMessages);
  const typingUsers = useMessageStore((state) => state.typingUsers);
  const fetchMessages = useMessageStore((state) => state.fetchMessages);
  const loadOlder = useMessageStore((state) => state.loadOlder);
  const sendMessage = useMessageStore((state) => state.sendMessage);
  const markRead = useMessageStore((state) => state.markRead);
  const setActiveUser = useMessageStore((state) => state.setActiveUser);
  const setTyping = useMessageStore((state) => state.setTyping);
  const initiateCall = useCallStore((state) => state.initiateCall);

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const typingTimer = useRef(null);
  const messages = useMemo(() => messagesByUser[activeUserId] || [], [messagesByUser, activeUserId]);
  const canCall = Boolean(contactInfo?.canCall && contactInfo?.bookingId);

  useEffect(() => {
    if (!activeUserId) return undefined;
    setActiveUser(activeUserId);
    fetchMessages(activeUserId).then(() => markRead(activeUserId));
    return () => setActiveUser(null);
  }, [activeUserId, fetchMessages, markRead, setActiveUser]);

  const lastMessage = messages[messages.length - 1];
  const lastMessageId = lastMessage?._id;
  const lastMessageReceiver = lastMessage?.receiver;
  const isOwnLastMessage = Boolean(me?._id && lastMessageReceiver && String(lastMessageReceiver) === String(me._id));
  useEffect(() => {
    if (isOwnLastMessage) {
      markRead(activeUserId);
    }
  }, [lastMessageId, isOwnLastMessage, activeUserId, markRead]);

  const peerTyping = Boolean(typingUsers[activeUserId]);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, peerTyping, activeUserId]);

  const grouped = messages;

  const handleDraft = (value) => {
    setDraft(value);
    setTyping(activeUserId, Boolean(value.trim()));
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => setTyping(activeUserId, false), 1500);
  };

  const submit = async () => {
    const content = draft.trim();
    if (!content || sending) return;
    setDraft('');
    setTyping(activeUserId, false);
    setSending(true);
    await sendMessage(activeUserId, content);
    setSending(false);
  };

  const startCall = (type) => {
    if (!canCall) {
      toast('Calls unlock after booking confirmation');
      return;
    }
    initiateCall({
      to: activeUserId,
      bookingId: contactInfo.bookingId,
      type,
      peer: contactInfo.user || contactInfo,
      bookingLabel: 'Session call',
    });
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex items-center gap-3 border-b border-border bg-card/80 px-3 py-2.5 sm:px-4">
        <button
          type="button"
          aria-label="Back to conversations"
          onClick={() => navigate('/chat')}
          className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted md:hidden"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="relative shrink-0">
          <Avatar className="h-10 w-10">
            <AvatarImage src={contactInfo?.avatar} alt={contactInfo?.name} />
            <AvatarFallback>{initials(contactInfo?.name)}</AvatarFallback>
          </Avatar>
          {contactInfo?.online && (
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-card bg-success" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold leading-tight">{contactInfo?.name || 'Conversation'}</p>
          <p className="text-xs text-muted-foreground">
            {contactInfo?.online ? 'Online' : contactInfo?.role || 'Offline'}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Voice call"
            title={canCall ? 'Voice call' : 'Calls unlock after booking confirmation'}
            disabled={!canCall}
            onClick={() => startCall('voice')}
            className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Phone className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Video call"
            title={canCall ? 'Video call' : 'Calls unlock after booking confirmation'}
            disabled={!canCall}
            onClick={() => startCall('video')}
            className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Video className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-4 sm:px-5">
        {hasMoreByUser[activeUserId] && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => loadOlder(activeUserId)}
              className="rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted"
            >
              Load older messages
            </button>
          </div>
        )}

        {loadingMessages && grouped.length === 0 ? (
          <div className="space-y-3 py-4">
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} className={`h-10 rounded-2xl ${item % 2 ? 'ml-auto w-2/3' : 'w-1/2'}`} />
            ))}
          </div>
        ) : grouped.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <EmptyState
              icon={PhoneCall}
              title="No messages yet"
              description="Say hello and plan your session. Calls unlock after booking confirmation."
            />
          </div>
        ) : (
          grouped.map((message) => {
            const own = String(message.sender) === String(me?._id);
            if (message.messageType === 'call') {
              return (
                <div key={message._id} className="flex justify-center py-1">
                  <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground">
                    <PhoneCall className="h-3.5 w-3.5 text-primary" />
                    {message.content}
                    <span className="text-[10px] opacity-60">{formatTime(message.createdAt)}</span>
                  </span>
                </div>
              );
            }
            return (
              <div key={message._id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-sm shadow-sm sm:max-w-[70%] ${
                    own
                      ? 'rounded-br-md bg-primary text-primary-foreground'
                      : 'rounded-bl-md border border-border bg-card text-card-foreground'
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words leading-relaxed">{message.content}</p>
                  <p className={`mt-1 text-right text-[10px] ${own ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                    {message._temp ? 'Sending...' : formatTime(message.createdAt)}
                  </p>
                </div>
              </div>
            );
          })
        )}

        {peerTyping && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-border bg-card px-3 py-2">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:120ms]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:240ms]" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-border bg-card px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:px-4">
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <textarea
            rows={1}
            value={draft}
            onChange={(event) => handleDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
            placeholder="Write a message..."
            aria-label="Message"
            className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border border-input bg-background px-4 py-2.5 text-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          />
          <button
            type="submit"
            aria-label="Send message"
            disabled={!draft.trim() || sending}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-40"
          >
            {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Chat;
