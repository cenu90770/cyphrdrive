import React, { useState } from 'react';
import { ShieldCheck, Mail, Lock, ArrowRight, AlertCircle, Sparkles } from 'lucide-react';
import { apiRequest } from '../lib/api';

export const SuperAdminLogin: React.FC<{ onLoginSuccess: (token: string, user: any) => void }> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('superadmin@cyphrdrive.io');
  const [password, setPassword] = useState('Password123!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ accessToken: string; user: any }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      if (data.user.role !== 'SUPER_ADMIN') {
        throw new Error('Access denied: You must be a Super Admin to access the Platform Portal.');
      }

      onLoginSuccess(data.accessToken, data.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070A12] flex items-center justify-center p-4 relative font-sans">
      <div className="w-full max-w-md bg-[#0D1322] border border-slate-800 rounded-3xl p-8 shadow-2xl relative z-10 space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-14 h-14 bg-gradient-to-tr from-amber-500 to-amber-300 rounded-2xl flex items-center justify-center text-slate-950 font-black text-xl shadow-lg shadow-amber-500/20">
            <ShieldCheck className="w-8 h-8 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight">Platform Command Center</h1>
            <p className="text-xs text-slate-400 mt-1">Super Admin Authentication</p>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-950/60 border border-red-800 rounded-xl text-red-300 text-xs flex items-center">
            <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-400 font-bold mb-1.5">Super Admin Email</label>
            <div className="relative flex items-center">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 pointer-events-none" />
              <input
                type="email"
                required
                className="w-full pl-9 pr-3 py-2.5 bg-[#151D32] border border-slate-700 rounded-xl text-white outline-none focus:border-amber-400"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-400 font-bold mb-1.5">Master Password</label>
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 pointer-events-none" />
              <input
                type="password"
                required
                className="w-full pl-9 pr-3 py-2.5 bg-[#151D32] border border-slate-700 rounded-xl text-white outline-none focus:border-amber-400"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs rounded-xl shadow-lg transition flex items-center justify-center space-x-2 mt-4"
          >
            <span>{loading ? 'Authenticating...' : 'Enter Platform Console'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-500 flex justify-between items-center">
          <span className="flex items-center"><Sparkles className="w-3.5 h-3.5 mr-1 text-amber-400" /> Demo Account:</span>
          <span className="font-mono text-amber-400 font-bold">superadmin@cyphrdrive.io</span>
        </div>
      </div>
    </div>
  );
};