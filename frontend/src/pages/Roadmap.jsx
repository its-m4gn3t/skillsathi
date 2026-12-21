import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, CheckCircle2, Circle, Clock, Layers } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import api from '@/utils/api';
import useAuthStore from '@/store/authStore';

const Roadmap = () => {
  const { slug } = useParams();
  const user = useAuthStore((state) => state.user);
  const [roadmap, setRoadmap] = useState(null);
  const [total, setTotal] = useState(0);
  const [completed, setCompleted] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [marking, setMarking] = useState('');

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/roadmaps/${slug}`);
      setRoadmap(res.data?.roadmap || null);
      setTotal(res.data?.totalLessons || 0);
      setCompleted(res.data?.completedLessons || 0);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not load roadmap.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load, slug]);

  const markLesson = async (moduleTitle, lesson) => {
    if (!user) {
      toast.error('Log in to track your progress.');
      return;
    }
    setMarking(`${moduleTitle}::${lesson}`);
    try {
      await api.post(`/roadmaps/${slug}/lessons`, { moduleTitle, lesson });
      await load();
      toast.success('Lesson marked complete. Attendance recorded.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not mark lesson.');
    } finally {
      setMarking('');
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    );
  }

  if (error || !roadmap) {
    return (
      <Card className="p-6 text-center">
        <p className="text-sm text-destructive">{error || 'Roadmap not found.'}</p>
        <Link to="/explore/free" className="mt-3 inline-block">
          <Button size="sm" variant="outline">Back to free classes</Button>
        </Link>
      </Card>
    );
  }

  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`Roadmap ${roadmap.number}`}
        title={roadmap.title}
        subtitle={roadmap.description}
        backTo="/explore/free"
        actions={<Badge variant="secondary">{roadmap.duration}</Badge>}
      />

      <Card className="p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Layers className="h-4 w-4" /> {completed} of {total} lessons complete
          </span>
          <span className="font-semibold">{pct}%</span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
        </div>
      </Card>

      <div className="space-y-4">
        {roadmap.stages.map((stage) => (
          <section key={stage.number} className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                {stage.number}
              </span>
              <h2 className="font-display text-lg font-semibold tracking-tight">{stage.label}</h2>
              <span className="text-xs text-muted-foreground">{stage.summary}</span>
            </div>

            {stage.modules.map((mod) => (
              <Card key={mod.title} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold">{mod.title}</h3>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" /> {mod.weeks}
                  </span>
                </div>
                <ul className="mt-3 space-y-1.5">
                  {mod.lessons.map((lesson) => {
                    const key = `${mod.title}::${lesson.title}`;
                    return (
                      <li key={key} className="flex items-center gap-2 text-sm">
                        <button
                          type="button"
                          onClick={() => markLesson(mod.title, lesson.title)}
                          disabled={lesson.completed || marking === key}
                          aria-label={lesson.completed ? 'Completed' : `Mark ${lesson.title} complete`}
                          className="shrink-0 text-primary disabled:cursor-default"
                        >
                          {lesson.completed ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <Circle className="h-4 w-4 text-muted-foreground" />
                          )}
                        </button>
                        <span className={lesson.completed ? 'text-muted-foreground line-through' : ''}>
                          {lesson.title}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            ))}
          </section>
        ))}
      </div>

      <div>
        <Link to="/explore/free" className="inline-flex items-center gap-1 text-sm font-medium text-primary">
          <ArrowLeft className="h-4 w-4" /> Back to free classes
        </Link>
      </div>
    </div>
  );
};

export default Roadmap;
