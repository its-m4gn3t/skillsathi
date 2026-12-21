import React, { useEffect, useState } from 'react';
import { Flame } from 'lucide-react';
import api from '@/utils/api';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';

const AttendanceBadge = () => {
  const [streak, setStreak] = useState(0);
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    if (!user?._id) return;
    const load = async () => {
      try {
        const res = await api.get('/attendance/streak');
        setStreak(res?.streak || 0);
      } catch {
        setStreak(0);
      }
    };
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [user?._id]);

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label="Attendance streak"
      className="relative h-10 w-10 rounded-full transition hover:bg-accent"
    >
      <Flame className="h-5 w-5" />
      <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-success text-[9px] font-bold text-success-foreground">
        {streak}
      </span>
    </Button>
  );
};

export default AttendanceBadge;
