import React, { useState } from 'react';
import { ShieldCheck, Sparkles, Database, AlertTriangle, Lock, ArrowRight } from 'lucide-react';
import { apiRequest, setSession } from '../api.js';

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@office.org', pass: 'admin123', badge: 'bg-purple-100 text-purple-700', desc: 'Full access incl. Payroll & Audit Logs' },
  { role: 'Manager', email: 'manager@office.org', pass: 'manager123', badge: 'bg-blue-100 text-blue-700', desc: 'Sales, Budgets, Invoices & Directory' },
  { role: 'Staff', email: 'staff@office.org', pass: 'staff123', badge: 'bg-emerald-100 text-emerald-700', desc: 'Emergency Notes, Directory & Inventory' },
];

export default function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState('admin@office.org');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(targetEmail = email, targetPassword = password) {
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      setSession(data.token, data.user);
      onLogin(data.user);
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950">
      {/* Left hero panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-brand-700 via-brand-800 to-slate-900 text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/5 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-blue-400/10 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center border border-white/20">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight">Grace Office</div>
            <div className="text-xs text-blue-200">Smart Office Suite</div>
          </div>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <h1 className="text-4xl font-bold leading-tight">
            Word, Sheets, PowerPoint &amp; Notes — powered by real queries.
          </h1>
          <p className="text-blue-100 text-base leading-relaxed">
            Our AI assistant never guesses numbers. Every request routes through safe, pre-written, role-checked backend functions and replies <em>&ldquo;No data found&rdquo;</em> when the database is empty.
          </p>

          <div className="grid grid-cols-1 gap-3 pt-2">
            {[
              { icon: Database, title: 'Strict Tool-Calling Pipeline', text: 'AI only calls approved read-only queries — never raw SQL.' },
              { icon: ShieldCheck, title: 'Role-Based Access Control', text: 'Admin, Manager, and Staff see only permitted data rows.' },
              { icon: AlertTriangle, title: 'Always-On Notes', text: 'Fire, Medical, IT Outage & Evacuation notes cached offline.' },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-3 bg-white/10 border border-white/10 rounded-xl p-3.5">
                <item.icon className="w-5 h-5 text-blue-200 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-sm">{item.title}</div>
                  <div className="text-xs text-blue-100/80">{item.text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-xs text-blue-200/75">
          Export directly to .docx, .xlsx &amp; .pptx &bull; Standalone browser mode (no server needed)
        </div>
      </div>

      {/* Right login form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center gap-2.5 mb-2">
            <div className="w-9 h-9 rounded-lg bg-brand-600 flex items-center justify-center text-white">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold">Grace Office</span>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Sign in to Workspace</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Use one of the demo role accounts below to explore RBAC protections.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 space-y-4"
          >
            {error && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5 uppercase tracking-wide">
                Work Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                placeholder="you@office.org"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5 uppercase tracking-wide">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              <Lock className="w-4 h-4" />
              {loading ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* One-click Demo Role Switcher */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Quick Demo Login
            </div>
            <div className="grid gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                    submit(acc.email, acc.pass);
                  }}
                  className="text-left p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-400 dark:hover:border-brand-500 hover:shadow-sm transition flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${acc.badge}`}>{acc.role}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">{acc.email}</span>
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">{acc.desc}</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
