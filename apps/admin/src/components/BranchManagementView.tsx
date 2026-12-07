import React, { useState, useEffect, useCallback } from 'react';
import { 
  Building2, 
  MapPin, 
  Phone, 
  Mail, 
  Plus, 
  Users, 
  Car, 
  CheckCircle2, 
  X, 
  RefreshCw, 
  SlidersHorizontal, 
  Clock, 
  Layers 
} from 'lucide-react';
import { apiRequest } from '../lib/api';

export interface BranchData {
  id: string;
  name: string;
  code: string;
  address: string;
  city: string;
  country: string;
  phone: string;
  email: string;
  capacity: number;
  status: 'ACTIVE' | 'INACTIVE';
  total_vehicles: number;
  available_vehicles: number;
  booked_vehicles: number;
  assigned_staff: number;
  utilizationPercent: number;
  latitude: number;
  longitude: number;
  operatingHours?: any;
}

// Helper: Derives uppercase clean code in real-time from name & city
function deriveCodePreview(name: string, city: string): string {
  if (!name.trim()) return '';
  const keywords = name
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter((w) => !['hub', 'branch', 'office', 'station', 'the'].includes(w.toLowerCase()));

  if (keywords.length >= 2) {
    return `${keywords[0]}-${keywords[1]}`.toUpperCase().slice(0, 16);
  } else if (keywords.length === 1) {
    return city 
      ? `${city.replace(/[^a-zA-Z0-9]/g, '')}-${keywords[0]}`.toUpperCase().slice(0, 16)
      : keywords[0].toUpperCase().slice(0, 16);
  }
  return 'BRANCH-01';
}

export const BranchManagementView: React.FC<{ adminToken: string }> = ({ adminToken }) => {
  const [branches, setBranches] = useState<BranchData[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  // New Branch Form State
  const [form, setForm] = useState({
    name: '',
    code: '',
    address: '',
    city: 'Tunis',
    phone: '+216 71 ',
    email: '',
    capacity: 20,
    latitude: 36.8520,
    longitude: 10.2280,
  });

  const fetchBranches = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ branches: BranchData[] }>(
        '/admin/branches/network',
        {},
        adminToken
      );
      setBranches(data.branches);
    } catch (err: any) {
      console.error('Failed to load branches:', err.message);
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    fetchBranches();
  }, [fetchBranches]);

  const handleNameChange = (name: string) => {
    const autoCode = deriveCodePreview(name, form.city);
    setForm((prev) => ({
      ...prev,
      name,
      code: autoCode,
    }));
  };

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest(
        '/admin/branches',
        {
          method: 'POST',
          body: JSON.stringify(form),
        },
        adminToken
      );

      setIsModalOpen(false);
      setForm({
        name: '',
        code: '',
        address: '',
        city: 'Tunis',
        phone: '+216 71 ',
        email: '',
        capacity: 50,
        latitude: 36.8520,
        longitude: 10.2280,
      });
      fetchBranches();
    } catch (err: any) {
      alert(`Failed to create branch: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  // Compute Network Metrics
  const totalNetworkCapacity = branches.reduce((acc, b) => acc + b.capacity, 0);
  const totalNetworkVehicles = branches.reduce((acc, b) => acc + b.total_vehicles, 0);
  const networkAllocation = totalNetworkCapacity > 0 ? Math.round((totalNetworkVehicles / totalNetworkCapacity) * 100) : 0;

  return (
    <div className="space-y-8">
      {/* 1. Header with Role Badge & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-black text-slate-900">Branch Management</h1>
            <span className="px-2.5 py-0.5 bg-purple-100 text-purple-800 text-[10px] font-black rounded-md uppercase tracking-wider">
              Agency Manager Exclusive
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5 font-medium">
            Configure agency hub network, allocate parking capacity, and manage regional fleet distribution
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={fetchBranches}
            className="p-2 border border-slate-200 bg-white rounded-xl hover:bg-slate-50 text-slate-600 shadow-sm transition"
            title="Refresh network"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl flex items-center transition shadow-lg shadow-purple-500/20"
          >
            <Plus className="w-4 h-4 mr-1.5" /> Create New Branch
          </button>
        </div>
      </div>

      {/* 2. Top Network Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Agency Hubs</span>
            <p className="text-3xl font-black text-slate-900 mt-2">{branches.length} <span className="text-xs font-normal text-slate-400">locations</span></p>
          </div>
          <div className="p-3 bg-purple-50 text-purple-600 rounded-2xl">
            <Building2 className="w-6 h-6 stroke-[1.8]" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Network Bay Capacity</span>
            <p className="text-3xl font-black text-slate-900 mt-2">{totalNetworkCapacity} <span className="text-xs font-normal text-slate-400">total slots</span></p>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
            <Layers className="w-6 h-6 stroke-[1.8]" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Fleet Allocation Rate</span>
            <p className="text-3xl font-black text-slate-900 mt-2">{networkAllocation}% <span className="text-xs font-normal text-slate-400">allocated</span></p>
          </div>
          <div className="p-3 bg-teal-50 text-teal-600 rounded-2xl">
            <Car className="w-6 h-6 stroke-[1.8]" />
          </div>
        </div>
      </div>

      {/* 3. Branch Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {branches.map((b) => (
          <div key={b.id} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5 hover:shadow-md transition">
            
            {/* Branch Header */}
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-base font-black text-slate-900">{b.name}</h3>
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-mono text-[10px] font-bold rounded">
                    {b.code}
                  </span>
                </div>
                <p className="text-xs text-slate-400 flex items-center mt-1">
                  <MapPin className="w-3.5 h-3.5 mr-1 text-slate-400 flex-shrink-0" />
                  {b.address}, {b.city}
                </p>
              </div>

              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                b.status === 'ACTIVE' ? 'bg-teal-500 text-white' : 'bg-slate-200 text-slate-600'
              }`}>
                {b.status}
              </span>
            </div>

            {/* Capacity Meter */}
            <div className="space-y-1.5 p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-slate-600">Parking Capacity Allocation</span>
                <span className="text-slate-900 font-mono">
                  {b.total_vehicles} / {b.capacity} Bays ({b.utilizationPercent}%)
                </span>
              </div>
              <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden">
                <div
                  style={{ width: `${Math.min(100, b.utilizationPercent)}%` }}
                  className={`h-full rounded-full transition-all duration-500 ${
                    b.utilizationPercent > 80 ? 'bg-orange-500' : 'bg-blue-600'
                  }`}
                />
              </div>
              <div className="flex justify-between text-[11px] text-slate-400 pt-1">
                <span>{b.available_vehicles} Ready for Rent</span>
                <span>{b.capacity - b.total_vehicles} Bays Open</span>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50/60 rounded-xl border border-slate-100 flex items-center space-x-2.5">
                <Phone className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <span className="font-mono text-slate-700 truncate">{b.phone}</span>
              </div>
              <div className="p-3 bg-slate-50/60 rounded-xl border border-slate-100 flex items-center space-x-2.5">
                <Mail className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <span className="text-slate-700 truncate">{b.email}</span>
              </div>
            </div>

            {/* Footer / Controls */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold">
              <span className="text-slate-400 flex items-center">
                <Users className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                {b.assigned_staff || 1} Fleet Administrators
              </span>

              <div className="flex space-x-2">
                <button
                  onClick={() => alert(`Managing Staff for ${b.name}`)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] transition"
                >
                  Manage Staff
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 4. Create Branch Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-slate-100 space-y-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b pb-3">
              <h2 className="text-lg font-black text-slate-900">Add Agency Branch Hub</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBranch} className="space-y-4 text-xs">
              {/* Branch Location */}
              <div>
                <label className="block text-slate-600 font-bold mb-1">City & Coordinates Preset</label>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    required
                    placeholder="Street Address"
                    className="col-span-2 border rounded-xl p-2.5 bg-slate-50 font-medium"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                  {/* City Preset with Auto-Geocoding */}
                  <select
                    className="border rounded-xl p-2.5 bg-white font-medium"
                    value={form.city}
                    onChange={(e) => {
                      const city = e.target.value;
                      const presets: Record<string, { lat: number; lon: number }> = {
                        Tunis: { lat: 36.8520, lon: 10.2280 },
                        Sousse: { lat: 35.8920, lon: 10.5982 },
                        Djerba: { lat: 33.8075, lon: 10.9925 },
                        Sfax: { lat: 34.7406, lon: 10.7603 },
                        Monastir: { lat: 35.7643, lon: 10.8113 },
                      };
                      const coords = presets[city] || presets.Tunis;
                      setForm({
                        ...form,
                        city,
                        latitude: coords.lat,
                        longitude: coords.lon,
                      });
                    }}
                  >
                    <option value="Tunis">Tunis</option>
                    <option value="Sousse">Sousse</option>
                    <option value="Djerba">Djerba</option>
                    <option value="Sfax">Sfax</option>
                    <option value="Monastir">Monastir</option>
                  </select>
                </div>
              </div>

              {/* Branch Name */}
              <div>
                <label className="block text-slate-600 font-bold mb-1">Branch Name</label>
                <input
                  required
                  placeholder="e.g. Tunis-Airport Hub"
                  className="w-full border rounded-xl p-2.5 bg-white font-medium focus:ring-2 focus:ring-purple-600 outline-none transition"
                  value={form.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Platform-Generated Branch Code (Read-Only) */}
                <div>
                  <label className="block text-slate-600 font-bold mb-1 flex items-center justify-between">
                    <span>Branch Code</span>
                    <span className="text-[9px] text-purple-700 bg-purple-100 font-extrabold px-1.5 py-0.2 rounded uppercase">
                      Auto-Generated
                    </span>
                  </label>
                  <div className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 font-mono font-bold text-slate-900 select-all flex items-center justify-between">
                    <span className={form.code ? 'text-purple-700 font-black' : 'text-slate-400 font-normal text-xs'}>
                      {form.code || 'Derived from name'}
                    </span>
                  </div>
                </div>

                {/* Branch Capacity */}
                <div>
                  <label className="block text-slate-600 font-bold mb-1">Capacity</label>
                  <input
                    required
                    type="number"
                    min="1"
                    className="w-full border rounded-xl p-2.5 bg-white font-bold"
                    value={form.capacity}
                    onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-bold mb-1">Hotline Phone</label>
                  <input
                    required
                    className="w-full border rounded-xl p-2.5 bg-slate-50 font-mono font-medium"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-bold mb-1">Email</label>
                  <input
                    required
                    type="email"
                    placeholder="branch@cyphrdrive.io"
                    className="w-full border rounded-xl p-2.5 bg-slate-50 font-medium"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 border rounded-xl font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-lg transition"
                >
                  {saving ? 'Creating Hub...' : 'Create Branch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};