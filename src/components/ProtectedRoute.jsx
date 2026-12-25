import React from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { ShieldAlert, Ban } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children, requireAdmin = false }) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="h-10 w-10 rounded-full border-2 border-gold/25 border-t-gold animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }

  if (user.isSuspended) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="royal-card p-8 space-y-4 border-red-500/40">
          <Ban className="w-12 h-12 text-red-400 mx-auto" />
          <h2 className="font-display text-2xl font-bold text-red-300">Account Suspended</h2>
          <p className="text-sm text-[#CFC6DA]">
            {user.suspendedReason || 'Your account has been temporarily suspended by a platform administrator.'}
          </p>
          <Link to="/legal/support" className="btn-ghost-gold text-sm">
            Contact Support
          </Link>
        </div>
      </div>
    );
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="royal-card p-8 space-y-4 border-gold/30">
          <ShieldAlert className="w-12 h-12 text-gold mx-auto" />
          <h2 className="font-display text-2xl font-bold gold-text">Administrator Access Required</h2>
          <p className="text-sm text-[#CFC6DA]">
            This control panel is strictly protected with role-based permissions.
          </p>
          <Link to="/dashboard" className="btn-gold text-sm">
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
