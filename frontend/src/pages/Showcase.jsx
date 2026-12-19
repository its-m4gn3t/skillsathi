import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ExternalLink, FolderGit2, Heart, MessageSquare, PlusCircle, Send } from 'lucide-react';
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
import { getShowcase, createShowcase, likeShowcase, commentShowcase } from '@/services/community';

const Showcase = () => {
  const user = useAuthStore((state) => state.user);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', techStack: '', repoUrl: '', demoUrl: '' });
  const [commentDrafts, setCommentDrafts] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getShowcase();
      setItems(Array.isArray(res?.items) ? res.items : []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not load projects.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await createShowcase({
        title: form.title,
        description: form.description,
        techStack: form.techStack.split(',').map((item) => item.trim()).filter(Boolean),
        repoUrl: form.repoUrl || undefined,
        demoUrl: form.demoUrl || undefined,
      });
      toast.success('Project shared with the community.');
      setShowForm(false);
      setForm({ title: '', description: '', techStack: '', repoUrl: '', demoUrl: '' });
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not share the project.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (id) => {
    try {
      const res = await likeShowcase(id);
      setItems((prev) => prev.map((item) => (item._id === id ? res.project : item)));
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not like the project.');
    }
  };

  const handleComment = async (event, id) => {
    event.preventDefault();
    const content = (commentDrafts[id] || '').trim();
    if (!content) return;
    try {
      const res = await commentShowcase(id, content);
      setItems((prev) => prev.map((item) => (item._id === id ? res.project : item)));
      setCommentDrafts((prev) => ({ ...prev, [id]: '' }));
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not add the comment.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Project Showcase"
        title="Built by the community"
        subtitle="See what learners and Gurus are shipping, and share your own work."
        actions={
          user ? (
            <Button size="sm" onClick={() => setShowForm((value) => !value)}>
              <PlusCircle className="mr-1.5 h-4 w-4" /> Share project
            </Button>
          ) : null
        }
      />

      {showForm && user ? (
        <Card className="p-4 sm:p-5">
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sc-title">Project title</Label>
              <Input id="sc-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sc-desc">Description</Label>
              <Textarea id="sc-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sc-stack">Tech stack (comma separated)</Label>
              <Input id="sc-stack" value={form.techStack} onChange={(e) => setForm({ ...form, techStack: e.target.value })} placeholder="React, Node.js, MongoDB" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="sc-repo">Repo URL</Label>
                <Input id="sc-repo" value={form.repoUrl} onChange={(e) => setForm({ ...form, repoUrl: e.target.value })} placeholder="https://github.com/..." />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sc-demo">Demo URL</Label>
                <Input id="sc-demo" value={form.demoUrl} onChange={(e) => setForm({ ...form, demoUrl: e.target.value })} placeholder="https://" />
              </div>
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={submitting}>{submitting ? 'Sharing...' : 'Share project'}</Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </form>
        </Card>
      ) : null}

      {error ? (
        <Card className="flex items-center justify-between gap-3 p-4">
          <p className="text-sm text-destructive">{error}</p>
          <Button size="sm" variant="outline" onClick={load}>Retry</Button>
        </Card>
      ) : null}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((item) => <Skeleton key={item} className="h-56 rounded-2xl" />)}
        </div>
      ) : items.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            icon={FolderGit2}
            title="No projects yet"
            description="Be the first to share a project with the Skillsathi community."
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const likes = Array.isArray(item.likes) ? item.likes : [];
            const liked = user && likes.some((id) => String(id) === String(user._id));
            const comments = Array.isArray(item.comments) ? item.comments : [];
            return (
              <Card key={item._id} className="flex flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display text-lg font-semibold leading-tight">{item.title}</p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <Avatar className="h-5 w-5">
                        {item.user?.avatar ? <AvatarImage src={item.user.avatar} alt={item.user?.name || 'User'} /> : null}
                        <AvatarFallback className="text-[10px]">{(item.user?.name || 'U')[0]}</AvatarFallback>
                      </Avatar>
                      <span>{item.user?.name || 'Learner'}</span>
                      {item.challenge?.title ? <span>· {item.challenge.title}</span> : null}
                    </div>
                  </div>
                </div>

                <p className="line-clamp-4 whitespace-pre-line text-sm text-muted-foreground">{item.description}</p>

                {Array.isArray(item.techStack) && item.techStack.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {item.techStack.map((tech) => (
                      <Badge key={tech} variant="secondary" className="text-[11px]">{tech}</Badge>
                    ))}
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-2">
                  {item.repoUrl ? (
                    <a href={item.repoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                      <FolderGit2 className="h-3.5 w-3.5" /> Repo
                    </a>
                  ) : null}
                  {item.demoUrl ? (
                    <a href={item.demoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                      <ExternalLink className="h-3.5 w-3.5" /> Live demo
                    </a>
                  ) : null}
                </div>

                <div className="flex items-center gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
                  <button
                    type="button"
                    disabled={!user}
                    onClick={() => handleLike(item._id)}
                    className={`inline-flex items-center gap-1 font-semibold transition disabled:opacity-50 ${liked ? 'text-primary' : 'hover:text-primary'}`}
                    aria-label={liked ? 'Unlike project' : 'Like project'}
                  >
                    <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} /> {likes.length}
                  </button>
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="h-4 w-4" /> {comments.length}
                  </span>
                </div>

                {comments.length > 0 ? (
                  <ul className="space-y-1.5 text-xs">
                    {comments.slice(-3).map((comment) => (
                      <li key={comment._id || `${comment.user}-${comment.createdAt}`} className="rounded-lg bg-muted/50 px-2.5 py-1.5">
                        <span className="font-semibold text-foreground">{comment.user?.name || 'User'}: </span>
                        <span className="text-muted-foreground">{comment.content}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {user ? (
                  <form onSubmit={(event) => handleComment(event, item._id)} className="mt-auto flex items-center gap-1.5">
                    <Input
                      value={commentDrafts[item._id] || ''}
                      onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [item._id]: e.target.value }))}
                      placeholder="Add a comment"
                      aria-label="Add a comment"
                      className="h-9 text-xs"
                    />
                    <Button type="submit" size="icon" className="h-9 w-9 shrink-0" aria-label="Send comment">
                      <Send className="h-4 w-4" />
                    </Button>
                  </form>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Showcase;
