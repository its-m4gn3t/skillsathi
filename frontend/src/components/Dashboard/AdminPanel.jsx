import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Users, BookOpen, CalendarDays, IndianRupee, Coins, ShieldCheck, Star,
  Search, RefreshCw, Loader2, Coins as PointsIcon, Settings as SettingsIcon,
  ScrollText, CreditCard, Pencil, Plus, Wallet as WalletIcon, Eye, Trash2,
  UserPlus, GraduationCap, Presentation,   MessagesSquare, MessageCircle, Send, MessageSquare, Bell,
  LayoutDashboard, Crown, TrendingUp, ExternalLink, History, Ban, Gift, ArrowRight,
} from 'lucide-react';
import {
  getStats, getUsers, createUser, getUserDetails, updateUser, deleteUser,
  getSkills, updateSkill, getBookings,
  getTransactions, getPayments, adjustWallet, getPlans, createPlan, updatePlan,
  getAuditLogs, getSettings, updateSettings,
  getSupportThreads, getSupportThread, sendSupportReply as postSupportReply,
  loadSupportPoints,
  getPremiumSubscribers, getPremiumPlan, getPremiumHistory,
  grantPremium, revokePremium, updatePremiumPrice,
} from '@/services/admin';
import { getQaSubmissions } from '@/services/community';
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
import api from '@/utils/api';
import { gsap } from 'gsap';

import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';

const TAB_GROUPS = [
  {
    label: 'General',
    items: [
      { value: 'overview', label: 'Overview', icon: LayoutDashboard, description: 'Platform pulse, revenue and recent activity.' },
    ],
  },
  {
    label: 'People',
    items: [
      { value: 'users', label: 'Users', icon: Users, description: 'Search, edit, verify and manage accounts.' },
      { value: 'support', label: 'Top-up chat', icon: MessageCircle, description: 'Reply to users and load wallet points.' },
      { value: 'topup', label: 'Top-up by UID', icon: Plus, description: 'Credit points to a UID after a cash payment.' },
      { value: 'mint', label: 'Mint', icon: Coins, description: 'Mint coins to a user account.' },
      { value: 'notify', label: 'Notify', icon: Bell, description: 'Send a notification to one user or everyone.' },
    ],
  },
  {
    label: 'Content',
    items: [
      { value: 'skills', label: 'Skills', icon: BookOpen, description: 'Feature or flag skills on the platform.' },
      { value: 'bookings', label: 'Sessions', icon: CalendarDays, description: 'Bookings between Shishyas and Gurus.' },
      { value: 'qa', label: 'Q&A', icon: MessageSquare, description: 'Recent Tech Q&A submissions.' },
    ],
  },
  {
    label: 'Finance',
    items: [
      { value: 'payments', label: 'Payments', icon: CreditCard, description: 'Payments and the points ledger.' },
      { value: 'plans', label: 'Plans', icon: Star, description: 'Pricing plans for learners and Gurus.' },
      { value: 'premium', label: 'Premium', icon: Crown, description: 'Subscribers, complimentary grants and the annual price.' },
    ],
  },
  {
    label: 'System',
    items: [
      { value: 'settings', label: 'Settings', icon: SettingsIcon, description: 'Economy, commission and support contact.' },
      { value: 'audit', label: 'Audit', icon: ScrollText, description: 'Record of admin actions.' },
    ],
  },
];

const TABS = TAB_GROUPS.flatMap((group) => group.items);

const PREMIUM_STATUS_OPTIONS = ['all', 'active', 'expired', 'cancelled'];

const subscriptionVariant = (status) => {
  if (status === 'active') return 'success';
  if (status === 'expired') return 'warning';
  if (status === 'cancelled') return 'destructive';
  return 'secondary';
};

const STATUS_OPTIONS = ['all', 'active', 'suspended'];
const SKILL_STATUS_OPTIONS = ['all', 'active', 'flagged'];
const BOOKING_STATUS_OPTIONS = ['all', 'Pending', 'Confirmed', 'Completed', 'Cancelled'];

const formatInr = (value) => `NRS ${Number(value || 0).toLocaleString('en-IN')}`;
const formatCount = (value) => Number(value || 0).toLocaleString('en-IN');
const formatInrCompact = (value) => {
  const amount = Number(value || 0);
  if (amount >= 10000000) return `NRS ${(amount / 10000000).toLocaleString('en-IN', { maximumFractionDigits: 2 })} Cr`;
  if (amount >= 100000) return `NRS ${(amount / 100000).toLocaleString('en-IN', { maximumFractionDigits: 1 })} L`;
  return formatInr(amount);
};
const formatPointsCompact = (value) => {
  const points = Number(value || 0);
  if (points >= 10000000) return `${(points / 10000000).toLocaleString('en-IN', { maximumFractionDigits: 2 })} Cr`;
  if (points >= 100000) return `${(points / 100000).toLocaleString('en-IN', { maximumFractionDigits: 1 })} L`;
  return formatCount(points);
};
const formatNrsText = (value) => String(value || '').replace(/₹\s*/g, 'NRS ');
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

const SectionIntro = ({ meta }) => {
  if (!meta) return null;
  const Icon = meta.icon;
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <h2 className="font-display text-2xl font-semibold leading-tight tracking-tight">{meta.label}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{meta.description}</p>
      </div>
    </div>
  );
};

const MiniStat = ({ icon, label, value, hint, onClick }) => {
  const Icon = icon;
  const content = (
    <>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground sm:h-10 sm:w-10">
        <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[11px] font-medium text-muted-foreground sm:text-xs">{label}</span>
        <span className="block font-display text-lg font-semibold leading-tight sm:text-xl">{value}</span>
        {hint ? <span className="mt-0.5 hidden text-[11px] leading-snug text-muted-foreground line-clamp-2 sm:block">{hint}</span> : null}
      </span>
    </>
  );
  const classes = 'flex w-full min-w-0 items-center gap-2.5 rounded-2xl border border-border bg-card p-3 text-left shadow-paper transition sm:gap-3 sm:p-3.5';
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${classes} hover:border-primary/40 hover:bg-accent/50`}>
        {content}
      </button>
    );
  }
  return <div className={classes}>{content}</div>;
};

const kpiTones = {
  default: 'bg-secondary text-foreground',
  success: 'bg-success/15 text-success',
  accent: 'bg-primary/15 text-primary',
};

const OverviewKpi = ({ label, value, title, hint, icon, tone = 'default' }) => {
  const Icon = icon;
  return (
    <Card className="min-w-0 overflow-hidden p-3.5 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[11px] font-semibold text-muted-foreground sm:text-xs">{label}</p>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-9 sm:w-9 sm:rounded-xl ${kpiTones[tone] || kpiTones.default}`}>
          <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 truncate font-display text-xl font-semibold leading-tight tracking-tight tabular-nums sm:text-2xl" title={title || String(value)}>
        {value}
      </p>
      {hint ? <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground sm:text-xs">{hint}</p> : null}
    </Card>
  );
};

const defaultUserForm = {
  name: '', email: '', password: '', role: 'Shishya', status: 'active', kyc_status: 'pending', phone: '', bio: '', permissions: '',
};

const userToForm = (user) => ({
  name: user.name || '',
  email: user.email || '',
  password: '',
  role: user.role || 'Shishya',
  status: user.status || 'active',
  kyc_status: user.kyc_status || 'pending',
  phone: user.phone || '',
  bio: user.bio || '',
  permissions: Array.isArray(user.permissions) ? user.permissions.join('\n') : '',
});

const ROLE_CHIPS = [
  { value: 'all', label: 'All' },
  { value: 'Guru', label: 'Gurus' },
  { value: 'Shishya', label: 'Shishyas' },
  { value: 'Admin', label: 'Admins' },
];

const KYC_OPTIONS = ['pending', 'verified', 'rejected'];

const kycVariant = (status) => {
  if (status === 'verified') return 'success';
  if (status === 'rejected') return 'destructive';
  return 'warning';
};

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
  const [userSheetOpen, setUserSheetOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState(defaultUserForm);
  const [savingUser, setSavingUser] = useState(false);
  const [recordTarget, setRecordTarget] = useState(null);
  const [recordData, setRecordData] = useState(null);
  const [recordLoading, setRecordLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingUser, setDeletingUser] = useState(false);

  const [supportThreads, setSupportThreads] = useState([]);
  const [supportThreadsLoading, setSupportThreadsLoading] = useState(false);
  const [supportActiveId, setSupportActiveId] = useState(null);
  const [supportChat, setSupportChat] = useState(null);
  const [supportChatLoading, setSupportChatLoading] = useState(false);
  const [supportText, setSupportText] = useState('');
  const [supportSending, setSupportSending] = useState(false);
  const [loadPointsValue, setLoadPointsValue] = useState('');
  const [loadNote, setLoadNote] = useState('');
  const [loadingPoints, setLoadingPoints] = useState(false);
  const supportMessagesRef = useRef(null);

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

  const [qaItems, setQaItems] = useState([]);
  const [qaLoading, setQaLoading] = useState(false);

  const [topupForm, setTopupForm] = useState({ uid: '', points: '', reason: '' });
  const [topupLoading, setTopupLoading] = useState(false);
  const [mintForm, setMintForm] = useState({ userId: '', points: '', reason: '' });
  const [mintLoading, setMintLoading] = useState(false);
  const [notifyForm, setNotifyForm] = useState({ title: '', body: '', audience: 'all', link: '' });
  const [notifyLoading, setNotifyLoading] = useState(false);
  const [notifyUserQuery, setNotifyUserQuery] = useState('');
  const [notifyUserResults, setNotifyUserResults] = useState([]);
  const [notifyUserSearching, setNotifyUserSearching] = useState(false);
  const [notifySelectedUser, setNotifySelectedUser] = useState(null);

  const [premiumSubs, setPremiumSubs] = useState([]);
  const [premiumLoading, setPremiumLoading] = useState(false);
  const [premiumUid, setPremiumUid] = useState('');
  const [premiumStatus, setPremiumStatus] = useState('all');
  const [premiumPlan, setPremiumPlan] = useState(null);
  const [premiumPrice, setPremiumPrice] = useState('');
  const [savingPrice, setSavingPrice] = useState(false);
  const [grantSheetOpen, setGrantSheetOpen] = useState(false);
  const [grantForm, setGrantForm] = useState({ reason: '', months: '12' });
  const [grantUserQuery, setGrantUserQuery] = useState('');
  const [grantUserResults, setGrantUserResults] = useState([]);
  const [grantUserSearching, setGrantUserSearching] = useState(false);
  const [grantSelectedUser, setGrantSelectedUser] = useState(null);
  const [granting, setGranting] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [revoking, setRevoking] = useState(false);
  const [historyTarget, setHistoryTarget] = useState(null);
  const [historyData, setHistoryData] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const panelRef = useRef(null);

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

  const fetchUsers = useCallback(async (nextPage = 1, append = false, filters = userFilters) => {
    setUsersLoading(true);
    try {
      const res = await getUsers({
        page: nextPage, limit: 20,
        q: filters.q.trim() || undefined,
        role: filters.role, status: filters.status,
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

  const fetchQa = useCallback(async () => {
    setQaLoading(true);
    try {
      const res = await getQaSubmissions();
      setQaItems(Array.isArray(res?.items) ? res.items : (Array.isArray(res) ? res : []));
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load Q&A submissions.');
    } finally {
      setQaLoading(false);
    }
  }, []);

  const fetchPremium = useCallback(async (overrides = {}) => {
    setPremiumLoading(true);
    try {
      const uid = overrides.uid ?? premiumUid;
      const status = overrides.status ?? premiumStatus;
      const params = {};
      if (uid.trim()) params.uid = uid.trim();
      if (status !== 'all') params.status = status;
      const [subsRes, planRes] = await Promise.all([
        getPremiumSubscribers(params),
        getPremiumPlan(),
      ]);
      setPremiumSubs(Array.isArray(subsRes?.subscribers) ? subsRes.subscribers : []);
      setPremiumPlan(planRes?.plan || null);
      setPremiumPrice(String(planRes?.priceYearly ?? 5000));
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load Premium members.');
    } finally {
      setPremiumLoading(false);
    }
  }, [premiumUid, premiumStatus]);

  useEffect(() => {
    if (!grantSheetOpen) return undefined;
    const timer = setTimeout(async () => {
      setGrantUserSearching(true);
      try {
        const res = await getUsers({ page: 1, limit: 8, q: grantUserQuery.trim() || undefined });
        setGrantUserResults(Array.isArray(res?.items) ? res.items : []);
      } catch {
        setGrantUserResults([]);
      } finally {
        setGrantUserSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [grantSheetOpen, grantUserQuery]);

  useEffect(() => {
    if (tab !== 'notify' || notifyForm.audience !== 'specific') return undefined;
    const timer = setTimeout(async () => {
      setNotifyUserSearching(true);
      try {
        const res = await getUsers({ page: 1, limit: 8, q: notifyUserQuery.trim() || undefined });
        setNotifyUserResults(Array.isArray(res?.items) ? res.items : []);
      } catch {
        setNotifyUserResults([]);
      } finally {
        setNotifyUserSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [tab, notifyForm.audience, notifyUserQuery]);

  const openGrantSheet = () => {
    setGrantForm({ reason: '', months: '12' });
    setGrantUserQuery('');
    setGrantUserResults([]);
    setGrantSelectedUser(null);
    setGrantSheetOpen(true);
  };

  const submitGrant = async () => {
    if (!grantSelectedUser) {
      toast.error('Select a user first.');
      return;
    }
    if (!grantForm.reason.trim()) {
      toast.error('An audit reason is required.');
      return;
    }
    setGranting(true);
    try {
      await grantPremium({
        userId: grantSelectedUser._id,
        reason: grantForm.reason.trim(),
        months: Math.max(1, Number(grantForm.months) || 12),
      });
      toast.success(`Premium granted to ${grantSelectedUser.name}.`);
      setGrantSheetOpen(false);
      fetchPremium();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not grant Premium.');
    } finally {
      setGranting(false);
    }
  };

  const submitRevoke = async () => {
    if (!revokeTarget) return;
    if (!revokeReason.trim()) {
      toast.error('An audit reason is required.');
      return;
    }
    const userId = revokeTarget.user?._id || revokeTarget.user;
    if (!userId) return;
    setRevoking(true);
    try {
      await revokePremium(userId, { reason: revokeReason.trim() });
      toast.success(`Premium revoked for ${revokeTarget.user?.name || 'the user'}.`);
      setRevokeTarget(null);
      setRevokeReason('');
      fetchPremium();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not revoke Premium.');
    } finally {
      setRevoking(false);
    }
  };

  const openPremiumHistory = async (user) => {
    setHistoryTarget(user);
    setHistoryData(null);
    setHistoryLoading(true);
    try {
      const res = await getPremiumHistory(user._id);
      setHistoryData(res);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load membership history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const savePremiumPrice = async () => {
    const amount = Number(premiumPrice);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error('Enter a positive yearly price.');
      return;
    }
    setSavingPrice(true);
    try {
      const res = await updatePremiumPrice({ priceYearly: amount });
      setPremiumPlan(res?.plan || null);
      setPremiumPrice(String(res?.plan?.priceYearly ?? amount));
      toast.success('Premium annual price updated.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not update the price.');
    } finally {
      setSavingPrice(false);
    }
  };

  const fetchSupportThreads = useCallback(async (silent = false) => {
    if (!silent) setSupportThreadsLoading(true);
    try {
      const res = await getSupportThreads();
      setSupportThreads(Array.isArray(res?.threads) ? res.threads : []);
    } catch (err) {
      if (!silent) toast.error(err?.response?.data?.message || 'Could not load top-up chats.');
    } finally {
      if (!silent) setSupportThreadsLoading(false);
    }
  }, []);

  const openSupportThread = useCallback(async (userId, silent = false) => {
    if (!userId) return;
    if (!silent) setSupportChatLoading(true);
    try {
      const res = await getSupportThread(userId);
      setSupportChat(res);
    } catch (err) {
      if (!silent) toast.error(err?.response?.data?.message || 'Could not load this chat.');
    } finally {
      if (!silent) setSupportChatLoading(false);
    }
  }, []);

  const selectSupportThread = (userId) => {
    setSupportActiveId(userId);
    setSupportChat(null);
    setSupportText('');
    setLoadPointsValue('');
    setLoadNote('');
    openSupportThread(userId);
  };

  useEffect(() => {
    if (tab !== 'support') return undefined;
    const timer = setInterval(() => fetchSupportThreads(true), 8000);
    return () => clearInterval(timer);
  }, [tab, fetchSupportThreads]);

  useEffect(() => {
    if (tab !== 'support' || !supportActiveId) return undefined;
    const timer = setInterval(() => openSupportThread(supportActiveId, true), 5000);
    return () => clearInterval(timer);
  }, [tab, supportActiveId, openSupportThread]);

  useEffect(() => {
    if (tab === 'support' && supportMessagesRef.current) {
      supportMessagesRef.current.scrollTop = supportMessagesRef.current.scrollHeight;
    }
  }, [tab, supportChat, supportActiveId]);

  const sendSupportReply = async () => {
    const content = supportText.trim();
    if (!content) {
      toast.error('Type a reply first.');
      return;
    }
    if (!supportActiveId) return;
    setSupportSending(true);
    try {
      await postSupportReply(supportActiveId, content);
      setSupportText('');
      await Promise.all([openSupportThread(supportActiveId, true), fetchSupportThreads(true)]);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not send the reply.');
    } finally {
      setSupportSending(false);
    }
  };

  const submitLoadPoints = async () => {
    if (!supportActiveId) return;
    const points = Number(loadPointsValue);
    if (!Number.isInteger(points) || points <= 0) {
      toast.error('Enter a positive whole number of points.');
      return;
    }
    setLoadingPoints(true);
    try {
      const res = await loadSupportPoints(supportActiveId, { points, note: loadNote.trim() });
      toast.success(`${points.toLocaleString('en-IN')} points loaded. New balance: ${Number(res?.balancePoints || 0).toLocaleString('en-IN')} pts.`);
      setLoadPointsValue('');
      setLoadNote('');
      await Promise.all([openSupportThread(supportActiveId, true), fetchSupportThreads(true)]);
      loadStats();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load points.');
    } finally {
      setLoadingPoints(false);
    }
  };

  useEffect(() => {
    if (tab === 'users') fetchUsers(1, false);
    if (tab === 'support') fetchSupportThreads();
    if (tab === 'skills') fetchSkills(1, false);
    if (tab === 'bookings') fetchBookings(1, false);
    if (tab === 'payments') fetchPayments(1, false, payMode);
    if (tab === 'plans') fetchPlans();
    if (tab === 'premium') fetchPremium();
    if (tab === 'settings') fetchSettings();
    if (tab === 'audit') fetchLogs(1, false);
    if (tab === 'qa') fetchQa();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  useEffect(() => {
    if (!panelRef.current) return;
    gsap.fromTo(panelRef.current, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' });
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
      replaceUserInList(res.user);
      setRecordTarget((prev) => (prev && prev._id === user._id ? { ...prev, ...res.user } : prev));
      setRecordData((prev) => (prev && prev.user && prev.user._id === user._id ? { ...prev, user: { ...prev.user, ...res.user } } : prev));
      toast.success(nextStatus === 'suspended' ? 'User suspended.' : 'User reactivated.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not update user.');
    }
  };

  const replaceUserInList = (updated) => {
    setUsers((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item._id === updated._id ? { ...item, ...updated } : item)),
    }));
  };

  const handleRoleChange = async (user, role) => {
    if (role === user.role) return;
    try {
      const res = await updateUser(user._id, { role });
      replaceUserInList(res.user);
      toast.success(`Role changed to ${role}.`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not update role.');
    }
  };

  const applyRoleFilter = (role) => {
    const next = { ...userFilters, role };
    setUserFilters(next);
    fetchUsers(1, false, next);
  };

  const openCreateUser = () => {
    setEditingUser(null);
    setUserForm(defaultUserForm);
    setUserSheetOpen(true);
  };

  const openEditUser = (user) => {
    setEditingUser(user);
    setUserForm(userToForm(user));
    setUserSheetOpen(true);
  };

  const saveUser = async () => {
    if (!userForm.name.trim() || !userForm.email.trim()) {
      toast.error('Name and email are required.');
      return;
    }
    if (!editingUser && userForm.password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    const payload = {
      name: userForm.name.trim(),
      email: userForm.email.trim(),
      role: userForm.role,
      status: userForm.status,
      kyc_status: userForm.kyc_status,
      phone: userForm.phone.trim(),
      bio: userForm.bio.trim(),
      permissions: userForm.permissions.split(/[\n,]/).map((item) => item.trim()).filter(Boolean),
    };
    if (!editingUser) payload.password = userForm.password;
    setSavingUser(true);
    try {
      if (editingUser) {
        const res = await updateUser(editingUser._id, payload);
        replaceUserInList(res.user);
        if (recordTarget && recordTarget._id === editingUser._id) setRecordTarget(res.user);
        toast.success('User updated.');
      } else {
        await createUser(payload);
        toast.success('User created.');
      }
      setUserSheetOpen(false);
      fetchUsers(1, false);
      if (tab === 'overview') loadStats();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not save the user.');
    } finally {
      setSavingUser(false);
    }
  };

  const openRecords = async (user) => {
    setRecordTarget(user);
    setRecordData(null);
    setRecordLoading(true);
    try {
      const res = await getUserDetails(user._id);
      setRecordData(res);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load user records.');
    } finally {
      setRecordLoading(false);
    }
  };

  const confirmDeleteUser = async () => {
    if (!deleteTarget) return;
    setDeletingUser(true);
    try {
      await deleteUser(deleteTarget._id);
      toast.success(`${deleteTarget.name} was deleted.`);
      setUsers((prev) => ({
        ...prev,
        items: prev.items.filter((item) => item._id !== deleteTarget._id),
        total: Math.max((prev.total || 1) - 1, 0),
      }));
      setDeleteTarget(null);
      if (recordTarget && recordTarget._id === deleteTarget._id) {
        setRecordTarget(null);
        setRecordData(null);
      }
      loadStats();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not delete the user.');
    } finally {
      setDeletingUser(false);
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

  const submitTopup = async () => {
    const uid = topupForm.uid.trim();
    const points = Number(topupForm.points);
    if (!uid) { toast.error('Enter a UID.'); return; }
    if (!Number.isInteger(points) || points <= 0) { toast.error('Enter positive whole points.'); return; }
    if (!topupForm.reason.trim()) { toast.error('A reason is required.'); return; }
    setTopupLoading(true);
    try {
      const res = await api.post('/topup/credit', { uid, points, reason: topupForm.reason.trim() });
      toast.success(`Credited ${points} points to ${res.data?.user?.name || uid}.`);
      setTopupForm({ uid: '', points: '', reason: '' });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not credit points.');
    } finally {
      setTopupLoading(false);
    }
  };

  const submitNotify = async () => {
    const title = notifyForm.title.trim();
    if (!title) { toast.error('Title is required.'); return; }
    if (notifyForm.title.length > 120) { toast.error('Title must be 120 characters or less.'); return; }
    if (notifyForm.audience === 'specific' && !notifySelectedUser) {
      toast.error('Pick a user for this notification.');
      return;
    }
    setNotifyLoading(true);
    try {
      await api.post('/notifications', {
        title,
        body: notifyForm.body.trim(),
        audience: notifyForm.audience === 'specific' ? 'all' : notifyForm.audience,
        targetUserId: notifyForm.audience === 'specific' ? notifySelectedUser._id : undefined,
        link: notifyForm.link.trim() || undefined,
      });
      const sentTo = notifyForm.audience === 'specific'
        ? notifySelectedUser.name
        : notifyForm.audience === 'Gurus' ? 'all Gurus' : notifyForm.audience === 'Shishyas' ? 'all Shishyas' : 'everyone';
      toast.success(`Notification sent to ${sentTo}.`);
      setNotifyForm((prev) => ({ title: '', body: '', audience: prev.audience, link: '' }));
      setNotifySelectedUser(null);
      setNotifyUserQuery('');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not send notification.');
    } finally {
      setNotifyLoading(false);
    }
  };

  const submitMint = async () => {
    const userId = mintForm.userId.trim();
    const points = Number(mintForm.points);
    if (!userId) { toast.error('Enter a user ID.'); return; }
    if (!Number.isInteger(points) || points <= 0) { toast.error('Enter positive whole points.'); return; }
    if (!mintForm.reason.trim()) { toast.error('A reason is required.'); return; }
    setMintLoading(true);
    try {
      const res = await api.post('/admin/wallets/' + userId + '/mint', { points, reason: mintForm.reason.trim() });
      toast.success(`Minted ${points} points to user ${res.data?.user?.name || userId}.`);
      setMintForm({ userId: '', points: '', reason: '' });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not mint points.');
    } finally {
      setMintLoading(false);
    }
  };

  const renderTopup = () => (
    <div className="space-y-4">
      <Card className="p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="topup-uid">User UID</Label>
            <Input id="topup-uid" value={topupForm.uid} onChange={(e) => setTopupForm((p) => ({ ...p, uid: e.target.value }))} placeholder="SSXXXXXXXX" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="topup-points">Points</Label>
            <Input id="topup-points" type="number" value={topupForm.points} onChange={(e) => setTopupForm((p) => ({ ...p, points: e.target.value }))} placeholder="100" />
          </div>
        </div>
        <div className="mt-3 space-y-1.5">
          <Label htmlFor="topup-reason">Reason</Label>
          <Input id="topup-reason" value={topupForm.reason} onChange={(e) => setTopupForm((p) => ({ ...p, reason: e.target.value }))} placeholder="Cash payment received" />
        </div>
        <div className="mt-4">
          <Button onClick={submitTopup} disabled={topupLoading}>
            {topupLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Credit points
          </Button>
        </div>
      </Card>
    </div>
  );

  const renderNotify = () => {
    const audiences = [
      { value: 'all', label: 'Everyone' },
      { value: 'Gurus', label: 'Gurus' },
      { value: 'Shishyas', label: 'Shishyas' },
      { value: 'specific', label: 'One user' },
    ];
    const selectedAudience = audiences.find((item) => item.value === notifyForm.audience);
    return (
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="min-w-0 p-4 sm:p-5">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Audience</Label>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Notification audience">
                {audiences.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={notifyForm.audience === item.value}
                    onClick={() => {
                      setNotifyForm((prev) => ({ ...prev, audience: item.value }));
                      if (item.value !== 'specific') setNotifySelectedUser(null);
                    }}
                    className={`min-h-[38px] rounded-full border px-4 text-sm font-semibold transition ${
                      notifyForm.audience === item.value
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-card text-foreground hover:border-primary/40'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                {notifyForm.audience === 'specific'
                  ? 'Pick one user below. Only that user will see this notification.'
                  : `Delivered to ${selectedAudience?.label.toLowerCase() || 'everyone'} in real time.`}
              </p>
            </div>

            {notifyForm.audience === 'specific' ? (
              <div className="space-y-1.5">
                <Label htmlFor="notify-user-search">Find user</Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    id="notify-user-search"
                    value={notifyUserQuery}
                    onChange={(event) => { setNotifyUserQuery(event.target.value); setNotifySelectedUser(null); }}
                    placeholder="Search name or email"
                    className="pl-9"
                  />
                </div>
                <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-border p-1">
                  {notifyUserSearching ? (
                    <p className="py-3 text-center text-xs text-muted-foreground">Searching...</p>
                  ) : notifyUserResults.length === 0 ? (
                    <p className="py-3 text-center text-xs text-muted-foreground">No users found.</p>
                  ) : (
                    notifyUserResults.map((item) => {
                      const selected = notifySelectedUser?._id === item._id;
                      return (
                        <button
                          key={item._id}
                          type="button"
                          onClick={() => setNotifySelectedUser(item)}
                          className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition ${
                            selected ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'
                          }`}
                        >
                          <span className="truncate font-semibold">{item.name}</span>
                          <span className={`ml-auto shrink-0 text-xs ${selected ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                            {item.uid || item.email}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="notify-title">Title</Label>
                <span className="text-[11px] text-muted-foreground">{notifyForm.title.length}/120</span>
              </div>
              <Input
                id="notify-title"
                value={notifyForm.title}
                maxLength={120}
                onChange={(e) => setNotifyForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="For example: New Premium certificates are live"
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="notify-body">Message</Label>
                <span className="text-[11px] text-muted-foreground">{notifyForm.body.length}/1000</span>
              </div>
              <Textarea
                id="notify-body"
                rows={4}
                maxLength={1000}
                value={notifyForm.body}
                onChange={(e) => setNotifyForm((p) => ({ ...p, body: e.target.value }))}
                placeholder="Write the message users will see in their notification bell."
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="notify-link">Link (optional)</Label>
              <Input
                id="notify-link"
                value={notifyForm.link}
                onChange={(e) => setNotifyForm((p) => ({ ...p, link: e.target.value }))}
                placeholder="/premium or https://example.com"
              />
              <p className="text-xs text-muted-foreground">Opens when the user taps the notification.</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> Admin only. Sent to the bell and inbox in real time.
              </p>
              <Button onClick={submitNotify} disabled={notifyLoading || !notifyForm.title.trim()}>
                {notifyLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bell className="h-4 w-4" />} Send notification
              </Button>
            </div>
          </div>
        </Card>

        <Card className="h-fit min-w-0 p-4 sm:p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Live preview</p>
          <div className="mt-3 rounded-2xl border border-border bg-background/60 p-3">
            <div className="flex items-start gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-card text-primary">
                <Bell className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-semibold">{notifyForm.title.trim() || 'Notification title'}</p>
                {notifyForm.body.trim() ? (
                  <p className="mt-0.5 whitespace-pre-line break-words text-xs text-muted-foreground">{notifyForm.body.trim()}</p>
                ) : (
                  <p className="mt-0.5 text-xs text-muted-foreground">The message body will appear here.</p>
                )}
                <p className="mt-1.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  Just now
                  {notifyForm.link.trim() ? <span className="font-semibold text-primary">Open</span> : null}
                </p>
              </div>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Audience: <span className="font-semibold text-foreground">{notifyForm.audience === 'specific' ? (notifySelectedUser?.name || 'Pick a user') : selectedAudience?.label}</span>
          </p>
        </Card>
      </div>
    );
  };

  const renderMint = () => (
    <div className="space-y-4">
      <Card className="p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="mint-userId">User ID</Label>
            <Input id="mint-userId" value={mintForm.userId} onChange={(e) => setMintForm((p) => ({ ...p, userId: e.target.value }))} placeholder="User ID" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mint-points">Points</Label>
            <Input id="mint-points" type="number" value={mintForm.points} onChange={(e) => setMintForm((p) => ({ ...p, points: e.target.value }))} placeholder="100" />
          </div>
        </div>
        <div className="mt-3 space-y-1.5">
          <Label htmlFor="mint-reason">Reason</Label>
          <Input id="mint-reason" value={mintForm.reason} onChange={(e) => setMintForm((p) => ({ ...p, reason: e.target.value }))} placeholder="Cash bonus" />
        </div>
        <div className="mt-4">
          <Button onClick={submitMint} disabled={mintLoading}>
            {mintLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Mint points
          </Button>
        </div>
      </Card>
    </div>
  );

  const renderQa = () => (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" variant="outline" onClick={fetchQa} disabled={qaLoading}>
          <RefreshCw className={`mr-1.5 h-4 w-4 ${qaLoading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>
      {qaLoading && qaItems.length === 0 ? (
        <div className="space-y-2">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-20 rounded-2xl" />)}</div>
      ) : qaItems.length === 0 ? (
        <EmptyCard icon={MessageSquare} title="No Q&A submissions" description="Tech Q&A posts will appear here." />
      ) : (
        <div className="space-y-2">
          {qaItems.map((item) => (
            <Card key={item._id} className="p-4">
              <p className="text-sm font-semibold">{item.title || item.question || 'Q&A submission'}</p>
              <p className="mt-1 text-xs text-muted-foreground">{item.author?.name || item.user?.name || 'User'} · {formatDate(item.createdAt)}</p>
              {item.content || item.body ? (
                <p className="mt-2 text-sm text-muted-foreground whitespace-pre-wrap break-words line-clamp-3">{item.content || item.body}</p>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  const renderOverview = () => {
    if (statsLoading && !stats) {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-28 rounded-2xl" />)}
          </div>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-16 rounded-2xl" />)}
          </div>
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      );
    }
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <OverviewKpi
            label="Total users"
            value={formatCount(statsData.totalUsers)}
            hint={`${statsData.gurus || 0} Gurus · ${statsData.shishyas || 0} Shishyas`}
            icon={Users}
          />
          <OverviewKpi
            label="Revenue"
            value={formatInrCompact(statsData.revenueInr)}
            title={formatInr(statsData.revenueInr)}
            hint={`${formatInr(statsData.revenueInr)} from paid payments`}
            icon={IndianRupee}
            tone="success"
          />
          <OverviewKpi
            label="Bookings"
            value={formatCount(statsData.totalBookings)}
            hint={`${statsData.confirmedBookings || 0} confirmed · ${statsData.completedBookings || 0} completed`}
            icon={CalendarDays}
          />
          <OverviewKpi
            label="Points circulating"
            value={formatPointsCompact(statsData.pointsCirculating)}
            title={`${formatCount(statsData.pointsCirculating)} points`}
            hint={`${formatCount(statsData.pointsCirculating)} points across all wallets`}
            icon={Coins}
            tone="accent"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <MiniStat icon={GraduationCap} label="Gurus" value={formatCount(statsData.gurus)} hint={`${statsData.pendingKycGurus || 0} waiting for KYC review`} onClick={() => setTab('users')} />
          <MiniStat icon={Users} label="Shishyas" value={formatCount(statsData.shishyas)} hint={`${statsData.suspendedUsers || 0} suspended accounts`} onClick={() => setTab('users')} />
          <MiniStat icon={Presentation} label="Active skills" value={formatCount(statsData.activeSkills)} hint={`${statsData.freeClasses || 0} free classes published`} onClick={() => setTab('skills')} />
          <MiniStat icon={MessagesSquare} label="Community" value={formatCount(statsData.qaSubmissions)} hint={`${statsData.challenges || 0} challenges · ${statsData.showcases || 0} projects`} onClick={() => setTab('qa')} />
        </div>

        <Card className="min-w-0 p-3 sm:p-4">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap">
            <span className="hidden shrink-0 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground sm:mr-1 sm:inline">Quick actions</span>
            <Button size="sm" variant="outline" className="shrink-0" onClick={() => setTab('users')}><UserPlus className="h-4 w-4" /> Manage users</Button>
            <Button size="sm" variant="outline" className="shrink-0" onClick={() => setTab('support')}><MessageCircle className="h-4 w-4" /> Top-up chat</Button>
            <Button size="sm" variant="outline" className="shrink-0" onClick={() => setTab('premium')}><Crown className="h-4 w-4" /> Premium</Button>
            <Button size="sm" variant="outline" className="shrink-0" onClick={() => setTab('notify')}><Bell className="h-4 w-4" /> Send notification</Button>
          </div>
        </Card>

        <Card className="min-w-0 overflow-hidden p-4 sm:p-5">
          <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <TrendingUp className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-base font-semibold tracking-tight sm:text-lg">Revenue &amp; bookings</h2>
                <p className="text-xs text-muted-foreground sm:text-sm">Paid payments per month.</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success">{formatInrCompact(statsData.revenueInr)} total</Badge>
              <Button size="sm" variant="outline" onClick={loadStats} disabled={statsLoading}>
                <RefreshCw className={`mr-1.5 h-4 w-4 ${statsLoading ? 'animate-spin' : ''}`} /> Refresh
              </Button>
            </div>
          </div>
          {revenueSeries.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No revenue data yet.</p>
          ) : (
            <div className="h-60 w-full sm:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="adminRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={11} tickMargin={8} minTickGap={20} />
                  <YAxis
                    width={48}
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={11}
                    tickFormatter={(value) => {
                      const amount = Number(value);
                      if (amount >= 10000000) return `${(amount / 10000000).toFixed(1)}Cr`;
                      if (amount >= 100000) return `${(amount / 100000).toFixed(0)}L`;
                      return String(value);
                    }}
                  />
                  <Tooltip
                    contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '0.75rem', fontSize: '12px' }}
                    formatter={(value, name) => [name === 'revenue' ? formatInr(value) : value, name === 'revenue' ? 'Revenue' : 'Bookings']}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#adminRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="min-w-0 overflow-hidden p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <GraduationCap className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-base font-semibold tracking-tight sm:text-lg">Guru &amp; Shishya growth</h2>
                <p className="text-xs text-muted-foreground sm:text-sm">New members per month, last 6 months.</p>
              </div>
            </div>
            {growthSeries.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">No growth data yet.</p>
            ) : (
              <div className="h-52 w-full sm:h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={growthSeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={11} tickMargin={8} minTickGap={20} />
                    <YAxis allowDecimals={false} width={30} stroke="hsl(var(--muted-foreground))" fontSize={11} />
                    <Tooltip
                      contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '0.75rem', fontSize: '12px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Area type="monotone" dataKey="gurus" name="Gurus" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.2} strokeWidth={2} />
                    <Area type="monotone" dataKey="shishyas" name="Shishyas" stroke="hsl(var(--success))" fill="hsl(var(--success))" fillOpacity={0.2} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
          <Card className="min-w-0 overflow-hidden p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <TrendingUp className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-base font-semibold tracking-tight sm:text-lg">Overall growth</h2>
                <p className="text-xs text-muted-foreground sm:text-sm">Total registered members over time.</p>
              </div>
            </div>
            {growthSeries.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">No growth data yet.</p>
            ) : (
              <div className="h-52 w-full sm:h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={growthSeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="adminTotalUsers" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(var(--accent-foreground))" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="hsl(var(--accent-foreground))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={11} tickMargin={8} minTickGap={20} />
                    <YAxis allowDecimals={false} width={30} stroke="hsl(var(--muted-foreground))" fontSize={11} />
                    <Tooltip
                      contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '0.75rem', fontSize: '12px' }}
                    />
                    <Area type="monotone" dataKey="totalUsers" name="Total users" stroke="hsl(var(--accent-foreground))" fill="url(#adminTotalUsers)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="min-w-0 overflow-hidden p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-display text-base font-semibold tracking-tight sm:text-lg">Recent users</h2>
              <Button size="sm" variant="ghost" className="shrink-0" onClick={() => setTab('users')}>View all <ArrowRight className="h-4 w-4" /></Button>
            </div>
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
                    <Badge variant={item.role === 'Admin' ? 'default' : item.role === 'Guru' ? 'success' : 'secondary'} className="shrink-0">{item.role}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card className="min-w-0 overflow-hidden p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-display text-base font-semibold tracking-tight sm:text-lg">Recent bookings</h2>
              <Button size="sm" variant="ghost" className="shrink-0" onClick={() => setTab('bookings')}>View all <ArrowRight className="h-4 w-4" /></Button>
            </div>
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
                    <Badge variant={statusVariant(item.status)} className="shrink-0">{item.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    );
  };

  const renderPremium = () => {
    const effectiveStatus = (sub) => (
      sub.status === 'active' && sub.expiresAt && new Date(sub.expiresAt) < new Date() ? 'expired' : sub.status
    );
    return (
      <div className="space-y-4">
        <Card className="p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                <Crown className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> Annual membership price
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {premiumPlan?.name || 'SkillSathi Premium'} · unlimited eligible certificate downloads for one year.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <div className="relative w-full max-w-[200px]">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">NRS</span>
                  <Input
                    type="number"
                    min="1"
                    value={premiumPrice}
                    onChange={(event) => setPremiumPrice(event.target.value)}
                    className="pl-11"
                    aria-label="Yearly price in NRS"
                  />
                </div>
                <Button size="sm" onClick={savePremiumPrice} disabled={savingPrice || premiumPrice === ''}>
                  {savingPrice ? <Loader2 className="h-4 w-4 animate-spin" /> : <IndianRupee className="h-4 w-4" />} Save price
                </Button>
              </div>
            </div>
            <Button size="sm" onClick={openGrantSheet}>
              <Gift className="h-4 w-4" /> Grant complimentary
            </Button>
          </div>
        </Card>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              value={premiumUid}
              onChange={(event) => setPremiumUid(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') fetchPremium(); }}
              placeholder="Search subscriber by UID"
              aria-label="Search Premium subscribers by UID"
              className="pl-9"
            />
          </div>
          <FilterSelect
            label="Statuses"
            value={premiumStatus}
            onChange={(value) => { setPremiumStatus(value); fetchPremium({ status: value }); }}
            options={PREMIUM_STATUS_OPTIONS}
          />
          <Button variant="outline" onClick={() => fetchPremium()} disabled={premiumLoading}>
            {premiumLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Apply
          </Button>
        </div>

        {premiumLoading && premiumSubs.length === 0 ? (
          <div className="space-y-2">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-20 rounded-2xl" />)}</div>
        ) : premiumSubs.length === 0 ? (
          <EmptyCard icon={Crown} title="No subscribers yet" description="Paid and complimentary Premium members will show here." />
        ) : (
          <div className="space-y-2">
            {premiumSubs.map((sub) => {
              const subUser = sub.user || {};
              const status = effectiveStatus(sub);
              return (
                <Card key={sub._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={subUser.avatar} alt={subUser.name} />
                      <AvatarFallback>{initials(subUser.name || subUser.email)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold">{subUser.name || 'User'}</p>
                        {subUser.uid ? <Badge variant="outline">{subUser.uid}</Badge> : null}
                        <Badge variant={subscriptionVariant(status)}>{status}</Badge>
                        {sub.isComplimentary ? (
                          <Badge variant="default"><Gift className="mr-1 h-3 w-3" /> Complimentary</Badge>
                        ) : null}
                      </div>
                      <p className="truncate text-xs text-muted-foreground">{subUser.email || 'No email'} · {subUser.role || 'User'}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {sub.isComplimentary ? `Granted · ${sub.grantReason || 'No reason recorded'}` : 'Paid membership'} · until {formatDate(sub.expiresAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => openPremiumHistory(subUser)}>
                      <History className="h-4 w-4" /> History
                    </Button>
                    {status === 'active' ? (
                      <Button size="sm" variant="destructive" onClick={() => { setRevokeTarget(sub); setRevokeReason(''); }}>
                        <Ban className="h-4 w-4" /> Revoke
                      </Button>
                    ) : null}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderSupport = () => {
    const activeThread = supportThreads.find((thread) => String(thread.user?._id) === String(supportActiveId));
    const activeUser = supportChat?.user || activeThread?.user || null;
    const balancePoints = Number(supportChat?.balancePoints ?? activeThread?.balancePoints ?? 0);
    const messages = Array.isArray(supportChat?.messages) ? supportChat.messages : [];

    return (
      <div className="space-y-4">
        <div className="flex justify-end">
          <Button size="sm" variant="outline" onClick={() => fetchSupportThreads()} disabled={supportThreadsLoading}>
            <RefreshCw className={`mr-1.5 h-4 w-4 ${supportThreadsLoading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        </div>

        <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
          <Card className="max-h-[560px] space-y-2 overflow-y-auto p-3">
            {supportThreadsLoading && supportThreads.length === 0 ? (
              <div className="space-y-2">
                {[0, 1, 2].map((item) => <Skeleton key={item} className="h-16 w-full rounded-2xl" />)}
              </div>
            ) : supportThreads.length === 0 ? (
              <div className="px-2 py-10 text-center">
                <MessageCircle className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold">No top-up chats yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  When a user sends a message from their wallet, the chat will show here.
                </p>
              </div>
            ) : (
              supportThreads.map((thread) => {
                const threadUser = thread.user || {};
                const active = String(threadUser._id) === String(supportActiveId);
                return (
                  <button
                    key={threadUser._id}
                    type="button"
                    onClick={() => selectSupportThread(threadUser._id)}
                    className={`flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition ${
                      active ? 'border-primary bg-accent' : 'border-border bg-card hover:border-primary/40'
                    }`}
                  >
                    <Avatar className="h-9 w-9 shrink-0">
                      <AvatarImage src={threadUser.avatar && threadUser.avatar !== 'default_avatar_url' ? threadUser.avatar : undefined} alt={threadUser.name || 'User'} />
                      <AvatarFallback>{initials(threadUser.name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold">{threadUser.name || 'User'}</p>
                        {Number(thread.unreadCount) > 0 ? (
                          <Badge variant="destructive">{thread.unreadCount}</Badge>
                        ) : null}
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {threadUser.role || 'User'} · {Number(thread.balancePoints || 0).toLocaleString('en-IN')} pts
                      </p>
                      <p className="mt-1 truncate text-xs text-muted-foreground">{thread.lastMessage?.content || 'No messages yet'}</p>
                    </div>
                  </button>
                );
              })
            )}
          </Card>

          {!activeUser ? (
            <Card className="flex min-h-[420px] flex-col items-center justify-center gap-3 p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center text-primary">
                <MessageCircle className="h-7 w-7" />
              </div>
              <h2 className="font-display text-xl font-semibold">Select a chat</h2>
              <p className="max-w-xs text-sm text-muted-foreground">
                Pick a user from the list to read the chat and load points.
              </p>
            </Card>
          ) : (
            <Card className="flex min-h-[520px] flex-col overflow-hidden p-0">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar className="h-10 w-10 shrink-0">
                    <AvatarImage src={activeUser.avatar && activeUser.avatar !== 'default_avatar_url' ? activeUser.avatar : undefined} alt={activeUser.name || 'User'} />
                    <AvatarFallback>{initials(activeUser.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{activeUser.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{activeUser.email} · {activeUser.role}</p>
                  </div>
                </div>
                <Badge variant="secondary" className="shrink-0">
                  <WalletIcon className="mr-1 h-3.5 w-3.5" /> {balancePoints.toLocaleString('en-IN')} pts
                </Badge>
              </div>

              <div className="border-b border-border bg-accent/40 p-4">
                <p className="mb-2 text-xs font-semibold  text-muted-foreground">Load points</p>
                <div className="grid gap-2 sm:grid-cols-[130px_1fr_auto]">
                  <div className="space-y-1">
                    <Label htmlFor="support-points" className="text-xs">Points</Label>
                    <Input
                      id="support-points"
                      type="number"
                      min="1"
                      step="1"
                      inputMode="numeric"
                      value={loadPointsValue}
                      onChange={(event) => setLoadPointsValue(event.target.value)}
                      placeholder="For example 100"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="support-note" className="text-xs">Note (optional)</Label>
                    <Input
                      id="support-note"
                      value={loadNote}
                      onChange={(event) => setLoadNote(event.target.value)}
                      placeholder="For example paid NRS 100 in cash"
                      maxLength={200}
                    />
                  </div>
                  <div className="flex items-end">
                    <Button className="w-full sm:w-auto" onClick={submitLoadPoints} disabled={loadingPoints}>
                      {loadingPoints ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                      Load points
                    </Button>
                  </div>
                </div>
              </div>

              <div ref={supportMessagesRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-accent/20 p-4" style={{ maxHeight: '320px' }}>
                {supportChatLoading && messages.length === 0 ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-2/3 rounded-2xl" />
                    <Skeleton className="ml-auto h-12 w-2/3 rounded-2xl" />
                  </div>
                ) : messages.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">No messages yet.</p>
                ) : (
                  messages.map((message) => {
                    const fromAdmin = String(message.sender) !== String(activeUser._id);
                    return (
                      <div key={message._id} className={`flex ${fromAdmin ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm shadow-paper ${
                            fromAdmin
                              ? 'rounded-br-sm bg-primary text-primary-foreground'
                              : 'rounded-bl-sm border border-border bg-card text-foreground'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{message.content}</p>
                          <p className={`mt-1 text-[10px] ${fromAdmin ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                            {fromAdmin ? 'You' : (activeUser.name || 'User')} · {formatDate(message.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex items-center gap-2 border-t border-border p-3">
                <Input
                  aria-label="Reply to user"
                  value={supportText}
                  onChange={(event) => setSupportText(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault();
                      if (!supportSending) sendSupportReply();
                    }
                  }}
                  placeholder="Type a reply..."
                  maxLength={2000}
                />
                <Button onClick={sendSupportReply} disabled={supportSending || !supportText.trim()}>
                  {supportSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Reply
                </Button>
              </div>
            </Card>
          )}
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
        <FilterSelect
          label="Statuses"
          value={userFilters.status}
          onChange={(value) => { const next = { ...userFilters, status: value }; setUserFilters(next); fetchUsers(1, false, next); }}
          options={STATUS_OPTIONS}
        />
        <Button onClick={openCreateUser}>
          <UserPlus className="h-4 w-4" /> Add user
        </Button>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter users by role">
        {ROLE_CHIPS.map((chip) => (
          <button
            key={chip.value}
            type="button"
            aria-pressed={userFilters.role === chip.value}
            onClick={() => applyRoleFilter(chip.value)}
            className={`min-h-[38px] rounded-full border px-4 text-sm font-semibold transition ${
              userFilters.role === chip.value
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-foreground hover:border-primary/40'
            }`}
          >
            {chip.label}
          </button>
        ))}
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
                    <Badge variant={user.role === 'Admin' ? 'default' : user.role === 'Guru' ? 'success' : 'secondary'}>{user.role}</Badge>
                    <Badge variant={statusVariant(user.status)}>{user.status}</Badge>
                    {user.role === 'Guru' ? (
                      <Badge variant={kycVariant(user.kyc_status)}>KYC {user.kyc_status || 'pending'}</Badge>
                    ) : null}
                    {user.plan ? <Badge variant="outline">{user.plan.name}</Badge> : null}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">{user.email}{user.phone ? ` · ${user.phone}` : ''}</p>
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
                <Button size="sm" variant="outline" onClick={() => openRecords(user)}>
                  <Eye className="h-4 w-4" /> Records
                </Button>
                <Button size="sm" variant="outline" onClick={() => openEditUser(user)}>
                  <Pencil className="h-4 w-4" /> Edit
                </Button>
                <Button size="sm" variant="outline" onClick={() => { setAdjustTarget(user); setAdjustForm({ points: '', reason: '' }); }}>
                  <WalletIcon className="h-4 w-4" /> Points
                </Button>
                <Button size="sm" variant={user.status === 'suspended' ? 'default' : 'destructive'} onClick={() => handleToggleUserStatus(user)}>
                  {user.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                </Button>
                <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setDeleteTarget(user)} aria-label={`Delete ${user.name}`}>
                  <Trash2 className="h-4 w-4" />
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
                    <p className="truncate text-sm font-semibold">{item.user?.name || 'User'} · {formatNrsText(item.description) || item.type}</p>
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
            <Label htmlFor="set-min">Minimum top-up (NRS)</Label>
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

  const activeTabMeta = TABS.find((item) => item.value === tab);

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-paper">
        <div className="bg-gradient-to-br from-primary/15 via-card to-accent/60 p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">Admin console</p>
                <h1 className="mt-1 font-display text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">Platform control room</h1>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
                  Manage people, content, payments and Premium from one place.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={loadStats} disabled={statsLoading}>
                <RefreshCw className={`h-4 w-4 ${statsLoading ? 'animate-spin' : ''}`} /> Refresh
              </Button>
              <Button variant="secondary" size="sm" asChild>
                <a href="/" target="_blank" rel="noreferrer">
                  <ExternalLink className="h-4 w-4" /> View site
                </a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-5 md:flex-row md:items-start">
        <aside className="md:sticky md:top-24 md:max-h-[calc(100dvh-7rem)] md:w-60 md:shrink-0 md:overflow-y-auto md:overscroll-contain">
          <nav className="hidden md:flex md:flex-col md:gap-4 rounded-2xl border border-border bg-card p-3 shadow-paper" role="tablist" aria-label="Admin sections">
            {TAB_GROUPS.map((group) => (
              <div key={group.label}>
                <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{group.label}</p>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const ItemIcon = item.icon;
                    const active = tab === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setTab(item.value)}
                        className={`flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold transition ${
                          active ? 'bg-primary text-primary-foreground shadow-sm' : 'text-foreground hover:bg-accent'
                        }`}
                      >
                        <ItemIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar md:hidden" role="tablist" aria-label="Admin sections">
            {TABS.map((item) => {
              const ItemIcon = item.icon;
              const active = tab === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(item.value)}
                  className={`flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition ${
                    active
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-foreground hover:border-primary/40'
                  }`}
                >
                  <ItemIcon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0 flex-1 space-y-4" ref={panelRef}>
          {tab !== 'overview' ? <SectionIntro meta={activeTabMeta} /> : null}
          {tab === 'overview' && renderOverview()}
          {tab === 'users' && renderUsers()}
          {tab === 'support' && renderSupport()}
          {tab === 'skills' && renderSkills()}
          {tab === 'bookings' && renderBookings()}
          {tab === 'payments' && renderPayments()}
          {tab === 'plans' && renderPlans()}
          {tab === 'premium' && renderPremium()}
          {tab === 'settings' && renderSettings()}
          {tab === 'qa' && renderQa()}
          {tab === 'topup' && renderTopup()}
          {tab === 'mint' && renderMint()}
          {tab === 'notify' && renderNotify()}
          {tab === 'audit' && renderAudit()}
        </div>
      </div>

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
              <Label htmlFor="plan-monthly">Monthly price (NRS)</Label>
              <Input id="plan-monthly" type="number" min="0" value={planForm.priceMonthly} onChange={(event) => setPlanForm((prev) => ({ ...prev, priceMonthly: event.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plan-yearly">Yearly price (NRS)</Label>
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

      <BottomSheet
        open={userSheetOpen}
        onOpenChange={(open) => { if (!savingUser) setUserSheetOpen(open); }}
        title={editingUser ? `Edit ${editingUser.name}` : 'Add user'}
        description={editingUser ? 'Update profile, role, KYC status and account status.' : 'Create a Guru, Shishya or Admin account.'}
        footer={(
          <Button className="w-full" onClick={saveUser} disabled={savingUser}>
            {savingUser ? <Loader2 className="h-4 w-4 animate-spin" /> : editingUser ? <Pencil className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {editingUser ? 'Save changes' : 'Create user'}
          </Button>
        )}
      >
        <div className="space-y-3 px-5 pb-2 sm:px-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="user-name">Full name</Label>
              <Input id="user-name" value={userForm.name} onChange={(event) => setUserForm((prev) => ({ ...prev, name: event.target.value }))} placeholder="Name" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="user-email">Email</Label>
              <Input id="user-email" type="email" value={userForm.email} onChange={(event) => setUserForm((prev) => ({ ...prev, email: event.target.value }))} placeholder="name@example.com" />
            </div>
            {!editingUser ? (
              <div className="space-y-1.5">
                <Label htmlFor="user-password">Password</Label>
                <Input id="user-password" type="password" value={userForm.password} onChange={(event) => setUserForm((prev) => ({ ...prev, password: event.target.value }))} placeholder="At least 6 characters" />
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="user-phone">Phone</Label>
              <Input id="user-phone" value={userForm.phone} onChange={(event) => setUserForm((prev) => ({ ...prev, phone: event.target.value }))} placeholder="Optional" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="user-role">Role</Label>
              <Select value={userForm.role} onValueChange={(value) => setUserForm((prev) => ({ ...prev, role: value }))}>
                <SelectTrigger id="user-role"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['Shishya', 'Guru', 'Admin'].map((role) => <SelectItem key={role} value={role}>{role}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="user-status">Account status</Label>
              <Select value={userForm.status} onValueChange={(value) => setUserForm((prev) => ({ ...prev, status: value }))}>
                <SelectTrigger id="user-status"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['active', 'suspended'].map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="user-kyc">KYC status</Label>
              <Select value={userForm.kyc_status} onValueChange={(value) => setUserForm((prev) => ({ ...prev, kyc_status: value }))}>
                <SelectTrigger id="user-kyc"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {KYC_OPTIONS.map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="user-bio">Bio</Label>
            <Textarea id="user-bio" rows={3} value={userForm.bio} onChange={(event) => setUserForm((prev) => ({ ...prev, bio: event.target.value }))} placeholder="Short profile note" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="user-permissions">Extra permissions (one per line or comma-separated)</Label>
            <Textarea id="user-permissions" rows={3} value={userForm.permissions} onChange={(event) => setUserForm((prev) => ({ ...prev, permissions: event.target.value }))} placeholder="For example admin:plans.read" />
          </div>
        </div>
      </BottomSheet>

      <BottomSheet
        open={Boolean(recordTarget)}
        onOpenChange={(open) => { if (!open) { setRecordTarget(null); setRecordData(null); } }}
        title={recordTarget ? `${recordTarget.name} · record` : 'User record'}
        description={recordTarget ? `${recordTarget.email} · joined ${formatDate(recordTarget.createdAt)}` : ''}
        className="sm:max-w-2xl"
        footer={recordTarget ? (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => openEditUser(recordTarget)}>
              <Pencil className="h-4 w-4" /> Edit user
            </Button>
            <Button size="sm" variant="outline" onClick={() => { setAdjustTarget(recordTarget); setAdjustForm({ points: '', reason: '' }); }}>
              <WalletIcon className="h-4 w-4" /> Adjust points
            </Button>
            <Button
              size="sm"
              variant={recordTarget.status === 'suspended' ? 'default' : 'destructive'}
              onClick={() => handleToggleUserStatus(recordTarget)}
            >
              {recordTarget.status === 'suspended' ? 'Reactivate' : 'Suspend'}
            </Button>
          </div>
        ) : null}
      >
        <div className="space-y-4 px-5 pb-2 sm:px-6">
          {recordLoading ? (
            <div className="space-y-3">{[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-12 rounded-xl" />)}</div>
          ) : !recordData ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No record loaded.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={recordData.user.role === 'Admin' ? 'default' : recordData.user.role === 'Guru' ? 'success' : 'secondary'}>{recordData.user.role}</Badge>
                <Badge variant={statusVariant(recordData.user.status)}>{recordData.user.status}</Badge>
                <Badge variant={kycVariant(recordData.user.kyc_status)}>KYC {recordData.user.kyc_status}</Badge>
                {recordData.user.plan ? <Badge variant="outline">{recordData.user.plan.name}</Badge> : null}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                <div className="rounded-xl border border-border bg-background/60 p-3">
                  <p className="text-muted-foreground">Balance</p>
                  <p className="mt-1 font-display text-lg font-semibold">{Number(recordData.record.wallet.balancePoints || 0).toLocaleString('en-IN')} pts</p>
                </div>
                <div className="rounded-xl border border-border bg-background/60 p-3">
                  <p className="text-muted-foreground">Bonus</p>
                  <p className="mt-1 font-display text-lg font-semibold">{Number(recordData.record.wallet.bonusPoints || 0).toLocaleString('en-IN')} pts</p>
                </div>
                <div className="rounded-xl border border-border bg-background/60 p-3">
                  <p className="text-muted-foreground">Bookings</p>
                  <p className="mt-1 font-display text-lg font-semibold">{recordData.record.counts.bookings}</p>
                </div>
                <div className="rounded-xl border border-border bg-background/60 p-3">
                  <p className="text-muted-foreground">{recordData.user.role === 'Guru' ? 'Skills' : 'Reviews'}</p>
                  <p className="mt-1 font-display text-lg font-semibold">{recordData.user.role === 'Guru' ? recordData.record.counts.skills : recordData.record.counts.reviews}</p>
                </div>
              </div>

              {recordData.user.phone || recordData.user.address || recordData.user.bio ? (
                <div className="space-y-1 rounded-xl border border-border bg-background/60 p-3 text-xs text-muted-foreground">
                  {recordData.user.phone ? <p><span className="font-semibold text-foreground">Phone:</span> {recordData.user.phone}</p> : null}
                  {recordData.user.address ? <p><span className="font-semibold text-foreground">Address:</span> {recordData.user.address}</p> : null}
                  {recordData.user.bio ? <p><span className="font-semibold text-foreground">Bio:</span> {recordData.user.bio}</p> : null}
                </div>
              ) : null}

              {recordData.user.role === 'Guru' && recordData.record.skills.length > 0 ? (
                <div>
                  <h3 className="mb-2 text-sm font-semibold">Skills</h3>
                  <ul className="space-y-1.5">
                    {recordData.record.skills.map((skill) => (
                      <li key={skill._id} className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-xs">
                        <span className="truncate font-medium">{skill.title}</span>
                        <span className="shrink-0 text-muted-foreground">{formatInr(skill.hourlyRate)}/hr · {skill.status || 'active'}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div>
                <h3 className="mb-2 text-sm font-semibold">Recent bookings</h3>
                {recordData.record.recentBookings.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No bookings yet.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {recordData.record.recentBookings.map((booking) => (
                      <li key={booking._id} className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-xs">
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{booking.skill?.title || 'Skill'}</span>
                          <span className="block truncate text-muted-foreground">{booking.shishya?.name || 'Shishya'} → {booking.guru?.name || 'Guru'} · {formatDate(booking.startTime)}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                          <span>{formatInr(booking.totalAmount)}</span>
                          <Badge variant={statusVariant(booking.status)}>{booking.status}</Badge>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h3 className="mb-2 text-sm font-semibold">Recent point history</h3>
                {recordData.record.transactions.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No point movements yet.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {recordData.record.transactions.map((tx) => (
                      <li key={tx._id} className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-xs">
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{formatNrsText(tx.description) || tx.type}</span>
                          <span className="block text-muted-foreground">{tx.type} · {formatDate(tx.createdAt)}</span>
                        </span>
                        <span className={`shrink-0 font-semibold ${Number(tx.points) >= 0 ? 'text-success' : 'text-destructive'}`}>
                          {Number(tx.points) > 0 ? '+' : ''}{Number(tx.points || 0).toLocaleString('en-IN')} pts
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {recordData.record.reviews.length > 0 ? (
                <div>
                  <h3 className="mb-2 text-sm font-semibold">Recent reviews</h3>
                  <ul className="space-y-1.5">
                    {recordData.record.reviews.map((review) => (
                      <li key={review._id} className="rounded-xl border border-border px-3 py-2 text-xs">
                        <span className="block font-medium">{review.skill?.title || 'Skill'} · {review.rating}/5</span>
                        <span className="block text-muted-foreground">{review.comment}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </>
          )}
        </div>
      </BottomSheet>

      <BottomSheet
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => { if (!open && !deletingUser) setDeleteTarget(null); }}
        title={deleteTarget ? `Delete ${deleteTarget.name}?` : 'Delete user'}
        description="This removes the account, wallet and subscription. Past bookings and payments stay as records."
        footer={(
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setDeleteTarget(null)} disabled={deletingUser}>Cancel</Button>
            <Button variant="destructive" className="flex-1" onClick={confirmDeleteUser} disabled={deletingUser}>
              {deletingUser ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Delete user
            </Button>
          </div>
        )}
      >
        <div className="px-5 pb-2 text-sm text-muted-foreground sm:px-6">
          {deleteTarget ? (
            <p>
              You are about to delete <span className="font-semibold text-foreground">{deleteTarget.name}</span> ({deleteTarget.email}, {deleteTarget.role}). This cannot be undone.
            </p>
          ) : null}
        </div>
      </BottomSheet>

      <BottomSheet
        open={grantSheetOpen}
        onOpenChange={(open) => { if (!granting) setGrantSheetOpen(open); }}
        title="Grant complimentary Premium"
        description="Give one user free annual Premium access. This action is audited."
        footer={(
          <Button className="w-full" onClick={submitGrant} disabled={granting || !grantSelectedUser}>
            {granting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Gift className="h-4 w-4" />}
            Grant membership{grantSelectedUser ? ` to ${grantSelectedUser.name}` : ''}
          </Button>
        )}
      >
        <div className="space-y-4 px-5 pb-2 sm:px-6">
          <div className="space-y-1.5">
            <Label htmlFor="grant-user-search">Find user</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                id="grant-user-search"
                value={grantUserQuery}
                onChange={(event) => { setGrantUserQuery(event.target.value); setGrantSelectedUser(null); }}
                placeholder="Search name or email"
                className="pl-9"
              />
            </div>
            <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-border p-1">
              {grantUserSearching ? (
                <p className="py-3 text-center text-xs text-muted-foreground">Searching...</p>
              ) : grantUserResults.length === 0 ? (
                <p className="py-3 text-center text-xs text-muted-foreground">No users found.</p>
              ) : (
                grantUserResults.map((item) => {
                  const selected = grantSelectedUser?._id === item._id;
                  return (
                    <button
                      key={item._id}
                      type="button"
                      onClick={() => setGrantSelectedUser(item)}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition ${
                        selected ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'
                      }`}
                    >
                      <span className="truncate font-semibold">{item.name}</span>
                      <span className={`ml-auto shrink-0 text-xs ${selected ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                        {item.uid || item.email}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="grant-months">Duration (months)</Label>
            <Input
              id="grant-months"
              type="number"
              min="1"
              max="60"
              value={grantForm.months}
              onChange={(event) => setGrantForm((prev) => ({ ...prev, months: event.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="grant-reason">Audit reason</Label>
            <Textarea
              id="grant-reason"
              rows={3}
              value={grantForm.reason}
              onChange={(event) => setGrantForm((prev) => ({ ...prev, reason: event.target.value }))}
              placeholder="For example community contributor reward"
            />
          </div>
        </div>
      </BottomSheet>

      <BottomSheet
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => { if (!open && !revoking) { setRevokeTarget(null); setRevokeReason(''); } }}
        title={revokeTarget ? `Revoke Premium · ${revokeTarget.user?.name || 'User'}` : 'Revoke Premium'}
        description="The user loses certificate download access right away. Their badges and certificates stay."
        footer={(
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => { setRevokeTarget(null); setRevokeReason(''); }} disabled={revoking}>Cancel</Button>
            <Button variant="destructive" className="flex-1" onClick={submitRevoke} disabled={revoking || !revokeReason.trim()}>
              {revoking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ban className="h-4 w-4" />} Revoke access
            </Button>
          </div>
        )}
      >
        <div className="space-y-1.5 px-5 pb-2 sm:px-6">
          <Label htmlFor="revoke-reason">Audit reason</Label>
          <Textarea
            id="revoke-reason"
            rows={3}
            value={revokeReason}
            onChange={(event) => setRevokeReason(event.target.value)}
            placeholder="Why are you revoking this membership?"
          />
        </div>
      </BottomSheet>

      <BottomSheet
        open={Boolean(historyTarget)}
        onOpenChange={(open) => { if (!open) { setHistoryTarget(null); setHistoryData(null); } }}
        title={historyTarget ? `Membership history · ${historyTarget.name}` : 'Membership history'}
        description={historyTarget ? (historyTarget.email || '') : ''}
        className="sm:max-w-2xl"
      >
        <div className="space-y-4 px-5 pb-2 sm:px-6">
          {historyLoading ? (
            <div className="space-y-3">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-12 rounded-xl" />)}</div>
          ) : !historyData ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No history loaded.</p>
          ) : (
            <>
              <div>
                <h3 className="mb-2 text-sm font-semibold">Subscriptions</h3>
                {(historyData.subscriptions || []).length === 0 ? (
                  <p className="text-xs text-muted-foreground">No subscriptions yet.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {historyData.subscriptions.map((sub) => (
                      <li key={sub._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-xs">
                        <span className="min-w-0">
                          <span className="block font-medium">{sub.planCode} · {sub.billingInterval || 'yearly'}</span>
                          <span className="block text-muted-foreground">
                            {formatDate(sub.startedAt)} → {formatDate(sub.expiresAt)}
                            {sub.isComplimentary ? ` · ${sub.grantReason || 'Complimentary'}` : ''}
                          </span>
                        </span>
                        <Badge variant={subscriptionVariant(sub.status)}>{sub.status}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <h3 className="mb-2 text-sm font-semibold">Payments</h3>
                {(historyData.payments || []).length === 0 ? (
                  <p className="text-xs text-muted-foreground">No subscription payments yet.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {historyData.payments.map((payment) => (
                      <li key={payment._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-xs">
                        <span className="min-w-0">
                          <span className="block font-medium">{formatInr(payment.amountInr)} · {payment.provider || 'Payment'}</span>
                          <span className="block text-muted-foreground">{payment.planCode || 'subscription'} · {formatDate(payment.createdAt)}</span>
                        </span>
                        <Badge variant={statusVariant(payment.status)}>{payment.status}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </BottomSheet>
    </div>
  );
};

export default AdminPanel;
