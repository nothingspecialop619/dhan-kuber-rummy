import React, { useState } from 'react';
import { useNavigate, useLocation, useSearchParams, Link } from 'react-router-dom';
import { Mail, Lock, User, Sparkles, ShieldCheck, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { KuberEmblem } from '../components/KuberEmblem';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { AVATAR_STYLES } from '../lib/mockData';
import { getPasswordStrength, checkClientRateLimit } from '../lib/security';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState(searchParams.get('mode') === 'register' ? 'register' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [avatarId, setAvatarId] = useState('royal_king');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, register, isSupabaseConfigured } = useAuth();
  const { pushToast } = useStore();
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/dashboard';

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!checkClientRateLimit('auth_submit', 10, 30000)) {
      setError('Too many attempts. Please wait a moment and try again.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await login({ email, password });
        if (res.error) {
          setError(res.error);
        } else {
          pushToast(`Welcome back, ${res.user?.displayName || 'Player'}!`, 'emerald');
          navigate(redirectTo, { replace: true });
        }
      } else {
        const res = await register({ email, password, username, displayName, avatarId, language: lang });
        if (res.error) {
          setError(res.error);
        } else if (res.requiresEmailConfirm) {
          pushToast('Please check your email to confirm your account.', 'gold');
          setMode('login');
        } else {
          pushToast('Account created! +5,000 free virtual entertainment points added.', 'emerald');
          navigate('/dashboard', { replace: true });
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const quickFillDemo = (demoType) => {
    setMode('login');
    setError('');
    if (demoType === 'admin') {
      setEmail('admin@dhankuberrummy.in');
      setPassword('Admin@1234');
    } else {
      setEmail('player@dhankuberrummy.in');
      setPassword('Player@1234');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:py-16">
      <div className="grid md:grid-cols-12 gap-8 items-center">
        {/* Left Royal Panel */}
        <div className="md:col-span-5 space-y-6 text-center md:text-left">
          <div className="inline-flex md:flex items-center gap-3">
            <KuberEmblem size={64} />
            <div>
              <h1 className="font-display text-2xl font-bold gold-text">DHAN KUBER RUMMY</h1>
              <p className="font-hindi text-xs text-gold-light/80">धन कुबेर रम्मी • शाही अंदाज़</p>
            </div>
          </div>

          <p className="text-sm text-[#CFC6DA] leading-relaxed">
            Create a free account to receive <strong className="text-gold-light">5,000 free virtual entertainment points</strong>, unlock cosmetic table themes, compete on practice leaderboards, and save your match history.
          </p>

          <div className="space-y-2.5 text-xs text-[#BFB5CC]">
            <div className="flex items-center gap-2 justify-center md:justify-start">
              <ShieldCheck className="w-4 h-4 text-emerald-glow" /> Zero deposits, zero real-money betting
            </div>
            <div className="flex items-center gap-2 justify-center md:justify-start">
              <Sparkles className="w-4 h-4 text-gold" /> Daily free streak bonuses & promo codes
            </div>
          </div>

          {!isSupabaseConfigured && (
            <div className="rounded-xl border border-gold/25 bg-royal-surface/80 p-4 space-y-2.5 text-left">
              <div className="text-[11px] font-bold uppercase tracking-wider text-gold">
                Quick Demo Accounts (Local Mode)
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => quickFillDemo('player')}
                  className="btn-ghost-gold text-[11px] px-3 py-1.5"
                >
                  Fill Demo Player
                </button>
                <button
                  type="button"
                  onClick={() => quickFillDemo('admin')}
                  className="btn-emerald text-[11px] px-3 py-1.5"
                >
                  Fill Demo Admin
                </button>
              </div>
              <p className="text-[10px] text-[#9A90A8]">
                Connect Supabase keys in <code>.env.local</code> to switch to live cloud auth & database.
              </p>
            </div>
          )}
        </div>

        {/* Right Form Card */}
        <div className="md:col-span-7">
          <div className="royal-card p-6 sm:p-8 border-gold/30">
            <div className="flex rounded-xl border border-royal-border bg-royal-obsidian p-1 mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                  mode === 'login' ? 'bg-gold/20 text-gold-light border border-gold/35' : 'text-[#A89EB5]'
                }`}
              >
                {lang === 'hi' ? 'साइन इन' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                  mode === 'register' ? 'bg-gold/20 text-gold-light border border-gold/35' : 'text-[#A89EB5]'
                }`}
              >
                {lang === 'hi' ? 'मुफ़्त रजिस्टर' : 'Create Free Account'}
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#D1C8DC] mb-1">Username</label>
                      <div className="relative">
                        <User className="w-4 h-4 text-gold/60 absolute left-3 top-3" />
                        <input
                          type="text"
                          required
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="royal_player"
                          className="royal-input pl-9"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#D1C8DC] mb-1">Display Name</label>
                      <input
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Vikram Singh"
                        className="royal-input"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#D1C8DC] mb-2">Choose Royal Avatar</label>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                      {Object.values(AVATAR_STYLES).map((av) => (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => setAvatarId(av.id)}
                          className={`flex flex-col items-center rounded-xl border p-2 transition ${
                            avatarId === av.id
                              ? 'border-gold bg-gold/15 ring-1 ring-gold'
                              : 'border-royal-border bg-royal-obsidian hover:border-gold/40'
                          }`}
                        >
                          <span className={`flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br ${av.bg} text-lg`}>
                            {av.emoji}
                          </span>
                          <span className="text-[9px] text-[#CFC6DA] mt-1 truncate w-full text-center">
                            {av.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-[#D1C8DC] mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gold/60 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="royal-input pl-9"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D1C8DC] mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gold/60 absolute left-3 top-3" />
                  <input
                    type={showPwd ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="royal-input pl-9 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-3 top-3 text-[#8E849C] hover:text-gold"
                    aria-label="Toggle password visibility"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {mode === 'register' && password && (
                  <div className="mt-2 space-y-1">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4].map((n) => (
                        <div
                          key={n}
                          className={`h-1 flex-1 rounded-full ${
                            strength.score >= n ? 'bg-emerald-glow' : 'bg-royal-border'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="text-[10px] text-[#A89EB5]">Strength: {strength.label}</div>
                  </div>
                )}
              </div>

              <button type="submit" disabled={submitting} className="btn-gold w-full py-3 text-sm mt-2">
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Enter Royal Court'
                    : 'Create Account & Claim 5,000 Pts'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <p className="mt-5 text-center text-[11px] text-[#8E849C]">
              By continuing, you agree to our{' '}
              <Link to="/legal/terms" className="text-gold-light hover:underline">
                Terms & Conditions
              </Link>{' '}
              and{' '}
              <Link to="/legal/privacy" className="text-gold-light hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
