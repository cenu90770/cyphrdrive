import React, { useState } from 'react';
import { 
  Building2, 
  MapPin, 
  X, 
  ArrowRight,
  Loader2, 
  AlertCircle 
} from 'lucide-react';
import { FleetVehicle } from '@cyphrdrive/contracts';
import { apiRequest } from '../lib/api';

interface ReassignModalProps {
  vehicle: FleetVehicle;
  branches: Array<{ id: string; name: string; code: string; city: string; capacity: number }>;
  adminToken: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const ReassignBranchModal: React.FC<ReassignModalProps> = ({
  vehicle,
  branches,
  adminToken,
  onClose,
  onSuccess,
}) => {
  const [selectedBranchId, setSelectedBranchId] = useState<string>(
    vehicle.branchId || (branches.length > 0 ? branches[0].id : '')
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentBranchName = vehicle.branchName || 'Main Hub';
  const targetBranch = branches.find((b) => b.id === selectedBranchId);

  const handleReassign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedBranchId === vehicle.branchId) {
      onClose();
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await apiRequest(
        `/admin/fleet/vehicles/${vehicle.id}/branch`,
        {
          method: 'PUT',
          body: JSON.stringify({ branchId: selectedBranchId }),
        },
        adminToken
      );

      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to reassign vehicle location.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 font-sans">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-6 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex justify-between items-start border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center border border-purple-100">
              <Building2 className="w-5 h-5 stroke-[2]" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">Change Vehicle Location</h2>
              <p className="text-xs text-slate-400">Transfer vehicle to another agency branch hub</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border-l-4 border-red-500 rounded text-red-700 text-xs font-semibold flex items-center">
            <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Vehicle Card Summary */}
        <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex items-center space-x-4">
          <img
            src={vehicle.image || 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=600&q=80'}
            alt={vehicle.model}
            className="w-16 h-11 object-contain"
          />
          <div>
            <h3 className="font-extrabold text-xs text-slate-900 leading-tight">
              {vehicle.brand} {vehicle.model}
            </h3>
            <p className="text-[11px] font-mono text-blue-700 font-bold mt-0.5">
              {vehicle.ref} • {vehicle.licensePlate}
            </p>
          </div>
        </div>

        <form onSubmit={handleReassign} className="space-y-4 text-xs">
          {/* Current Location */}
          <div>
            <label className="text-slate-400 block font-medium mb-1">Current Branch Location</label>
            <div className="p-2.5 bg-slate-100 border border-slate-200 rounded-xl text-slate-700 font-bold flex items-center">
              <MapPin className="w-4 h-4 mr-2 text-slate-400" />
              <span>{currentBranchName}</span>
            </div>
          </div>

          {/* New Location Selector */}
          <div>
            <label className="text-slate-700 block font-bold mb-1">Select New Target Branch Hub *</label>
            <select
              className="w-full border border-slate-300 rounded-xl p-2.5 bg-white font-bold text-slate-900 focus:ring-2 focus:ring-blue-600 outline-none"
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  📍 {b.name} ({b.city}) • Max {b.capacity} Bays
                </option>
              ))}
            </select>
          </div>

          {/* Transfer Notice */}
          <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl text-[11px] text-blue-800 leading-relaxed">
            Transferring this vehicle will immediately update its location on the <strong>Live GPS Map</strong> and default all new reservations to <strong>{targetBranch?.name}</strong>.
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 border rounded-xl font-bold text-slate-600 hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg transition flex items-center space-x-1.5"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-1" />
                  <span>Transferring...</span>
                </>
              ) : (
                <>
                  <span>Confirm Location Transfer</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};