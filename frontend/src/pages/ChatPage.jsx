import React, { useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import useMessageStore from '@/store/messageStore';
import MessageList from '@/components/Messaging/MessageList';
import Chat from '@/components/Messaging/Chat';
import { Skeleton } from '@/components/ui/Skeleton';

const ChatPage = () => {
  const { userId } = useParams();
  const threads = useMessageStore((state) => state.threads);
  const loading = useMessageStore((state) => state.loadingThreads);
  const fetchThreads = useMessageStore((state) => state.fetchThreads);

  useEffect(() => {
    fetchThreads();
  }, [fetchThreads]);

  const activeThread = useMemo(
    () => threads.find((thread) => String(thread.user?._id) === String(userId)),
    [threads, userId]
  );

  return (
    <div className="h-[calc(100dvh-11rem)] min-h-[480px] overflow-hidden rounded-3xl border border-border bg-card shadow-paper md:h-[calc(100dvh-8.5rem)]">
      <div className="grid h-full grid-cols-1 md:grid-cols-[320px_1fr]">
        <div className={`${userId ? 'hidden md:block' : 'block'} min-h-0 border-r border-border bg-card`}>
          <MessageList activeUserId={userId} />
        </div>
        <div className={`${userId ? 'block' : 'hidden md:block'} min-h-0`}>
          {userId && activeThread ? (
            <Chat activeUserId={userId} contactInfo={activeThread} />
          ) : userId && loading && !activeThread ? (
            <div className="space-y-4 p-6">
              <Skeleton className="h-10 w-40 rounded-2xl" />
              <Skeleton className="h-16 w-2/3 rounded-2xl" />
              <Skeleton className="ml-auto h-16 w-2/3 rounded-2xl" />
            </div>
          ) : userId ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
                <MessageSquare className="h-6 w-6" />
              </div>
              <h2 className="font-display text-xl font-semibold">Conversation unavailable</h2>
              <p className="max-w-xs text-sm text-muted-foreground">
                You can chat with someone only when you share a booking with them.
              </p>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
                <MessageSquare className="h-7 w-7" />
              </div>
              <h2 className="font-display text-2xl font-semibold">Select a conversation</h2>
              <p className="max-w-xs text-sm text-muted-foreground">
                Choose someone from your conversations to start chatting.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatPage;
