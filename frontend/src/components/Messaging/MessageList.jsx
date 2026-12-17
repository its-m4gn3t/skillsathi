import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MessageSquare, Phone } from 'lucide-react';
import useMessageStore from '@/store/messageStore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/Avatar';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';

const initials = (name = '') => name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'U';

const formatTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

const MessageList = ({ activeUserId }) => {
  const navigate = useNavigate();
  const threads = useMessageStore((state) => state.threads);
  const loading = useMessageStore((state) => state.loadingThreads);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return threads;
    return threads.filter((thread) => (
      thread.user?.name?.toLowerCase().includes(term)
      || thread.lastMessage?.content?.toLowerCase().includes(term)
    ));
  }, [threads, query]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-3 border-b border-border p-3 sm:p-4">
        <h1 className="font-display text-xl font-semibold tracking-tight">Messages</h1>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search conversations"
            className="h-11 pl-9"
            aria-label="Search conversations"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {loading && threads.length === 0 ? (
          <div className="space-y-3 p-3">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <Skeleton className="h-11 w-11 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-1/2 rounded-full" />
                  <Skeleton className="h-3 w-3/4 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={MessageSquare}
              title={threads.length === 0 ? 'No conversations yet' : 'No matches'}
              description={threads.length === 0
                ? 'Chat unlocks after you book a session with a Guru.'
                : 'Try a different search term.'}
            />
          </div>
        ) : (
          <ul className="divide-y divide-border/70">
            {filtered.map((thread) => {
              const active = String(activeUserId) === String(thread.user?._id);
              const last = thread.lastMessage;
              return (
                <li key={thread.user?._id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/chat/${thread.user?._id}`)}
                    className={`flex w-full items-center gap-3 px-3 py-3 text-left transition-colors sm:px-4 ${
                      active ? 'bg-primary/10' : 'hover:bg-muted/60'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <Avatar className="h-11 w-11">
                        <AvatarImage src={thread.user?.avatar} alt={thread.user?.name} />
                        <AvatarFallback>{initials(thread.user?.name)}</AvatarFallback>
                      </Avatar>
                      {thread.user?.online && (
                        <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card bg-success" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold">{thread.user?.name}</p>
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          {formatTime(last?.createdAt)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <p className="flex min-w-0 items-center gap-1 truncate text-xs text-muted-foreground">
                          {last?.messageType === 'call' && <Phone className="h-3 w-3 shrink-0" />}
                          <span className="truncate">{last?.content || 'Start a conversation'}</span>
                        </p>
                        {thread.unreadCount > 0 && (
                          <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                            {thread.unreadCount > 9 ? '9+' : thread.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};

export default MessageList;
