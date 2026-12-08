import React, { useState, useEffect } from 'react';
import { Plus, RefreshCw, Car, X, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../lib/api';

export const MasterCatalogView: React.FC<{ token: string }> = ({ token }) => {
  const [models, setModels] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [form, setForm] = useState({
    make: 'Peugeot',
    model: '208',
    category: 'Compact',
    transmission: 'Manual gearbox',
    fuelType: 'Petrol',
    power: '74 kW (100 hp)',
    cylinders: 3,
    doorCount: '4/5',
    seats: 5,
    studioPhotoUrl: 'http://localhost:3000/assets/vehicles/kia-picanto.png',
    suggestedDailyRate: 110.00,
  });

  const fetchCatalog = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ models: any[] }>('/super/catalog/models', {}, token);
      setModels(data.models);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, []);

  const handleCreateModel = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/super/catalog/models', { method: 'POST', body: JSON.stringify(form) }, token);
      setIsModalOpen(false);
      fetchCatalog();
    } catch (err: any) {
      alert(`Failed to add model: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">Master Vehicle Catalog</h1>
          <p className="text-xs text-slate-400 mt-1">Global OEM vehicle models and official studio photo cutouts</p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={fetchCatalog}
            className="p-2 bg-[#151D32] hover:bg-slate-800 text-slate-300 rounded-xl border border-slate-700 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs rounded-xl shadow-lg transition flex items-center"
          >
            <Plus className="w-4 h-4 mr-1.5" /> Add Master Model
          </button>
        </div>
      </div>

      {/* Models Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {models.map((m) => (
          <div key={m.id} className="bg-[#0D1322] border border-slate-800 rounded-3xl p-6 space-y-4 hover:border-slate-700 transition">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-base font-extrabold text-white">{m.make} {m.model}</h3>
                <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider">{m.category}</span>
              </div>
              <span className="font-mono text-sm font-black text-white">{m.suggestedDailyRate} TND</span>
            </div>

            <div className="h-32 flex items-center justify-center p-2 bg-[#151D32] rounded-2xl">
              <img src={m.studioPhotoUrl} alt={m.model} className="max-h-28 object-contain" />
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400 pt-1">
              <span>{m.transmission}</span>
              <span>{m.fuelType}</span>
              <span>{m.power}</span>
              <span>{m.seats} Seats</span>
            </div>
          </div>
        ))}
      </div>

      {/* Add Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0D1322] border border-slate-800 rounded-3xl max-w-lg w-full p-8 space-y-6 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h2 className="text-lg font-black text-white">Add Global Master Vehicle Model</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateModel} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Make / Brand</label>
                  <input
                    required
                    className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-white"
                    value={form.make}
                    onChange={(e) => setForm({ ...form, make: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Model Name</label>
                  <input
                    required
                    className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-white"
                    value={form.model}
                    onChange={(e) => setForm({ ...form, model: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Category</label>
                  <input
                    className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-white"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Transmission</label>
                  <input
                    className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-white"
                    value={form.transmission}
                    onChange={(e) => setForm({ ...form, transmission: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Fuel Type</label>
                  <input
                    className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-white"
                    value={form.fuelType}
                    onChange={(e) => setForm({ ...form, fuelType: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">Studio Cutout Asset URL</label>
                <input
                  required
                  className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-amber-400 font-mono text-[11px]"
                  value={form.studioPhotoUrl}
                  onChange={(e) => setForm({ ...form, studioPhotoUrl: e.target.value })}
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-800">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-slate-400 hover:text-white">
                  Cancel
                </button>
                <button type="submit" className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl">
                  Add to Master Catalog
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};