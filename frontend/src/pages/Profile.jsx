import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Pencil, MapPin, Wallet, Bell, Users, ShieldCheck, LogOut,
  Moon, Sun, Loader2, LocateFixed, CalendarDays, Coins, Award,
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import api from '@/utils/api';
import { useTheme } from '@/context/themeContext.jsx';
import { updateMe, updateLocation } from '@/services/users';
import { getMyBookings } from '@/services/bookings';
import { getMyCertificates, downloadCertificate } from '@/services/certificates';
import PageHeader from '@/components/ui/PageHeader';
import BottomSheet from '@/components/ui/BottomSheet';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Textarea } from '@/components/ui/Textarea';
import { Skeleton } from '@/components/ui/Skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/Avatar';

const initials = (name = '') => name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'U';

const Profile = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);
  const refreshUser = useAuthStore((state) => state.refreshUser);
  const theme = useTheme();
  const darkMode = theme?.darkMode ?? false;
  const toggleDarkMode = theme?.toggleDarkMode;

  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', bio: '', phone: '', avatar: '', address: '' });
  const [bookingCount, setBookingCount] = useState(null);
  const [locating, setLocating] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [certificates, setCertificates] = useState([]);
  const [premium, setPremium] = useState(false);
  const [downloading, setDownloading] = useState('');

  useEffect(() => {
    refreshUser();
    getMyBookings()
      .then((res) => setBookingCount(Array.isArray(res?.bookings) ? res.bookings.length : 0))
      .catch(() => setBookingCount(null));
    getMyCertificates()
      .then((res) => setCertificates(Array.isArray(res?.items) ? res.items : []))
      .catch(() => setCertificates([]));
    if (user) {
      api.get('/premium/status').then((res) => setPremium(Boolean(res?.data?.premium))).catch(() => {});
    }
  }, [refreshUser, user]);

  const handleDownload = async (cert) => {
    const id = cert.credentialHash || cert.verificationCode;
    if (!id) return;
    if (!premium) {
      const previewId = cert.credentialHash || cert.verificationCode;
      navigate(`/verify/${previewId}`);
      return;
    }
    setDownloading(id);
    try {
      const res = await downloadCertificate(id);
      if (res?.downloadUrl) window.open(res.downloadUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      if (err?.response?.data?.code === 'PREMIUM_REQUIRED') {
        toast.error('Premium membership is required to download certificates.');
        navigate('/premium');
      } else {
        toast.error(err?.response?.data?.message || 'Could not download certificate.');
      }
    } finally {
      setDownloading('');
    }
  };

  const openEdit = () => {
    setForm({
      name: user?.name || '',
      bio: user?.bio || '',
      phone: user?.phone || '',
      avatar: user?.avatar || '',
      address: user?.location?.address || '',
    });
    setEditOpen(true);
  };

  const saveProfile = async () => {
    if (!form.name.trim()) {
      toast.error('Name is required.');
      return;
    }
    setSaving(true);
    try {
      const res = await updateMe({
        name: form.name.trim(),
        bio: form.bio.trim(),
        phone: form.phone.trim(),
        avatar: form.avatar.trim(),
      });
      if (res?.user) setUser(res.user);
      setEditOpen(false);
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not update your profile.');
    } finally {
      setSaving(false);
    }
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Location is not available in this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const res = await updateLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
          if (res?.user) setUser(res.user);
          toast.success('Location saved. You will see closer Gurus.');
        } catch (err) {
          toast.error(err?.response?.data?.message || 'Could not save your location.');
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        toast.error('Location permission was denied.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const saveAddress = async () => {
    if (!form.address.trim()) {
      toast.error('Enter an address first.');
      return;
    }
    setSaving(true);
    try {
      const coords = user?.location?.coordinates || [80.9462, 26.8467];
      const res = await updateLocation({
        lat: coords[1],
        lng: coords[0],
        address: form.address.trim(),
      });
      if (res?.user) setUser(res.user);
      toast.success('Address saved.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not save your address.');
    } finally {
      setSaving(false);
    }
  };

  const confirmLogout = () => {
    setLogoutOpen(false);
    logout();
    navigate('/');
  };

  if (!user) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-3xl" />
        <Skeleton className="h-52 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  const roleVariant = user.role === 'Admin' ? 'default' : user.role === 'Guru' ? 'success' : 'secondary';
  const quickLinks = [
    { to: '/wallet', label: 'Wallet', detail: `${Number(user.wallet?.balancePoints ?? 0).toLocaleString('en-IN')} pts`, icon: Wallet },
    { to: '/premium', label: 'SkillSathi Premium', detail: premium ? 'Premium active' : 'Unlock certificate downloads', icon: Award },
    { to: '/pricing', label: 'Plans & pricing', detail: user.plan?.name || 'Starter plan', icon: Wallet },
    { to: '/notifications', label: 'Notifications', detail: 'Session and chat updates', icon: Bell },
  ];
  if (user.role === 'Guru') {
    quickLinks.push({ to: '/my-workshops', label: 'My Workshops', detail: 'Create and manage workshops', icon: Users });
  }
  if (user.role === 'Admin') {
    quickLinks.push({ to: '/dashboard', label: 'Sessions', detail: 'All your bookings', icon: CalendarDays });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Profile"
        subtitle="Your details, location, preferences and shortcuts."
        actions={(
          <Button size="sm" variant="outline" onClick={openEdit}>
            <Pencil className="h-4 w-4" /> Edit profile
          </Button>
        )}
      />

      <Card className="relative overflow-hidden p-5 sm:p-6">
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-br from-primary/25 via-accent to-secondary" aria-hidden="true" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end">
          <Avatar className="h-20 w-20 border-4 border-card shadow-paper sm:h-24 sm:w-24">
            <AvatarImage src={user.avatar} alt={user.name} />
            <AvatarFallback className="text-2xl">{initials(user.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl font-semibold tracking-tight">{user.name}</h2>
              <Badge variant={roleVariant}>{user.role}</Badge>
              <Badge variant={user.status === 'suspended' ? 'destructive' : 'outline'}>
                {user.status === 'suspended' ? 'Suspended' : 'Active'}
              </Badge>
              {user.plan ? <Badge variant="default">{user.plan.name}</Badge> : null}
            </div>
            <p className="mt-1 truncate text-sm text-muted-foreground">{user.email}</p>
            {user.bio ? <p className="mt-2 text-sm leading-relaxed text-foreground/90">{user.bio}</p> : null}
            {user.location?.address ? (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {user.location.address}
              </p>
            ) : null}
          </div>
        </div>

        <div className="relative mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4">
          <div className="text-center">
            <p className="font-display text-2xl font-semibold">{Number(user.wallet?.balancePoints ?? 0).toLocaleString('en-IN')}</p>
            <p className="text-xs text-muted-foreground">Points</p>
          </div>
          <div className="text-center">
            <p className="font-display text-2xl font-semibold">{bookingCount == null ? '—' : bookingCount}</p>
            <p className="text-xs text-muted-foreground">Sessions</p>
          </div>
          <div className="text-center">
            <p className="font-display text-2xl font-semibold">{user.plan ? user.plan.name : 'Starter'}</p>
            <p className="text-xs text-muted-foreground">Plan</p>
          </div>
        </div>
      </Card>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold tracking-tight">My certificates</h2>
        {certificates.length === 0 ? (
          <Card className="p-4 text-sm text-muted-foreground">
            No certificates yet. Complete a course or workshop with a Guru to earn one.
          </Card>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {certificates.map((cert) => {
              const certId = cert.credentialHash || cert.verificationCode;
              return (
                <div
                  key={certId}
                  className="flex min-h-[60px] items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-paper"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center text-primary">
                    <Award className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <Link to={`/verify/${cert.credentialHash}`} className="block truncate text-sm font-semibold hover:underline">
                      {cert.skill?.title || 'Skillsathi certificate'}
                    </Link>
                    <span className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      Verified · Score {cert.score} · {cert.issueDate ? new Date(cert.issueDate).toLocaleDateString('en-IN') : ''}
                    </span>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Button size="sm" variant="outline" type="button" onClick={() => handleDownload(cert)} disabled={downloading === certId}>
                        {downloading === certId ? 'Downloading...' : premium ? 'Download PDF' : 'Preview'}
                      </Button>
                      {!premium ? (
                        <Link to="/premium" className="text-xs font-semibold text-primary underline-offset-4 hover:underline">
                          Upgrade to download
                        </Link>
                      ) : null}
                    </div>
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold tracking-tight">Quick links</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {quickLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.to}
                to={link.to}
                className="flex min-h-[60px] items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-paper transition hover:border-primary/40"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center text-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{link.label}</span>
                  <span className="block truncate text-xs text-muted-foreground">{link.detail}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <Card className="divide-y divide-border p-0">
        <button
          type="button"
          onClick={toggleDarkMode}
          className="flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-accent/60"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center text-primary">
            {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Theme</span>
            <span className="block text-xs text-muted-foreground">{darkMode ? 'Dark mode is on' : 'Light mode is on'}</span>
          </span>
        </button>
        <button
          type="button"
          onClick={useCurrentLocation}
          disabled={locating}
          className="flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-accent/60 disabled:opacity-60"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center text-primary">
            {locating ? <Loader2 className="h-5 w-5 animate-spin" /> : <LocateFixed className="h-5 w-5" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Use my location</span>
            <span className="block text-xs text-muted-foreground">Find Gurus and skills near you.</span>
          </span>
        </button>
        {user.role === 'Admin' ? (
          <Link to="/admin" className="flex min-h-[56px] w-full items-center gap-3 px-4 py-3 transition hover:bg-accent/60">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center text-primary">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Admin console</span>
              <span className="block text-xs text-muted-foreground">Users, payments, plans and settings</span>
            </span>
          </Link>
        ) : null}
        <button
          type="button"
          onClick={() => setLogoutOpen(true)}
          className="flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-destructive/5"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center text-destructive">
            <LogOut className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-destructive">Log out</span>
            <span className="block text-xs text-muted-foreground">Sign out on this device.</span>
          </span>
        </button>
      </Card>

      <BottomSheet
        open={editOpen}
        onOpenChange={(open) => { if (!saving) setEditOpen(open); }}
        title="Edit profile"
        description="Update how other people see you."
        footer={(
          <Button className="w-full" onClick={saveProfile} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Coins className="h-4 w-4" />} Save changes
          </Button>
        )}
      >
        <div className="space-y-3 px-5 pb-2 sm:px-6">
          {user?.uid ? (
            <div className="space-y-1.5">
              <Label>Your UID (for top-ups)</Label>
              <Input value={user.uid} readOnly className="font-mono" />
            </div>
          ) : null}
          <div className="space-y-1.5">
            <Label htmlFor="pf-name">Name</Label>
            <Input id="pf-name" value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pf-bio">Bio</Label>
            <Textarea id="pf-bio" rows={3} value={form.bio} onChange={(event) => setForm((prev) => ({ ...prev, bio: event.target.value }))} placeholder="Tell learners about yourself." />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pf-phone">Phone</Label>
            <Input id="pf-phone" type="tel" value={form.phone} onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pf-avatar">Avatar URL</Label>
            <Input id="pf-avatar" type="url" value={form.avatar} onChange={(event) => setForm((prev) => ({ ...prev, avatar: event.target.value }))} placeholder="https://..." />
            <label className="mt-1 block text-xs font-semibold text-muted-foreground" htmlFor="pf-avatar-file">Or upload an image</label>
            <input
              id="pf-avatar-file"
              type="file"
              accept="image/*"
              className="mt-1 block w-full text-xs"
              onChange={(event) => {
                const file = event.target.files && event.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => setForm((prev) => ({ ...prev, avatar: String(reader.result || '') }));
                reader.readAsDataURL(file);
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pf-address">Address</Label>
            <div className="flex gap-2">
              <Input id="pf-address" value={form.address} onChange={(event) => setForm((prev) => ({ ...prev, address: event.target.value }))} placeholder="Area, city" />
              <Button type="button" variant="outline" size="sm" onClick={saveAddress} disabled={saving}>Save</Button>
            </div>
          </div>
        </div>
      </BottomSheet>

      <BottomSheet
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        title="Log out?"
        description="You will need to log in again to book sessions or chat."
        footer={(
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setLogoutOpen(false)}>Stay logged in</Button>
            <Button variant="destructive" className="flex-1" onClick={confirmLogout}>Log out</Button>
          </div>
        )}
      >
        <div className="px-5 pb-2 text-sm text-muted-foreground sm:px-6">
          Your bookings and wallet stay safe on your account.
        </div>
      </BottomSheet>
    </div>
  );
};

export default Profile;
