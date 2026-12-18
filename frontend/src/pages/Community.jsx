import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Check, Hash, Pin, PlusCircle, UserPlus, Users, X } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Label } from '@/components/ui/Label';
import EmptyState from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/Avatar';
import useAuthStore from '@/store/authStore';
import {
  getFriends,
  requestFriend,
  respondFriend,
  getGroups,
  createGroup,
  joinGroup,
  moderateGroup,
} from '@/services/community';

const initials = (name = '') =>
  name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'U';

const PersonChip = ({ user, trailing }) => (
  <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2">
    <div className="flex min-w-0 items-center gap-2">
      <Avatar className="h-8 w-8">
        {user?.avatar ? <AvatarImage src={user.avatar} alt={user?.name || 'User'} /> : null}
        <AvatarFallback className="text-[11px]">{initials(user?.name || '')}</AvatarFallback>
      </Avatar>
      <span className="truncate text-sm font-medium">{user?.name || 'Learner'}</span>
    </div>
    {trailing}
  </div>
);

const Community = () => {
  const user = useAuthStore((state) => state.user);
  const role = String(user?.role || '').toLowerCase();
  const isShishya = role === 'shishya' || role === 'sishya';
  const isGuru = role === 'guru';
  const isAdmin = role === 'admin';

  const [friendsData, setFriendsData] = useState({ friends: [], incoming: [], outgoing: [] });
  const [friendsLoading, setFriendsLoading] = useState(true);
  const [friendTarget, setFriendTarget] = useState('');
  const [sendingFriend, setSendingFriend] = useState(false);

  const [groups, setGroups] = useState([]);
  const [groupsLoading, setGroupsLoading] = useState(true);
  const [showGroupForm, setShowGroupForm] = useState(false);
  const [groupForm, setGroupForm] = useState({ name: '', description: '', topic: '' });
  const [creatingGroup, setCreatingGroup] = useState(false);

  const loadFriends = useCallback(async () => {
    if (!isShishya) {
      setFriendsLoading(false);
      return;
    }
    setFriendsLoading(true);
    try {
      const res = await getFriends();
      setFriendsData({
        friends: Array.isArray(res?.friends) ? res.friends : [],
        incoming: Array.isArray(res?.incoming) ? res.incoming : [],
        outgoing: Array.isArray(res?.outgoing) ? res.outgoing : [],
      });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load friends.');
    } finally {
      setFriendsLoading(false);
    }
  }, [isShishya]);

  const loadGroups = useCallback(async () => {
    setGroupsLoading(true);
    try {
      const res = await getGroups();
      setGroups(Array.isArray(res?.items) ? res.items : []);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load group rooms.');
    } finally {
      setGroupsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFriends();
    loadGroups();
  }, [loadFriends, loadGroups]);

  const handleFriendRequest = async (event) => {
    event.preventDefault();
    if (!friendTarget.trim()) return;
    setSendingFriend(true);
    try {
      await requestFriend(friendTarget.trim());
      toast.success('Friend request sent.');
      setFriendTarget('');
      loadFriends();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not send friend request.');
    } finally {
      setSendingFriend(false);
    }
  };

  const handleRespond = async (requestId, action) => {
    try {
      await respondFriend(requestId, action);
      toast.success(action === 'accept' ? 'Friend request accepted.' : 'Friend request rejected.');
      loadFriends();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not respond to the request.');
    }
  };

  const handleCreateGroup = async (event) => {
    event.preventDefault();
    setCreatingGroup(true);
    try {
      await createGroup(groupForm);
      toast.success('Group room created.');
      setShowGroupForm(false);
      setGroupForm({ name: '', description: '', topic: '' });
      loadGroups();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not create the group room.');
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleJoinGroup = async (id, joined) => {
    if (joined) return;
    try {
      await joinGroup(id);
      toast.success('Joined the group room.');
      loadGroups();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not join the group room.');
    }
  };

  const handleModeration = async (id, action) => {
    try {
      if (action === 'pin') {
        const message = typeof window !== 'undefined' ? window.prompt('Pinned message for this room:') : '';
        if (message === null) return;
        await moderateGroup(id, { action: 'pin', message });
        toast.success('Pinned message updated.');
      } else if (action === 'close') {
        await moderateGroup(id, { action: 'close' });
        toast.success('Room closed.');
      }
      loadGroups();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Moderation action failed.');
    }
  };

  const otherUser = (request) => (String(request.from?._id) === String(user?._id) ? request.to : request.from);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Community"
        title="Friends & group rooms"
        subtitle="Connect with fellow learners and join Guru-led group chatrooms."
      />

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold tracking-tight">Student friends</h2>
        </div>

        {!isShishya ? (
          <Card className="p-4">
            <p className="text-sm text-muted-foreground">
              Friend requests are available to Shishya accounts only. You can still join group rooms below.
            </p>
          </Card>
        ) : friendsLoading ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {[0, 1].map((item) => <Skeleton key={item} className="h-24 rounded-2xl" />)}
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="space-y-3 p-4">
              <form onSubmit={handleFriendRequest} className="space-y-2">
                <Label htmlFor="friend-target">Add a friend by email</Label>
                <div className="flex gap-2">
                  <Input
                    id="friend-target"
                    type="text"
                    value={friendTarget}
                    onChange={(event) => setFriendTarget(event.target.value)}
                    placeholder="shishya@example.com"
                  />
                  <Button type="submit" size="sm" disabled={sendingFriend}>
                    {sendingFriend ? 'Sending...' : 'Send request'}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Only Shishya accounts can send or receive friend requests.
                </p>
              </form>

              {friendsData.incoming.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Incoming requests</p>
                  {friendsData.incoming.map((request) => (
                    <PersonChip
                      key={request._id}
                      user={request.from}
                      trailing={(
                        <div className="flex gap-1.5">
                          <Button size="icon" className="h-8 w-8" aria-label="Accept friend request" onClick={() => handleRespond(request._id, 'accept')}>
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="outline" className="h-8 w-8" aria-label="Reject friend request" onClick={() => handleRespond(request._id, 'reject')}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    />
                  ))}
                </div>
              ) : null}

              {friendsData.outgoing.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Sent requests</p>
                  {friendsData.outgoing.map((request) => (
                    <PersonChip key={request._id} user={request.to} trailing={<Badge variant="outline">Pending</Badge>} />
                  ))}
                </div>
              ) : null}
            </Card>

            <Card className="space-y-3 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Your friends</p>
              {friendsData.friends.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                  No friends yet. Send a request to a fellow Shishya to get started.
                </div>
              ) : (
                <div className="space-y-2">
                  {friendsData.friends.map((request) => (
                    <PersonChip key={request._id} user={otherUser(request)} trailing={<Badge variant="secondary">Friend</Badge>} />
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Hash className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold tracking-tight">Group chatrooms</h2>
          </div>
          {isGuru ? (
            <Button size="sm" variant="outline" onClick={() => setShowGroupForm((value) => !value)}>
              <PlusCircle className="mr-1.5 h-4 w-4" /> New room
            </Button>
          ) : null}
        </div>

        {showGroupForm && isGuru ? (
          <Card className="p-4 sm:p-5">
            <form onSubmit={handleCreateGroup} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="grp-name">Room name</Label>
                <Input id="grp-name" value={groupForm.name} onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="grp-topic">Topic</Label>
                <Input id="grp-topic" value={groupForm.topic} onChange={(e) => setGroupForm({ ...groupForm, topic: e.target.value })} placeholder="e.g. DSA study circle" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="grp-desc">Description</Label>
                <Textarea id="grp-desc" rows={2} value={groupForm.description} onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })} />
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={creatingGroup}>{creatingGroup ? 'Creating...' : 'Create room'}</Button>
                <Button type="button" variant="outline" onClick={() => setShowGroupForm(false)}>Cancel</Button>
              </div>
            </form>
          </Card>
        ) : null}

        {groupsLoading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1].map((item) => <Skeleton key={item} className="h-40 rounded-2xl" />)}
          </div>
        ) : groups.length === 0 ? (
          <Card className="p-0">
            <EmptyState
              icon={Users}
              title="No group rooms yet"
              description="Gurus can create group chatrooms with a clear admin. Check back soon."
            />
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {groups.map((room) => {
              const isOwner = String(room.admin_guru_id?._id || room.admin_guru_id) === String(user?._id);
              const joined = Array.isArray(room.members) && user
                ? room.members.some((memberId) => String(memberId) === String(user._id))
                : false;
              const canModerate = isAdmin || isOwner;
              const closed = room.status === 'closed';
              return (
                <Card key={room._id} className="flex flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-display text-lg font-semibold leading-tight">{room.name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <Badge variant="secondary" className="text-[10px]">Guru admin</Badge>
                        <span>{room.admin_guru_id?.name || 'Guru'}</span>
                        {room.topic ? <span>· {room.topic}</span> : null}
                      </div>
                    </div>
                    <Badge variant={closed ? 'outline' : 'default'} className="shrink-0 capitalize">{room.status || 'active'}</Badge>
                  </div>

                  {room.description ? (
                    <p className="line-clamp-2 text-sm text-muted-foreground">{room.description}</p>
                  ) : null}

                  {room.pinnedMessage ? (
                    <div className="flex items-start gap-2 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2 text-xs">
                      <Pin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                      <span>{room.pinnedMessage}</span>
                    </div>
                  ) : null}

                  <div className="mt-auto flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted-foreground">{room.memberCount || 0} member(s)</span>
                    <div className="ml-auto flex flex-wrap gap-2">
                      {canModerate && !closed ? (
                        <>
                          <Button size="sm" variant="outline" onClick={() => handleModeration(room._id, 'pin')}>Pin</Button>
                          <Button size="sm" variant="outline" onClick={() => handleModeration(room._id, 'close')}>Close</Button>
                        </>
                      ) : null}
                      <Button
                        size="sm"
                        variant={joined ? 'outline' : 'default'}
                        disabled={joined || closed}
                        onClick={() => handleJoinGroup(room._id, joined)}
                      >
                        {joined ? 'Joined' : closed ? 'Closed' : 'Join room'}
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default Community;
