import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, 
  RefreshCw, 
  Car, 
  X, 
  CheckCircle2, 
  Upload, 
  Edit3, 
  Trash2, 
  Search, 
  Filter, 
  Image as ImageIcon,
  Loader2
} from 'lucide-react';
import { apiRequest } from '../lib/api';

export interface MasterModel {
  id: string;
  make: string;
  model: string;
  category: string;
  transmission: string;
  fuelType: string;
  power: string;
  cylinders: number;
  doorCount: string;
  seats: number;
  studioPhotoUrl: string;
  suggestedDailyRate: number;
  isActive: boolean;
  createdAt: string;
}

export const MasterCatalogView: React.FC<{ token: string }> = ({ token }) => {
  const [models, setModels] = useState<MasterModel[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingModelId, setEditingModelId] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form State
  const initialForm = {
    make: 'Peugeot',
    model: '208',
    category: 'Compact',
    transmission: 'Manual gearbox',
    fuelType: 'Petrol',
    power: '74 kW (100 hp)',
    cylinders: 3,
    doorCount: '4/5',
    seats: 5,
    studioPhotoUrl: 'http://localhost:3000/assets/vehicles/suzuki-baleno.png',
    suggestedDailyRate: 110.00,
  };
  const [form, setForm] = useState(initialForm);

  const fetchCatalog = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ models: MasterModel[] }>('/super/catalog/models', {}, token);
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

  // 1. HARD DRIVE IMAGE UPLOAD HANDLER
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.includes('image')) {
      alert('Please upload a valid image file (PNG, JPG, WebP).');
      return;
    }

    setUploadingImage(true);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64Data = reader.result as string;

        // Upload to backend asset server
        const res = await apiRequest<{ url: string }>(
          '/super/catalog/upload-cutout',
          {
            method: 'POST',
            body: JSON.stringify({
              fileName: file.name,
              fileBase64: base64Data,
              make: form.make,
              model: form.model,
            }),
          },
          token
        );

        setForm((prev) => ({ ...prev, studioPhotoUrl: res.url }));
      } catch (err: any) {
        alert(`Cutout upload failed: ${err.message}`);
      } finally {
        setUploadingImage(false);
      }
    };

    reader.readAsDataURL(file);
  };

  // 2. OPEN EDIT MODAL
  const handleEdit = (model: MasterModel) => {
    setEditingModelId(model.id);
    setForm({
      make: model.make,
      model: model.model,
      category: model.category,
      transmission: model.transmission,
      fuelType: model.fuelType,
      power: model.power,
      cylinders: model.cylinders,
      doorCount: model.doorCount,
      seats: model.seats,
      studioPhotoUrl: model.studioPhotoUrl,
      suggestedDailyRate: model.suggestedDailyRate,
    });
    setIsModalOpen(true);
  };

  // 3. DELETE MODEL
  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete ${name} from the master catalog?`)) return;

    try {
      await apiRequest(`/super/catalog/models/${id}`, { method: 'DELETE' }, token);
      fetchCatalog();
    } catch (err: any) {
      alert(`Deletion failed: ${err.message}`);
    }
  };

  // 4. SUBMIT FORM (CREATE OR UPDATE)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (editingModelId) {
        // UPDATE
        await apiRequest(
          `/super/catalog/models/${editingModelId}`,
          { method: 'PUT', body: JSON.stringify(form) },
          token
        );
      } else {
        // CREATE
        await apiRequest(
          '/super/catalog/models',
          { method: 'POST', body: JSON.stringify(form) },
          token
        );
      }

      setIsModalOpen(false);
      setEditingModelId(null);
      setForm(initialForm);
      fetchCatalog();
    } catch (err: any) {
      alert(`Operation failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  // Filtered Models
  const filteredModels = models.filter((m) => {
    const matchesSearch =
      m.make.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.model.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'ALL' || m.category.toUpperCase().includes(categoryFilter);
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6 font-sans">
      {/* 1. Header with Search, Filter & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">Master Vehicle Catalog</h1>
          <p className="text-xs text-slate-400 mt-1">
            Global OEM models, specifications, and verified studio cutouts shared across all agencies
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={fetchCatalog}
            className="p-2 bg-[#151D32] hover:bg-slate-800 text-slate-300 rounded-xl border border-slate-700 transition"
            title="Refresh Catalog"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => {
              setEditingModelId(null);
              setForm(initialForm);
              setIsModalOpen(true);
            }}
            className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs rounded-xl shadow-lg transition flex items-center"
          >
            <Plus className="w-4 h-4 mr-1.5" /> Add Master Model
          </button>
        </div>
      </div>

      {/* 2. Filter & Search Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#0D1322] border border-slate-800 p-4 rounded-2xl text-xs">
        <div className="flex items-center space-x-3">
          <div className="flex items-center bg-[#151D32] border border-slate-700 rounded-xl px-3 py-1.5 w-72">
            <Search className="w-4 h-4 text-slate-400 mr-2" />
            <input
              type="text"
              placeholder="Search make or model..."
              className="bg-transparent text-white outline-none w-full placeholder:text-slate-500"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex items-center space-x-1 bg-[#151D32] p-1 rounded-xl border border-slate-700 font-bold text-slate-400">
            {['ALL', 'COMPACT', 'SUV', 'SEDAN'].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 rounded-lg transition ${
                  categoryFilter === cat ? 'bg-amber-500 text-slate-950 font-black' : 'hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <span className="font-mono text-slate-400 font-bold">
          {filteredModels.length} <span className="font-normal text-slate-500">vetted models</span>
        </span>
      </div>

      {/* 3. Models Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredModels.map((m) => (
          <div
            key={m.id}
            className="bg-[#0D1322] border border-slate-800 rounded-3xl p-6 space-y-4 hover:border-slate-700 transition flex flex-col justify-between group shadow-xl"
          >
            <div>
              {/* Header */}
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-base font-extrabold text-white tracking-tight">{m.make} {m.model}</h3>
                  <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider">{m.category}</span>
                </div>
                <span className="font-mono text-sm font-black text-white">{m.suggestedDailyRate} TND/d</span>
              </div>

              {/* Studio Cutout Render on Dark Canvas */}
              <div className="h-36 flex items-center justify-center p-3 my-2 bg-gradient-to-b from-[#151D32] to-[#0D1322] rounded-2xl border border-slate-800/80">
                <img
                  src={m.studioPhotoUrl}
                  alt={m.model}
                  className="max-h-28 object-contain transition-transform group-hover:scale-105 duration-300"
                  onError={(e) => {
                    // Fallback placeholder if broken
                    (e.target as HTMLImageElement).src = 'http://localhost:3000/assets/vehicles/suzuki-baleno.png';
                  }}
                />
              </div>

              {/* Tech Specs Summary */}
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400 pt-2 border-t border-slate-800/80 font-medium">
                <span>⚙️ {m.transmission}</span>
                <span>⛽ {m.fuelType}</span>
                <span>⚡ {m.power}</span>
                <span>👥 {m.seats} Seats</span>
              </div>
            </div>

            {/* Card Action Controls (Edit & Delete) */}
            <div className="pt-3 border-t border-slate-800 flex justify-end space-x-2">
              <button
                onClick={() => handleEdit(m)}
                className="px-3 py-1.5 bg-[#151D32] hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg border border-slate-700 flex items-center transition"
              >
                <Edit3 className="w-3.5 h-3.5 mr-1 text-blue-400" /> Edit
              </button>

              <button
                onClick={() => handleDelete(m.id, `${m.make} ${m.model}`)}
                className="px-3 py-1.5 bg-red-950/40 hover:bg-red-900/60 text-red-400 text-xs font-bold rounded-lg border border-red-800/60 flex items-center transition"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* 4. CREATE / EDIT MODEL MODAL WITH HARD DRIVE FILE UPLOAD */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0D1322] border border-slate-800 rounded-3xl max-w-xl w-full p-8 space-y-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h2 className="text-lg font-black text-white">
                {editingModelId ? 'Edit Master Model & Specs' : 'Add New OEM Master Vehicle Model'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Make & Model */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Make / Brand *</label>
                  <input
                    required
                    placeholder="e.g. Kia, Peugeot"
                    className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                    value={form.make}
                    onChange={(e) => setForm({ ...form, make: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Model Name *</label>
                  <input
                    required
                    placeholder="e.g. 208, Sportage"
                    className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                    value={form.model}
                    onChange={(e) => setForm({ ...form, model: e.target.value })}
                  />
                </div>
              </div>

              {/* Category, Transmission, Fuel */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Category</label>
                  <select
                    className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-white"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    <option value="Compact">Compact</option>
                    <option value="SUV">SUV</option>
                    <option value="Sedan">Sedan</option>
                    <option value="Electric Sedan">Electric</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Transmission</label>
                  <select
                    className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-white"
                    value={form.transmission}
                    onChange={(e) => setForm({ ...form, transmission: e.target.value })}
                  >
                    <option value="Manual gearbox">Manual</option>
                    <option value="Automatic">Automatic</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Fuel Type</label>
                  <select
                    className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-white"
                    value={form.fuelType}
                    onChange={(e) => setForm({ ...form, fuelType: e.target.value })}
                  >
                    <option value="Petrol">Petrol</option>
                    <option value="Diesel">Diesel</option>
                    <option value="Electric">Electric</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>
              </div>

              {/* Power, Seats, Suggested Rate */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Power Output</label>
                  <input
                    placeholder="e.g. 74 kW (100 hp)"
                    className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-white"
                    value={form.power}
                    onChange={(e) => setForm({ ...form, power: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Seats Count</label>
                  <input
                    type="number"
                    className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-white"
                    value={form.seats}
                    onChange={(e) => setForm({ ...form, seats: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Suggested Rate (TND)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="w-full bg-[#151D32] border border-slate-700 rounded-xl p-2.5 text-amber-400 font-mono font-bold"
                    value={form.suggestedDailyRate}
                    onChange={(e) => setForm({ ...form, suggestedDailyRate: Number(e.target.value) })}
                  />
                </div>
              </div>

              {/* DIRECT HARD DRIVE CUTOUT UPLOAD BOX */}
              <div className="p-4 bg-[#151D32] border border-slate-700 rounded-2xl space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-slate-300 font-bold flex items-center">
                    <ImageIcon className="w-4 h-4 mr-1.5 text-amber-400" />
                    Model Studio Cutout (Transparent / White PNG)
                  </label>
                  {uploadingImage && (
                    <span className="text-amber-400 font-bold text-[10px] flex items-center">
                      <Loader2 className="w-3 h-3 mr-1 animate-spin" /> Uploading to server...
                    </span>
                  )}
                </div>

                {/* Live Preview Box */}
                <div className="flex items-center space-x-4">
                  <div className="w-36 h-24 bg-[#0D1322] border border-slate-700 rounded-xl p-2 flex items-center justify-center">
                    {form.studioPhotoUrl ? (
                      <img src={form.studioPhotoUrl} alt="Preview" className="max-h-20 object-contain" />
                    ) : (
                      <Car className="w-8 h-8 text-slate-600" />
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/webp,image/jpeg"
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl border border-slate-600 font-bold flex items-center transition"
                    >
                      <Upload className="w-3.5 h-3.5 mr-1.5" /> Select from Hard Drive
                    </button>
                    <p className="text-[10px] text-slate-400">
                      Upload transparent PNG or 3/4 angle studio asset. Max 10MB.
                    </p>
                  </div>
                </div>

                {/* Direct URL Fallback input */}
                <div>
                  <span className="text-[10px] text-slate-500 block mb-1">Asset URL:</span>
                  <input
                    required
                    className="w-full bg-[#0D1322] border border-slate-800 rounded-lg p-2 text-slate-400 font-mono text-[10px] truncate"
                    value={form.studioPhotoUrl}
                    onChange={(e) => setForm({ ...form, studioPhotoUrl: e.target.value })}
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end space-x-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploadingImage}
                  className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl shadow-lg transition disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editingModelId ? 'Update Master Model' : 'Save to Master Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};