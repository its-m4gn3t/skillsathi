import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import useAuthStore from '@/store/authStore';
import { hasPermission } from '@/lib/permissions';
import Skeleton from '@/components/ui/Skeleton';

const BrandedLoading = () => (
  <div
    role="status"
    aria-live="polite"
    className="flex min-h-[70vh] w-full flex-col items-center justify-center gap-5 px-6 text-center"
  >
    <div className="relative flex h-20 w-20 items-center justify-center rounded-[1.75rem] border border-border bg-card shadow-sm">
      <img
        src="/icons/icon-192.png"
        alt="Skillsathi"
        className="h-14 w-14 rounded-2xl object-cover"
      />
      <span className="pointer-events-none absolute inset-0 animate-ping rounded-[1.75rem] border border-primary/25" />
    </div>
    <div className="space-y-1.5">
      <p className="font-display text-xl font-semibold tracking-tight text-foreground">
        Skillsathi
      </p>
      <p className="text-sm text-muted-foreground">Getting your learning space ready...</p>
    </div>
    <div className="flex w-44 flex-col gap-2">
      <Skeleton className="h-2.5 w-full rounded-full" />
      <Skeleton className="mx-auto h-2.5 w-2/3 rounded-full" />
    </div>
  </div>
);

const ProtectedRoute = ({
  children,
  permission,
  permissions = [],
  adminOnly = false,
  roles = [],
}) => {
  const user = useAuthStore((state) => state.user);
  const loading = useAuthStore((state) => state.loading);
  const location = useLocation();

  if (loading) {
    return <BrandedLoading />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (adminOnly && user.role !== 'Admin') {
    return <Navigate to="/unauthorized" replace />;
  }

  if (Array.isArray(roles) && roles.length > 0 && !roles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  if (permission && !hasPermission(user, permission)) {
    return <Navigate to="/unauthorized" replace />;
  }

  if (
    Array.isArray(permissions) &&
    permissions.length > 0 &&
    !permissions.some((item) => hasPermission(user, item))
  ) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};

export default ProtectedRoute;
