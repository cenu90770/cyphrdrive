import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Car, 
  DollarSign, 
  TrendingUp, 
  ShieldCheck, 
  CheckCircle2, 
  RefreshCw, 
  Activity 
} from 'lucide-react';
import { apiRequest } from '../lib/api';

export const GlobalPulseView: React.FC<{ token: string }> = ({ token }) => {
  const [metrics, setMetrics] = useState({
    totalAgencies: 2,
    activeAgencies: 2,
    globalFleetSize: 20,
    globalActiveRentals: 12,
    globalMonthlyRevenue: '59,997.00 TND',
    platformCommissionMRR: '2,099.90 TND',
  });
  const [loading, setLoading] = useState(false);

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<any>('/super/metrics/global', {}, token);
      setMetrics(data);
    } catch (e) {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">Platform Global Pulse</h1>
          <p className="text-xs text-slate-400 mt-1">Cross-tenant infrastructure and monthly recurring commission revenue</p>
        </div>
        <button
          onClick={fetchMetrics}
          className="p-2 bg-[#151D32] hover:bg-slate-800 text-slate-300 rounded-xl border border-slate-700 transition"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-[#0D1322] border border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
            <span>Commission MRR</span>
            <div className="p-2 bg-amber-500/10 text-amber-400 rounded-xl">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-amber-400">{metrics.platformCommissionMRR}</div>
          <p className="text-xs text-slate-400">Net platform fee earnings</p>
        </div>

        <div className="bg-[#0D1322] border border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
            <span>Subscribed Agencies</span>
            <div className="p-2 bg-blue-500/10 text-blue-400 rounded-xl">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-white">{metrics.totalAgencies}</div>
          <p className="text-xs text-emerald-400 font-semibold">{metrics.activeAgencies} Active Commercial Tenants</p>
        </div>

        <div className="bg-[#0D1322] border border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
            <span>Total Managed Fleet</span>
            <div className="p-2 bg-teal-500/10 text-teal-400 rounded-xl">
              <Car className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-white">{metrics.globalFleetSize} <span className="text-sm font-normal text-slate-400">cars</span></div>
          <p className="text-xs text-slate-400">Across all tenant branches</p>
        </div>

        <div className="bg-[#0D1322] border border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
            <span>Active on Road</span>
            <div className="p-2 bg-purple-500/10 text-purple-400 rounded-xl">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-emerald-400">{metrics.globalActiveRentals}</div>
          <p className="text-xs text-slate-400">Live active rentals globally</p>
        </div>
      </div>
    </div>
  );
};