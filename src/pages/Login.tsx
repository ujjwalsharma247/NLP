import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AudioWaveform, Shield, Wrench, GraduationCap, BookOpen, LogIn, AlertCircle, Moon, Sun, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

const PRIMARY_ACCOUNTS = [
  {
    name: 'Ajay Nehra',
    role: 'Admin',
    email: 'admin@voice2work.com',
    pass: 'admin123',
    desc: 'Complete system control, verification, worker routing & analytics',
    icon: Shield,
  },
  {
    name: 'Ms. Shibna Hussain',
    role: 'Teacher',
    email: 'teacher@voice2work.com',
    pass: 'teacher123',
    desc: 'Faculty portal · Report classroom & lab maintenance issues',
    icon: BookOpen,
  },
  {
    name: 'Ramesh Kumar',
    role: 'Maintenance Worker',
    email: 'worker@voice2work.com',
    pass: 'worker123',
    desc: 'Plumbing Department · Accept tasks, update status & complete work',
    icon: Wrench,
  },
];

const STUDENT_ACCOUNTS = [
  { name: 'Yash Raj Ravi', email: 'yash@voice2work.com', pass: 'yash123', hostel: 'Hostel B' },
  { name: 'Saurabh Kriplani', email: 'saurabh@voice2work.com', pass: 'saurabh123', hostel: 'Hostel A' },
  { name: 'Ujjwal Sharma', email: 'ujjwal@voice2work.com', pass: 'ujjwal123', hostel: 'Hostel C' },
];

export default function Login() {
  const { login } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { success } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim() || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }
    const res = login(email, password);
    if (!res.ok || !res.user) {
      setErrorMsg(res.error ?? 'Authentication failed.');
      return;
    }
    success(`Welcome back, ${res.user.name}`, `Signed in as ${res.user.role.toUpperCase()}`);
    navigate('/');
  };

  const handleQuickLogin = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setErrorMsg('');
    const res = login(demoEmail, demoPass);
    if (res.ok && res.user) {
      success(`Signed in as ${res.user.name}`, `${res.user.role.toUpperCase()} Workspace`);
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-app)] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 relative">
      <button
        onClick={toggleTheme}
        className="absolute top-5 right-5 p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        title="Toggle theme"
      >
        {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Sign-In Form */}
        <div className="lg:col-span-5 surface-card p-7 sm:p-8">
          <div className="flex items-center gap-3 mb-7">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center text-white"
              style={{ background: 'var(--gradient-primary)' }}
            >
              <AudioWaveform className="w-4 h-4" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-[var(--text-primary)] leading-tight">Voice2Work</h1>
              <p className="text-xs text-[var(--text-secondary)]">IIIT Kota · NLP Lab (AIP303) · Team Synapse Surge</p>
            </div>
          </div>

          <h2 className="font-display text-xl font-semibold text-[var(--text-primary)] mb-1">
            Sign in to Campus Operations
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mb-6 leading-relaxed">
            Convert Hindi, English, and Hinglish voice notes into structured, routed maintenance work orders.
          </p>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-lg bg-[#C65C55]/10 border border-[#C65C55]/30 text-xs text-[#A7443E] dark:text-[#E88C86] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@voice2work.com"
                className="input"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input"
                required
              />
            </div>
            <button type="submit" className="btn-primary w-full justify-center py-2.5">
              <LogIn className="w-4 h-4" /> Sign In
            </button>
          </form>

          <p className="text-[11px] text-[var(--text-muted)] mt-6 pt-4 border-t border-[var(--border-subtle)] text-center">
            Synchronized client-side store via browser <code className="px-1 py-0.5 rounded bg-[var(--bg-subtle)]">localStorage</code>
          </p>
        </div>

        {/* Right: Clickable Demo Accounts */}
        <div className="lg:col-span-7 space-y-4">
          <div>
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">Demo Accounts</h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Select any account to inspect its role-specific dashboard and permissions.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {PRIMARY_ACCOUNTS.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.email}
                  type="button"
                  onClick={() => handleQuickLogin(card.email, card.pass)}
                  className="surface-card p-4 text-left hover:border-[var(--accent-secondary)] transition-all cursor-pointer group flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-8 h-8 rounded-lg bg-[var(--bg-sage-tint)] text-[var(--accent-primary)] flex items-center justify-center">
                        <Icon className="w-4 h-4" strokeWidth={1.75} />
                      </div>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                        {card.role}
                      </span>
                    </div>
                    <p className="font-display font-semibold text-sm text-[var(--text-primary)]">{card.name}</p>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-1 leading-relaxed">{card.desc}</p>
                  </div>

                  <div className="pt-3 mt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px]">
                    <span className="font-mono text-[var(--text-muted)] truncate">{card.email}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--accent-primary)] group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* 3 Student Accounts */}
          <div className="surface-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[var(--accent-primary)]" strokeWidth={1.75} />
                <span className="font-display text-xs font-semibold text-[var(--text-primary)]">Student Accounts (Isolated Views)</span>
              </div>
              <span className="text-[11px] text-[var(--text-secondary)]">Click to sign in</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {STUDENT_ACCOUNTS.map((s) => (
                <button
                  key={s.email}
                  type="button"
                  onClick={() => handleQuickLogin(s.email, s.pass)}
                  className="p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-subtle)] hover:border-[var(--accent-secondary)] hover:bg-[var(--bg-card)] transition-all text-left cursor-pointer group"
                >
                  <p className="text-xs font-semibold text-[var(--text-primary)]">{s.name}</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">{s.hostel}</p>
                  <div className="flex items-center justify-between mt-2 text-[10px] font-mono text-[var(--text-muted)]">
                    <span className="truncate">{s.email}</span>
                    <span className="font-sans font-medium text-[var(--accent-primary)]">Login →</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Additional Department Technicians */}
          <div className="surface-subtle p-3.5 text-xs">
            <p className="font-medium text-[var(--text-primary)] mb-2">
              Other Department Technicians <span className="text-[var(--text-secondary)] font-normal">(password: <code className="font-mono">worker123</code>)</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'Electrical · Suresh Sharma', email: 'electrical@voice2work.com' },
                { label: 'Housekeeping · Meena Devi', email: 'housekeeping@voice2work.com' },
                { label: 'IT Support · Ajay Verma', email: 'it@voice2work.com' },
                { label: 'Civil · Bhupesh Singh', email: 'civil@voice2work.com' },
                { label: 'Maintenance · Dinesh Patel', email: 'maintenance@voice2work.com' },
              ].map((w) => (
                <button
                  key={w.email}
                  type="button"
                  onClick={() => handleQuickLogin(w.email, 'worker123')}
                  className="px-2.5 py-1 rounded-md bg-[var(--bg-card)] border border-[var(--border-subtle)] hover:border-[var(--accent-secondary)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
