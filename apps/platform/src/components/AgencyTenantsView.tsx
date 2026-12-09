import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Plus, 
  ShieldAlert, 
  CheckCircle2, 
  X, 
  RefreshCw, 
  Power, 
  SlidersHorizontal 
} from 'lucide-react';
import { apiRequest } from '../lib/api';

// Helper: Derives uppercase tenant code in real-time from agency name
function deriveTenantCode(name: string): string {
  if (!name.trim()) return '';
  const filtered = name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter((w) => !['tunisia', 'tunisie', 'car', 'rental', 'rent', 'agency', 'sarl', 'sa', 'the', 'company', 'group'].includes(w));

  const brand = filtered.length > 0 ? filtered[0].toUpperCase().slice(0, 14) : 'AGENCY';
  return `${brand}-TN`;
}

export const AgencyTenantsView: React.FC<{ token: string }> = ({ token }) => {
  const [agencies, setAgencies] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // New Agency Form
  const [form, setForm] = useState({
    name: '',
    code: '',
    taxId: '',
    contactEmail: '',
    contactPhone: '',
    subscriptionPlan: 'GROWTH',
    maxVehicles: 50,
    platformCommissionPct: 3.50,
  });

  const fetchAgencies = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ agencies: any[] }>('/super/agencies', {}, token);
      setAgencies(data.agencies);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgencies();
  }, []);

  const handleCreateAgency = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/super/agencies', { method: 'POST', body: JSON.stringify(form) }, token);
      setIsModalOpen(false);
      setForm({
        name: '',
        code: '',
        taxId: '',
        contactEmail: '',
        contactPhone: '',
        subscriptionPlan: 'GROWTH',
        maxVehicles: 50,
        platformCommissionPct: 3.50,
      });
      fetchAgencies();
    } catch (err: any) {
      alert(`Onboarding failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };
  
  const handleNameChange = (name: string) => {
    const autoCode = deriveTenantCode(name);
    setForm((prev) => ({
      ...prev,
      name,
      code: autoCode,
    }));
  };

  const toggleAgencyStatus = async (agencyId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    if (!confirm(`Change agency subscription status to ${newStatus}?`)) return;

    try {
      await apiRequest(
        `/super/agencies/${agencyId}/subscription`,
        {
          method: 'PUT',
          body: JSON.stringify({ subscriptionStatus: newStatus }),
        },
        token
      );
      fetchAgencies();
    } catch (err: any) {
      alert(`Failed to update status: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">Agency Tenants & Subscriptions</h1>
          <p className="text-xs text-slate-400 mt-1">Manage subscribed rental companies, fleet quotas, and commission rates</p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={fetchAgencies}
            className="p-2 bg-[#151D32] hover:bg-slate-800 text-slate-300 rounded-xl border border-slate-700 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs rounded-xl shadow-lg transition flex items-center"
          >
            <Plus className="w-4 h-4 mr-1.5" /> Onboard Agency Tenant
          </button>
        </div>
      </div>

      {/* Agencies Table */}
      <div className="bg-[#0D1322] border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="bg-[#151D32] text-slate-400 font-semibold uppercase text-[10px] tracking-wider border-b border-slate-800">
            <tr>
              <th className="py-3.5 px-4">Agency</th>
              <th className="py-3.5 px-3">Tax ID</th>
              <th className="py-3.5 px-3">Plan</th>
              <th className="py-3.5 px-3">Fleet Capacity</th>
              <th className="py-3.5 px-3">Commission</th>
              <th className="py-3.5 px-3">Status</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {agencies.map((a) => (
              <tr key={a.id} className="hover:bg-slate-800/30 transition">
                <td className="py-3.5 px-4">
                  <p className="font-bold text-white text-sm">{a.name}</p>
                  <p className="text-[10px] font-mono text-slate-400">{a.code} • {a.contactEmail}</p>
                </td>
                <td className="py-3.5 px-3 font-mono text-slate-400">{a.taxId}</td>
                <td className="py-3.5 px-3">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-black tracking-wide ${
                    a.subscriptionPlan === 'ENTERPRISE' ? 'bg-purple-900/60 text-purple-300 border border-purple-700' :
                    'bg-blue-900/60 text-blue-300 border border-blue-700'
                  }`}>
                    {a.subscriptionPlan}
                  </span>
                </td>
                <td className="py-3.5 px-3 font-mono">
                  <strong className="text-white">{a.totalVehicles}</strong> / {a.maxVehicles} Cars
                </td>
                <td className="py-3.5 px-3 font-bold text-amber-400 font-mono">
                  {a.platformCommissionPct}%
                </td>
                <td className="py-3.5 px-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    a.subscriptionStatus === 'ACTIVE' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' :
                    'bg-red-950 text-red-400 border border-red-800'
                  }`}>
                    {a.subscriptionStatus}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right space-x-2">
                  <button
                    onClick={() => toggleAgencyStatus(a.id, a.subscriptionStatus)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${
                      a.subscriptionStatus === 'ACTIVE' 
                        ? 'bg-red-950/60 hover:bg-red-900 text-red-300 border border-red-800'
                        : 'bg-emerald-950/60 hover:bg-emerald-900 text-emerald-300 border border-emerald-800'
                    }`}
                  >
                    {a.subscriptionStatus === 'ACTIVE' ? 'Suspend' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Onboard Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0D1322] border border-slate-800 rounded-3xl max-w-lg w-full p-8 space-y-6 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h2 className="text-lg font-black text-white">Onboard New Agency Tenant</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAgency} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 font-bold mb-1">Company / Agency Name</label>
                <input
                  required
                  placeholder="e.g. Hertz Tunisia"
                  className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400 transition"
                  value={form.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Platform-Generated Tenant Code */}
                <div>
                  <label className="block text-slate-400 font-bold mb-1 flex items-center justify-between">
                    <span>Tenant Code</span>
                    <span className="text-[9px] text-amber-950 bg-amber-400 font-black px-1.5 py-0.2 rounded uppercase">
                      Auto-Generated
                    </span>
                  </label>
                  <div className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 font-mono font-black text-amber-400 select-all flex items-center justify-between">
                    <span className={form.code ? 'text-amber-400' : 'text-slate-600 font-normal text-xs'}>
                      {form.code || 'Derived from name'}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-400 font-bold mb-1">Tax ID / RNE</label>
                  <input
                    required
                    placeholder="MF-0123456/A"
                    className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                    value={form.taxId}
                    onChange={(e) => setForm({ ...form, taxId: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Email</label>
                  <input
                    required
                    type="email"
                    className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-white"
                    value={form.contactEmail}
                    onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Phone</label>
                  <input
                    required
                    className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-white"
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Plan</label>
                  <select
                    className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-white"
                    value={form.subscriptionPlan}
                    onChange={(e) => setForm({ ...form, subscriptionPlan: e.target.value })}
                  >
                    <option value="STARTER">Starter</option>
                    <option value="GROWTH">Growth</option>
                    <option value="ENTERPRISE">Enterprise</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Max Fleet</label>
                  <input
                    type="number"
                    className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-white"
                    value={form.maxVehicles}
                    onChange={(e) => setForm({ ...form, maxVehicles: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Fee %</label>
                  <input
                    type="number"
                    step="0.25"
                    className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-white"
                    value={form.platformCommissionPct}
                    onChange={(e) => setForm({ ...form, platformCommissionPct: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl"
                >
                  {submitting ? 'Onboarding...' : 'Onboard Agency'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};