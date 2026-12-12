import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function FullPageSpinner() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-stone-200 border-t-accent" />
    </div>
  );
}

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading, isBlocked } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  if (isBlocked) {
    return (
      <div className="max-w-lg mx-auto my-16 p-8 border border-red-200 bg-red-50 rounded-lg text-center">
        <h2 className="text-xl font-semibold text-red-900">Account Restricted</h2>
        <p className="mt-2 text-sm text-red-700">
          Your account has been restricted by an administrator. Please contact support for assistance.
        </p>
      </div>
    );
  }
  return <>{children}</>;
}

export function RequireVerified({ children }: { children: React.ReactNode }) {
  const { user, loading, isEmailVerified, isBlocked } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  if (isBlocked) {
    return <Navigate to="/account" replace />;
  }
  if (!isEmailVerified) {
    return <Navigate to="/verify-email" state={{ from: location }} replace />;
  }
  return <>{children}</>;
}

export function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;
  if (!user || !isAdmin) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }
  return <>{children}</>;
}
