import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Users, BookOpen, CalendarDays, IndianRupee, Coins, ShieldCheck, Star,
  Search, RefreshCw, Loader2, Coins as PointsIcon, Settings as SettingsIcon,
  ScrollText, CreditCard, Pencil, Plus, Wallet as WalletIcon,
} from 'lucide-react';
import {
  getStats, getUsers, updateUser, getSkills, updateSkill, getBookings,
  getTransactions, getPayments, adjustWallet, getPlans, createPlan, updatePlan,
  getAuditLogs, getSettings, updateSettings,
} from '@/services/admin';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import EmptyState from '@/components/ui/EmptyState';
import BottomSheet from '@/components/ui/BottomSheet';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Textarea } from '@/components/ui/Textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/Avatar';

const SkillGraph3D = lazy(() => import('@/components/Dashboard/SkillGraph3D'));
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';

const TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'users', label: 'Users' },
  { value: 'skills', label: 'Skills' },
  { value: 'bookings', label: 'Sessions' },
  { value: 'payments', label: 'Payments' },
  { value: 'plans', label: 'Plans' },
  { value: 'settings', label: 'Settings' },
  { value: 'audit', label: 'Audit' },
];

const STATUS_OPTIONS = ['all', 'active', 'suspended'];
const ROLE_OPTIONS = ['all', 'Shishya', 'Guru', 'Admin'];
const SKILL_STATUS_OPTIONS = ['all', 'active', 'flagged'];
const BOOKING_STATUS_OPTIONS = ['all', 'Pending', 'Confirmed', 'Completed', 'Cancelled'];

const formatInr = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;
const formatDate = (value) => (value
  ? new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' })
  : '—');

const initials = (name = '') => name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'U';

const statusVariant = (status) => {
  if (status === 'active' || status === 'Completed' || status === 'paid') return 'success';
  if (status === 'suspended' || status === 'flagged' || status === 'Cancelled' || status === 'failed') return 'destructive';
  if (status === 'Pending' || status === 'created') return 'warning';
  return 'secondary';
};

const FilterSelect = ({ value, onChange, options, label }) => (
  <Select value={value} onValueChange={onChange}>
    <SelectTrigger aria-label={label} className="w-full sm:w-[150px]">
      <SelectValue placeholder={label} />
    </SelectTrigger>
    <SelectContent>
      {options.map((option) => (
        <SelectItem key={option} value={option}>
          {option === 'all' ? `All ${label.toLowerCase()}` : option}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

const PageFooter = ({ page, totalPages, total, onMore, loading }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-muted-foreground">
    <span>{Number(total || 0).toLocaleString('en-IN')} total · page {page} of {Math.max(totalPages || 1, 1)}</span>
    {page < (totalPages || 1) ? (
      <Button size="sm" variant="outline" onClick={onMore} disabled={loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        Load more
      </Button>
    ) : null}
  </div>
);

const EmptyCard = ({ icon, title, description }) => (
  <Card className="p-0">
    <EmptyState icon={icon} title={title} description={description} />
  </Card>
);

const defaultPlanForm = {
  code: '', name: '', audience: 'all', priceMonthly: '0', priceYearly: '0',
  includedPoints: '0', commissionRate: '', features: '', active: true, popular: false, order: '0',
};

const planToForm = (plan) => ({
  code: plan.code || '',
  name: plan.name || '',
  audience: plan.audience || 'all',
  priceMonthly: String(plan.priceMonthly ?? 0),
  priceYearly: String(plan.priceYearly ?? 0),
  includedPoints: String(plan.includedPoints ?? 0),
  commissionRate: plan.commissionRate == null ? '' : String(plan.commissionRate),
  features: Array.isArray(plan.features) ? plan.features.join('\n') : '',
  active: plan.active !== false,
  popular: Boolean(plan.popular),
  order: String(plan.order ?? 0),
});

const AdminPanel = () => {
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const [users, setUsers] = useState({ items: [], page: 1, total: 0, totalPages: 1 });
  const [userFilters, setUserFilters] = useState({ q: '', role: 'all', status: 'all' });
  const [usersLoading, setUsersLoading] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ points: '', reason: '' });
  const [adjusting, setAdjusting] = useState(false);

  const [skills, setSkills] = useState({ items: [], page: 1, total: 0, totalPages: 1 });
  const [skillFilters, setSkillFilters] = useState({ q: '', status: 'all', featured: 'all' });
  const [skillsLoading, setSkillsLoading] = useState(false);

  const [bookings, setBookings] = useState({ items: [], page: 1, total: 0, totalPages: 1 });
  const [bookingStatus, setBookingStatus] = useState('all');
  const [bookingsLoading, setBookingsLoading] = useState(false);

  const [payMode, setPayMode] = useState('payments');
  const [payments, setPayments] = useState({ items: [], page: 1, total: 0, totalPages: 1 });
  const [txs, setTxs] = useState({ items: [], page: 1, total: 0, totalPages: 1 });
  const [paymentsLoading, setPaymentsLoading] = useState(false);

  const [plans, setPlans] = useState([]);
  const [plansLoading, setPlansLoading] = useState(false);
  const [planSheetOpen, setPlanSheetOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [planForm, setPlanForm] = useState(defaultPlanForm);
  const [savingPlan, setSavingPlan] = useState(false);

  const [settingsForm, setSettingsForm] = useState(null);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  const [logs, setLogs] = useState({ items: [], page: 1, total: 0, totalPages: 1 });
  const [logAction, setLogAction] = useState('');
  const [logsLoading, setLogsLoading] = useState(false);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await getStats();
      setStats(res);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load platform stats.');
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const fetchUsers = useCallback(async (nextPage = 1, append = false) => {
    setUsersLoading(true);
    try {
      const res = await getUsers({
        page: nextPage, limit: 20,
        q: userFilters.q.trim() || undefined,
        role: userFilters.role, status: userFilters.status,
      });
      setUsers((prev) => ({
        items: append ? [...prev.items, ...(res.items || [])] : (res.items || []),
        page: res.page || nextPage,
        total: res.total || 0,
        totalPages: res.totalPages || 1,
      }));
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load users.');
    } finally {
      setUsersLoading(false);
    }
  }, [userFilters]);

  const fetchSkills = useCallback(async (nextPage = 1, append = false) => {
    setSkillsLoading(true);
    try {
      const res = await getSkills({
        page: nextPage, limit: 20,
        q: skillFilters.q.trim() || undefined,
        status: skillFilters.status, featured: skillFilters.featured,
      });
      setSkills((prev) => ({
        items: append ? [...prev.items, ...(res.items || [])] : (res.items || []),
        page: res.page || nextPage,
        total: res.total || 0,
        totalPages: res.totalPages || 1,
      }));
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load skills.');
    } finally {
      setSkillsLoading(false);
    }
  }, [skillFilters]);

  const fetchBookings = useCallback(async (nextPage = 1, append = false) => {
    setBookingsLoading(true);
    try {
      const res = await getBookings({ page: nextPage, limit: 20, status: bookingStatus });
      setBookings((prev) => ({
        items: append ? [...prev.items, ...(res.items || [])] : (res.items || []),
        page: res.page || nextPage,
        total: res.total || 0,
        totalPages: res.totalPages || 1,
      }));
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load sessions.');
    } finally {
      setBookingsLoading(false);
    }
  }, [bookingStatus]);

  const fetchPayments = useCallback(async (nextPage = 1, append = false, mode = payMode) => {
    setPaymentsLoading(true);
    try {
      if (mode === 'payments') {
        const res = await getPayments({ page: nextPage, limit: 20 });
        setPayments((prev) => ({
          items: append ? [...prev.items, ...(res.items || [])] : (res.items || []),
          page: res.page || nextPage,
          total: res.total || 0,
          totalPages: res.totalPages || 1,
        }));
      } else {
        const res = await getTransactions({ page: nextPage, limit: 20 });
        setTxs((prev) => ({
          items: append ? [...prev.items, ...(res.items || [])] : (res.items || []),
          page: res.page || nextPage,
          total: res.total || 0,
          totalPages: res.totalPages || 1,
        }));
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load payments.');
    } finally {
      setPaymentsLoading(false);
    }
  }, [payMode]);

  const fetchPlans = useCallback(async () => {
    setPlansLoading(true);
    try {
      const res = await getPlans();
      setPlans(Array.isArray(res?.plans) ? res.plans : []);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load plans.');
    } finally {
      setPlansLoading(false);
    }
  }, []);

  const fetchSettings = useCallback(async () => {
    setSettingsLoading(true);
    try {
      const res = await getSettings();
      const s = res?.settings || {};
      setSettingsForm({
        pointsPerRupee: String(s.pointsPerRupee ?? 1),
        callPointsPerMinute: String(s.callPointsPerMinute ?? 10),
        bookingCommissionRate: String(s.bookingCommissionRate ?? 0.1),
        callPlatformShare: String(s.callPlatformShare ?? 0.2),
        minTopupInr: String(s.minTopupInr ?? 100),
        supportEmail: s.supportEmail || '',
      });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load settings.');
    } finally {
      setSettingsLoading(false);
    }
  }, []);

  const fetchLogs = useCallback(async (nextPage = 1, append = false) => {
    setLogsLoading(true);
    try {
      const res = await getAuditLogs({ page: nextPage, limit: 30, action: logAction.trim() || undefined });
      setLogs((prev) => ({
        items: append ? [...prev.items, ...(res.items || [])] : (res.items || []),
        page: res.page || nextPage,
        total: res.total || 0,
        totalPages: res.totalPages || 1,
      }));
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load audit logs.');
    } finally {
      setLogsLoading(false);
    }
  }, [logAction]);

  useEffect(() => {
    if (tab === 'users') fetchUsers(1, false);
    if (tab === 'skills') fetchSkills(1, false);
    if (tab === 'bookings') fetchBookings(1, false);
    if (tab === 'payments') fetchPayments(1, false, payMode);
    if (tab === 'plans') fetchPlans();
    if (tab === 'settings') fetchSettings();
    if (tab === 'audit') fetchLogs(1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const statsData = stats?.stats || {};
  const revenueSeries = useMemo(() => (Array.isArray(stats?.revenueSeries) ? stats.revenueSeries : []).map((row) => ({
    month: row.month,
    revenue: Number(row.revenueInr || row.revenue || 0),
    bookings: Number(row.bookings || 0),
  })), [stats]);

  const growthSeries = useMemo(() => (Array.isArray(stats?.userGrowthSeries) ? stats.userGrowthSeries : []).map((row) => ({
    month: row.month,
    gurus: Number(row.gurus || 0),
    shishyas: Number(row.shishyas || 0),
    newUsers: Number(row.newUsers || 0),
    totalUsers: Number(row.totalUsers || 0),
  })), [stats]);

  const handleToggleUserStatus = async (user) => {
    const nextStatus = user.status === 'suspended' ? 'active' : 'suspended';
    try {
      const res = await updateUser(user._id, { status: nextStatus });
      setUsers((prev) => ({
        ...prev,
        items: prev.items.map((item) => (item._id === user._id ? { ...item, ...res.user } : item)),
      }));
      toast.success(nextStatus === 'suspended' ? 'User suspended.' : 'User reactivated.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not update user.');
    }
  };

  const handleRoleChange = async (user, role) => {
    if (role === user.role) return;
    try {
      const res = await updateUser(user._id, { role });
      setUsers((prev) => ({
        ...prev,
        items: prev.items.map((item) => (item._id === user._id ? { ...item, ...res.user } : item)),
      }));
      toast.success(`Role changed to ${role}.`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not update role.');
    }
  };

  const submitAdjust = async () => {
    const points = Number(adjustForm.points);
    if (!Number.isInteger(points) || points === 0) {
      toast.error('Enter a non-zero whole number of points.');
      return;
    }
    if (!adjustForm.reason.trim()) {
      toast.error('A reason is required.');
      return;
    }
    setAdjusting(true);
    try {
      await adjustWallet(adjustTarget._id, { points, reason: adjustForm.reason.trim() });
      toast.success(`Wallet adjusted for ${adjustTarget.name}.`);
      setAdjustTarget(null);
      setAdjustForm({ points: '', reason: '' });
      fetchUsers(1, false);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not adjust the wallet.');
    } finally {
      setAdjusting(false);
    }
  };

  const handleToggleSkill = async (skill, payload) => {
    try {
      const res = await updateSkill(skill._id, payload);
      setSkills((prev) => ({
        ...prev,
        items: prev.items.map((item) => (item._id === skill._id ? { ...item, ...res.skill } : item)),
      }));
      toast.success('Skill updated.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not update skill.');
    }
  };

  const openNewPlan = () => {
    setEditingPlan(null);
    setPlanForm(defaultPlanForm);
    setPlanSheetOpen(true);
  };

  const openEditPlan = (plan) => {
    setEditingPlan(plan);
    setPlanForm(planToForm(plan));
    setPlanSheetOpen(true);
  };

  const savePlan = async () => {
    if (!planForm.code.trim() || !planForm.name.trim()) {
      toast.error('Code and name are required.');
      return;
    }
    const payload = {
      code: planForm.code.trim(),
      name: planForm.name.trim(),
      audience: planForm.audience,
      priceMonthly: Number(planForm.priceMonthly) || 0,
      priceYearly: Number(planForm.priceYearly) || 0,
      includedPoints: Number(planForm.includedPoints) || 0,
      commissionRate: planForm.commissionRate === '' ? null : Number(planForm.commissionRate),
      features: planForm.features.split('\n').map((line) => line.trim()).filter(Boolean),
      active: planForm.active,
      popular: planForm.popular,
      order: Number(planForm.order) || 0,
    };
    setSavingPlan(true);
    try {
      if (editingPlan) {
        await updatePlan(editingPlan._id, payload);
        toast.success('Plan updated.');
      } else {
        await createPlan(payload);
        toast.success('Plan created.');
      }
      setPlanSheetOpen(false);
      fetchPlans();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not save the plan.');
    } finally {
      setSavingPlan(false);
    }
  };

  const saveSettings = async () => {
    if (!settingsForm) return;
    setSavingSettings(true);
    try {
      const res = await updateSettings({
        pointsPerRupee: Number(settingsForm.pointsPerRupee),
        callPointsPerMinute: Number(settingsForm.callPointsPerMinute),
        bookingCommissionRate: Number(settingsForm.bookingCommissionRate),
        callPlatformShare: Number(settingsForm.callPlatformShare),
        minTopupInr: Number(settingsForm.minTopupInr),
        supportEmail: settingsForm.supportEmail.trim(),
      });
      const s = res?.settings || {};
      setSettingsForm({
        pointsPerRupee: String(s.pointsPerRupee ?? settingsForm.pointsPerRupee),
        callPointsPerMinute: String(s.callPointsPerMinute ?? settingsForm.callPointsPerMinute),
        bookingCommissionRate: String(s.bookingCommissionRate ?? settingsForm.bookingCommissionRate),
        callPlatformShare: String(s.callPlatformShare ?? settingsForm.callPlatformShare),
        minTopupInr: String(s.minTopupInr ?? settingsForm.minTopupInr),
        supportEmail: s.supportEmail || settingsForm.supportEmail,
      });
      toast.success('Settings saved.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const renderOverview = () => {
    if (statsLoading && !stats) {
      return (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((item) => <Skeleton key={item} className="h-28 rounded-2xl" />)}
          </div>
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      );
    }
    return (
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label="Total users" value={Number(statsData.totalUsers || 0).toLocaleString('en-IN')} hint={`${statsData.gurus || 0} Gurus · ${statsData.shishyas || 0} Shishyas`} icon={Users} />
          <StatCard label="Active skills" value={Number(statsData.activeSkills || 0).toLocaleString('en-IN')} hint="Published and visible" icon={BookOpen} tone="accent" />
          <StatCard label="Bookings" value={Number(statsData.totalBookings || 0).toLocaleString('en-IN')} hint={`${statsData.confirmedBookings || 0} confirmed · ${statsData.completedBookings || 0} completed`} icon={CalendarDays} />
          <StatCard label="Revenue" value={formatInr(statsData.revenueInr)} hint="Sum of paid payments" icon={IndianRupee} tone="success" />
          <StatCard label="Points circulating" value={Number(statsData.pointsCirculating || 0).toLocaleString('en-IN')} hint="Across all wallets" icon={Coins} />
          <StatCard label="Admins" value={Number(statsData.admins || 0).toLocaleString('en-IN')} hint="Active console access" icon={ShieldCheck} />
        </div>

        <Card className="p-4 sm:p-5">
          <div className="mb-3">
            <h2 className="font-display text-xl font-semibold tracking-tight">Platform activity graph</h2>
            <p className="text-sm text-muted-foreground">A live 3D view of Gurus, Shishyas, skills, bookings and points.</p>
          </div>
          <Suspense fallback={<Skeleton className="h-72 w-full rounded-2xl sm:h-80" />}>
            <SkillGraph3D stats={statsData} />
          </Suspense>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold tracking-tight">Revenue & bookings</h2>
              <p className="text-sm text-muted-foreground">Last months of paid payments.</p>
            </div>
            <Button size="sm" variant="outline" onClick={loadStats} disabled={statsLoading}>
              <RefreshCw className={`mr-1.5 h-4 w-4 ${statsLoading ? 'animate-spin' : ''}`} /> Refresh
            </Button>
          </div>
          {revenueSeries.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No revenue data yet.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="adminRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={(value) => `₹${value}`} />
                  <Tooltip
                    contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '0.75rem' }}
                    formatter={(value, name) => [name === 'revenue' ? formatInr(value) : value, name === 'revenue' ? 'Revenue' : 'Bookings']}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#adminRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-4 sm:p-5">
            <div className="mb-3">
              <h2 className="font-display text-xl font-semibold tracking-tight">Guru &amp; Shishya growth</h2>
              <p className="text-sm text-muted-foreground">New members per month, last 6 months.</p>
            </div>
            {growthSeries.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">No growth data yet.</p>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={growthSeries} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <YAxis allowDecimals={false} stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <Tooltip
                      contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '0.75rem' }}
                    />
                    <Legend />
                    <Area type="monotone" dataKey="gurus" name="Gurus" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.2} strokeWidth={2} />
                    <Area type="monotone" dataKey="shishyas" name="Shishyas" stroke="hsl(var(--success))" fill="hsl(var(--success))" fillOpacity={0.2} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
          <Card className="p-4 sm:p-5">
            <div className="mb-3">
              <h2 className="font-display text-xl font-semibold tracking-tight">Overall growth</h2>
              <p className="text-sm text-muted-foreground">Total registered members over time.</p>
            </div>
            {growthSeries.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">No growth data yet.</p>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={growthSeries} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="adminTotalUsers" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(var(--accent-foreground))" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="hsl(var(--accent-foreground))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <YAxis allowDecimals={false} stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <Tooltip
                      contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '0.75rem' }}
                    />
                    <Area type="monotone" dataKey="totalUsers" name="Total users" stroke="hsl(var(--accent-foreground))" fill="url(#adminTotalUsers)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-4 sm:p-5">
            <h2 className="mb-3 font-display text-xl font-semibold tracking-tight">Recent users</h2>
            {(stats?.recentUsers || []).length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No users yet.</p>
            ) : (
              <ul className="space-y-3">
                {stats.recentUsers.map((item) => (
                  <li key={item._id} className="flex items-center gap-3">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={item.avatar} alt={item.name} />
                      <AvatarFallback>{initials(item.name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{item.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{item.email}</p>
                    </div>
                    <Badge variant={item.role === 'Admin' ? 'default' : item.role === 'Guru' ? 'success' : 'secondary'}>{item.role}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card className="p-4 sm:p-5">
            <h2 className="mb-3 font-display text-xl font-semibold tracking-tight">Recent bookings</h2>
            {(stats?.recentBookings || []).length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No bookings yet.</p>
            ) : (
              <ul className="space-y-3">
                {stats.recentBookings.map((item) => (
                  <li key={item._id} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{item.skill?.title || 'Skill'}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.shishya?.name || 'Shishya'} → {item.guru?.name || 'Guru'} · {formatInr(item.totalAmount)}
                      </p>
                    </div>
                    <Badge variant={statusVariant(item.status)}>{item.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    );
  };

  const renderUsers = () => (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={userFilters.q}
            onChange={(event) => setUserFilters((prev) => ({ ...prev, q: event.target.value }))}
            onKeyDown={(event) => { if (event.key === 'Enter') fetchUsers(1, false); }}
            placeholder="Search name or email"
            aria-label="Search users"
            className="pl-9"
          />
        </div>
        <FilterSelect label="Roles" value={userFilters.role} onChange={(value) => setUserFilters((prev) => ({ ...prev, role: value }))} options={ROLE_OPTIONS} />
        <FilterSelect label="Statuses" value={userFilters.status} onChange={(value) => setUserFilters((prev) => ({ ...prev, status: value }))} options={STATUS_OPTIONS} />
        <Button onClick={() => fetchUsers(1, false)} disabled={usersLoading}>
          {usersLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Apply
        </Button>
      </div>

      {usersLoading && users.items.length === 0 ? (
        <div className="space-y-2">{[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-20 rounded-2xl" />)}</div>
      ) : users.items.length === 0 ? (
        <EmptyCard icon={Users} title="No users found" description="Try a different search or filter." />
      ) : (
        <div className="space-y-2">
          {users.items.map((user) => (
            <Card key={user._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar className="h-11 w-11">
                  <AvatarImage src={user.avatar} alt={user.name} />
                  <AvatarFallback>{initials(user.name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold">{user.name}</p>
                    <Badge variant={statusVariant(user.status)}>{user.status}</Badge>
                    {user.plan ? <Badge variant="outline">{user.plan.name}</Badge> : null}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <PointsIcon className="h-3.5 w-3.5" /> {Number(user.wallet?.balancePoints || 0).toLocaleString('en-IN')} pts · joined {formatDate(user.createdAt)}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select value={user.role} onValueChange={(value) => handleRoleChange(user, value)}>
                  <SelectTrigger aria-label={`Role for ${user.name}`} className="w-[130px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['Shishya', 'Guru', 'Admin'].map((role) => <SelectItem key={role} value={role}>{role}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button size="sm" variant="outline" onClick={() => { setAdjustTarget(user); setAdjustForm({ points: '', reason: '' }); }}>
                  <WalletIcon className="h-4 w-4" /> Points
                </Button>
                <Button size="sm" variant={user.status === 'suspended' ? 'default' : 'destructive'} onClick={() => handleToggleUserStatus(user)}>
                  {user.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                </Button>
              </div>
            </Card>
          ))}
          <PageFooter page={users.page} totalPages={users.totalPages} total={users.total} onMore={() => fetchUsers(users.page + 1, true)} loading={usersLoading} />
        </div>
      )}
    </div>
  );

  const renderSkills = () => (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={skillFilters.q}
            onChange={(event) => setSkillFilters((prev) => ({ ...prev, q: event.target.value }))}
            onKeyDown={(event) => { if (event.key === 'Enter') fetchSkills(1, false); }}
            placeholder="Search skills"
            aria-label="Search skills"
            className="pl-9"
          />
        </div>
        <FilterSelect label="Statuses" value={skillFilters.status} onChange={(value) => setSkillFilters((prev) => ({ ...prev, status: value }))} options={SKILL_STATUS_OPTIONS} />
        <FilterSelect label="Featured" value={skillFilters.featured} onChange={(value) => setSkillFilters((prev) => ({ ...prev, featured: value }))} options={['all', 'true', 'false']} />
        <Button onClick={() => fetchSkills(1, false)} disabled={skillsLoading}>
          {skillsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Apply
        </Button>
      </div>

      {skillsLoading && skills.items.length === 0 ? (
        <div className="space-y-2">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-20 rounded-2xl" />)}</div>
      ) : skills.items.length === 0 ? (
        <EmptyCard icon={BookOpen} title="No skills found" description="Try a different search or filter." />
      ) : (
        <div className="space-y-2">
          {skills.items.map((skill) => (
            <Card key={skill._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-semibold">{skill.title}</p>
                  <Badge variant={statusVariant(skill.status || 'active')}>{skill.status || 'active'}</Badge>
                  {skill.featured ? <Badge variant="default">Featured</Badge> : null}
                </div>
                <p className="text-xs text-muted-foreground">
                  by {skill.guru?.name || 'Guru'} · {formatInr(skill.hourlyRate)}/hr · {skill.mode || 'Online'}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                  <Star className="h-3.5 w-3.5 text-primary" /> {Number(skill.averageRating || 0).toFixed(1)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => handleToggleSkill(skill, { featured: !skill.featured })}>
                  {skill.featured ? 'Unfeature' : 'Feature'}
                </Button>
                <Button
                  size="sm"
                  variant={(skill.status || 'active') === 'flagged' ? 'default' : 'destructive'}
                  onClick={() => handleToggleSkill(skill, { status: (skill.status || 'active') === 'flagged' ? 'active' : 'flagged' })}
                >
                  {(skill.status || 'active') === 'flagged' ? 'Restore' : 'Flag'}
                </Button>
              </div>
            </Card>
          ))}
          <PageFooter page={skills.page} totalPages={skills.totalPages} total={skills.total} onMore={() => fetchSkills(skills.page + 1, true)} loading={skillsLoading} />
        </div>
      )}
    </div>
  );

  const renderBookings = () => (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <FilterSelect label="Statuses" value={bookingStatus} onChange={setBookingStatus} options={BOOKING_STATUS_OPTIONS} />
        <Button variant="outline" onClick={() => fetchBookings(1, false)} disabled={bookingsLoading}>
          {bookingsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Refresh
        </Button>
      </div>
      {bookingsLoading && bookings.items.length === 0 ? (
        <div className="space-y-2">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-20 rounded-2xl" />)}</div>
      ) : bookings.items.length === 0 ? (
        <EmptyCard icon={CalendarDays} title="No sessions found" description="Bookings will appear here as learners book Gurus." />
      ) : (
        <div className="space-y-2">
          {bookings.items.map((booking) => (
            <Card key={booking._id} className="flex items-center justify-between gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{booking.skill?.title || 'Skill'}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {booking.shishya?.name || 'Shishya'} → {booking.guru?.name || 'Guru'}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {formatDate(booking.startTime)} · {booking.durationMinutes || 60} min · {formatInr(booking.totalAmount)}
                </p>
              </div>
              <Badge variant={statusVariant(booking.status)}>{booking.status}</Badge>
            </Card>
          ))}
          <PageFooter page={bookings.page} totalPages={bookings.totalPages} total={bookings.total} onMore={() => fetchBookings(bookings.page + 1, true)} loading={bookingsLoading} />
        </div>
      )}
    </div>
  );

  const renderPayments = () => {
    const data = payMode === 'payments' ? payments : txs;
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant={payMode === 'payments' ? 'default' : 'outline'} onClick={() => { setPayMode('payments'); fetchPayments(1, false, 'payments'); }}>
            <CreditCard className="h-4 w-4" /> Payments
          </Button>
          <Button size="sm" variant={payMode === 'points' ? 'default' : 'outline'} onClick={() => { setPayMode('points'); fetchPayments(1, false, 'points'); }}>
            <PointsIcon className="h-4 w-4" /> Point ledger
          </Button>
        </div>
        {paymentsLoading && data.items.length === 0 ? (
          <div className="space-y-2">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-16 rounded-2xl" />)}</div>
        ) : data.items.length === 0 ? (
          <EmptyCard icon={CreditCard} title="Nothing here yet" description="Payments and point movements will show here." />
        ) : (
          <div className="space-y-2">
            {data.items.map((item) => (
              payMode === 'payments' ? (
                <Card key={item._id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{item.user?.name || 'User'} · {formatInr(item.amountInr)}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.purpose}{item.planCode ? ` · ${item.planCode}` : ''} · {item.providerOrderId}
                    </p>
                    <p className="text-xs text-muted-foreground">{formatDate(item.createdAt)}</p>
                  </div>
                  <Badge variant={statusVariant(item.status)}>{item.status}</Badge>
                </Card>
              ) : (
                <Card key={item._id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{item.user?.name || 'User'} · {item.description || item.type}</p>
                    <p className="truncate text-xs text-muted-foreground">{item.type} · {formatDate(item.createdAt)}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={`text-sm font-semibold ${Number(item.points) >= 0 ? 'text-success' : 'text-destructive'}`}>
                      {Number(item.points) > 0 ? '+' : ''}{Number(item.points || 0).toLocaleString('en-IN')} pts
                    </p>
                    <p className="text-[11px] text-muted-foreground">Bal. {Number(item.balanceAfter || 0).toLocaleString('en-IN')}</p>
                  </div>
                </Card>
              )
            ))}
            <PageFooter
              page={data.page}
              totalPages={data.totalPages}
              total={data.total}
              onMore={() => fetchPayments(data.page + 1, true, payMode)}
              loading={paymentsLoading}
            />
          </div>
        )}
      </div>
    );
  };

  const renderPlans = () => (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={openNewPlan}><Plus className="h-4 w-4" /> New plan</Button>
      </div>
      {plansLoading && plans.length === 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-56 rounded-2xl" />)}</div>
      ) : plans.length === 0 ? (
        <EmptyCard icon={Star} title="No plans yet" description="Create your first plan for learners or Gurus." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => (
            <Card key={plan._id} className="flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display text-lg font-semibold">{plan.name}</p>
                  <p className="text-xs text-muted-foreground">{plan.code} · {plan.audience}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge variant={plan.active ? 'success' : 'outline'}>{plan.active ? 'Active' : 'Hidden'}</Badge>
                  {plan.popular ? <Badge variant="default">Popular</Badge> : null}
                </div>
              </div>
              <p className="mt-3 text-sm font-semibold">{formatInr(plan.priceMonthly)}/mo · {formatInr(plan.priceYearly)}/yr</p>
              <p className="text-xs text-muted-foreground">
                {plan.includedPoints || 0} bonus points{plan.commissionRate != null ? ` · ${Math.round(Number(plan.commissionRate) * 100)}% commission` : ''}
              </p>
              <ul className="mt-2 flex-1 space-y-1 text-xs text-muted-foreground">
                {(plan.features || []).slice(0, 4).map((feature) => <li key={feature}>· {feature}</li>)}
              </ul>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => openEditPlan(plan)}>
                <Pencil className="h-4 w-4" /> Edit
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  const renderSettings = () => (
    settingsLoading && !settingsForm ? (
      <div className="grid gap-4 sm:grid-cols-2">{[0, 1, 2, 3, 4, 5].map((item) => <Skeleton key={item} className="h-20 rounded-2xl" />)}</div>
    ) : settingsForm ? (
      <Card className="space-y-4 p-4 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="set-points">Points per rupee</Label>
            <Input id="set-points" type="number" min="1" value={settingsForm.pointsPerRupee} onChange={(event) => setSettingsForm((prev) => ({ ...prev, pointsPerRupee: event.target.value }))} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="set-call-rate">Call points per minute</Label>
            <Input id="set-call-rate" type="number" min="1" value={settingsForm.callPointsPerMinute} onChange={(event) => setSettingsForm((prev) => ({ ...prev, callPointsPerMinute: event.target.value }))} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="set-commission">Booking commission rate (0–0.5)</Label>
            <Input id="set-commission" type="number" step="0.01" min="0" max="0.5" value={settingsForm.bookingCommissionRate} onChange={(event) => setSettingsForm((prev) => ({ ...prev, bookingCommissionRate: event.target.value }))} />
            <p className="text-xs text-muted-foreground">{Math.round(Number(settingsForm.bookingCommissionRate || 0) * 100)}% of each paid booking</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="set-share">Call platform share (0–1)</Label>
            <Input id="set-share" type="number" step="0.01" min="0" max="1" value={settingsForm.callPlatformShare} onChange={(event) => setSettingsForm((prev) => ({ ...prev, callPlatformShare: event.target.value }))} />
            <p className="text-xs text-muted-foreground">{Math.round(Number(settingsForm.callPlatformShare || 0) * 100)}% kept by the platform</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="set-min">Minimum top-up (₹)</Label>
            <Input id="set-min" type="number" min="1" value={settingsForm.minTopupInr} onChange={(event) => setSettingsForm((prev) => ({ ...prev, minTopupInr: event.target.value }))} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="set-email">Support email</Label>
            <Input id="set-email" type="email" value={settingsForm.supportEmail} onChange={(event) => setSettingsForm((prev) => ({ ...prev, supportEmail: event.target.value }))} />
          </div>
        </div>
        <div className="flex justify-end">
          <Button onClick={saveSettings} disabled={savingSettings}>
            {savingSettings ? <Loader2 className="h-4 w-4 animate-spin" /> : <SettingsIcon className="h-4 w-4" />} Save settings
          </Button>
        </div>
      </Card>
    ) : (
      <EmptyCard icon={SettingsIcon} title="Settings unavailable" description="Could not load platform settings." />
    )
  );

  const renderAudit = () => (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={logAction}
          onChange={(event) => setLogAction(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter') fetchLogs(1, false); }}
          placeholder="Filter by action (for example wallet.adjust)"
          aria-label="Filter audit logs"
          className="flex-1"
        />
        <Button onClick={() => fetchLogs(1, false)} disabled={logsLoading}>
          {logsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Apply
        </Button>
      </div>
      {logsLoading && logs.items.length === 0 ? (
        <div className="space-y-2">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-16 rounded-2xl" />)}</div>
      ) : logs.items.length === 0 ? (
        <EmptyCard icon={ScrollText} title="No audit entries" description="Admin actions will be recorded here." />
      ) : (
        <div className="space-y-2">
          {logs.items.map((log) => (
            <Card key={log._id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{log.action}</p>
                  <p className="text-xs text-muted-foreground">
                    {log.actor?.name || 'System'}{log.actor?.email ? ` (${log.actor.email})` : ''} · {log.targetType || '—'} {log.targetId || ''}
                  </p>
                  {log.meta ? (
                    <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-words rounded-lg bg-muted/60 p-2 text-[11px] text-muted-foreground">
                      {JSON.stringify(log.meta)}
                    </pre>
                  ) : null}
                </div>
                <span className="shrink-0 text-[11px] text-muted-foreground">{formatDate(log.createdAt)}</span>
              </div>
            </Card>
          ))}
          <PageFooter page={logs.page} totalPages={logs.totalPages} total={logs.total} onMore={() => fetchLogs(logs.page + 1, true)} loading={logsLoading} />
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Admin"
        title="Platform console"
        subtitle="Users, skills, sessions, payments, plans and platform settings."
        actions={(
          <Button variant="outline" size="sm" onClick={loadStats} disabled={statsLoading}>
            <RefreshCw className={`h-4 w-4 ${statsLoading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        )}
      />

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar" role="tablist" aria-label="Admin sections">
        {TABS.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={tab === item.value}
            onClick={() => setTab(item.value)}
            className={`min-h-[44px] shrink-0 rounded-full border px-4 text-sm font-semibold transition ${
              tab === item.value
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-foreground hover:border-primary/40'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && renderOverview()}
      {tab === 'users' && renderUsers()}
      {tab === 'skills' && renderSkills()}
      {tab === 'bookings' && renderBookings()}
      {tab === 'payments' && renderPayments()}
      {tab === 'plans' && renderPlans()}
      {tab === 'settings' && renderSettings()}
      {tab === 'audit' && renderAudit()}

      <BottomSheet
        open={Boolean(adjustTarget)}
        onOpenChange={(open) => { if (!open && !adjusting) { setAdjustTarget(null); } }}
        title={adjustTarget ? `Adjust points · ${adjustTarget.name}` : 'Adjust points'}
        description="Positive values add points. Negative values subtract points."
        footer={(
          <Button className="w-full" onClick={submitAdjust} disabled={adjusting}>
            {adjusting ? <Loader2 className="h-4 w-4 animate-spin" /> : <PointsIcon className="h-4 w-4" />} Apply adjustment
          </Button>
        )}
      >
        <div className="space-y-4 px-5 pb-2 sm:px-6">
          <div className="space-y-1.5">
            <Label htmlFor="adjust-points">Points</Label>
            <Input id="adjust-points" type="number" step="1" value={adjustForm.points} onChange={(event) => setAdjustForm((prev) => ({ ...prev, points: event.target.value }))} placeholder="For example 100 or -50" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="adjust-reason">Reason</Label>
            <Textarea id="adjust-reason" rows={3} value={adjustForm.reason} onChange={(event) => setAdjustForm((prev) => ({ ...prev, reason: event.target.value }))} placeholder="Why are you adjusting this wallet?" />
          </div>
        </div>
      </BottomSheet>

      <BottomSheet
        open={planSheetOpen}
        onOpenChange={(open) => { if (!savingPlan) setPlanSheetOpen(open); }}
        title={editingPlan ? `Edit ${editingPlan.name}` : 'New plan'}
        description="Plans appear on the pricing page when active."
        footer={(
          <Button className="w-full" onClick={savePlan} disabled={savingPlan}>
            {savingPlan ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {editingPlan ? 'Save plan' : 'Create plan'}
          </Button>
        )}
      >
        <div className="space-y-3 px-5 pb-2 sm:px-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="plan-code">Code</Label>
              <Input id="plan-code" value={planForm.code} onChange={(event) => setPlanForm((prev) => ({ ...prev, code: event.target.value }))} placeholder="premium_guru" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plan-name">Name</Label>
              <Input id="plan-name" value={planForm.name} onChange={(event) => setPlanForm((prev) => ({ ...prev, name: event.target.value }))} placeholder="Guru Pro" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plan-audience">Audience</Label>
              <Select value={planForm.audience} onValueChange={(value) => setPlanForm((prev) => ({ ...prev, audience: value }))}>
                <SelectTrigger id="plan-audience"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['all', 'Shishya', 'Guru'].map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plan-order">Order</Label>
              <Input id="plan-order" type="number" value={planForm.order} onChange={(event) => setPlanForm((prev) => ({ ...prev, order: event.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plan-monthly">Monthly price (₹)</Label>
              <Input id="plan-monthly" type="number" min="0" value={planForm.priceMonthly} onChange={(event) => setPlanForm((prev) => ({ ...prev, priceMonthly: event.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plan-yearly">Yearly price (₹)</Label>
              <Input id="plan-yearly" type="number" min="0" value={planForm.priceYearly} onChange={(event) => setPlanForm((prev) => ({ ...prev, priceYearly: event.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plan-points">Included points</Label>
              <Input id="plan-points" type="number" min="0" value={planForm.includedPoints} onChange={(event) => setPlanForm((prev) => ({ ...prev, includedPoints: event.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plan-commission">Commission rate (optional, 0–0.5)</Label>
              <Input id="plan-commission" type="number" step="0.01" min="0" max="0.5" value={planForm.commissionRate} onChange={(event) => setPlanForm((prev) => ({ ...prev, commissionRate: event.target.value }))} placeholder="0.05" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-features">Features (one per line)</Label>
            <Textarea id="plan-features" rows={4} value={planForm.features} onChange={(event) => setPlanForm((prev) => ({ ...prev, features: event.target.value }))} />
          </div>
          <div className="flex flex-wrap gap-4">
            <label className="flex min-h-[44px] items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={planForm.active} onChange={(event) => setPlanForm((prev) => ({ ...prev, active: event.target.checked }))} className="h-4 w-4 accent-[hsl(var(--primary))]" />
              Active
            </label>
            <label className="flex min-h-[44px] items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={planForm.popular} onChange={(event) => setPlanForm((prev) => ({ ...prev, popular: event.target.checked }))} className="h-4 w-4 accent-[hsl(var(--primary))]" />
              Popular
            </label>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};

export default AdminPanel;
