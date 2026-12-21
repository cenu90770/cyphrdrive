import React, { useState } from 'react';
import { 
  AlertTriangle, 
  Trash2, 
  X, 
  Loader2, 
  ShieldAlert 
} from 'lucide-react';
import { apiRequest } from '../lib/api';

interface EmptyModalProps {
  vehicleCount: number;
  adminToken: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const EmptyFleetModal: React.FC<EmptyModalProps> = ({
  vehicleCount,
  adminToken,
  onClose,
  onSuccess,
}) => {
  const [confirmText, setConfirmText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isConfirmed = confirmText.trim().toUpperCase() === 'EMPTY';

  const handleEmptyFleet = async () => {
    if (!isConfirmed) return;
    setLoading(true);
    setError(null);

    try {
      await apiRequest(
        '/admin/fleet/empty-pool',
        { method: 'DELETE' },
        adminToken
      );

      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to empty fleet pool.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 font-sans">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-6 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex justify-between items-start">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center border border-red-100">
              <AlertTriangle className="w-6 h-6 stroke-[2]" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">Empty Fleet Pool?</h2>
              <p className="text-xs text-slate-400">Irreversible Destructive Action</p>
            </div>
          </div>

          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Warning Body */}
        <div className="p-4 bg-red-50/70 border border-red-200 rounded-2xl space-y-2 text-xs text-red-900">
          <p className="font-bold">
            You are about to remove all <strong className="text-red-700 underline">{vehicleCount} vehicles</strong> assigned to your fleet pool.
          </p>
          <p className="text-[11px] text-red-700 leading-relaxed">
            This will permanently remove the vehicles and cancel any associated active reservations and inspection logs. This action cannot be undone.
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-100 text-red-800 text-xs font-semibold rounded-xl">
            {error}
          </div>
        )}

        {/* Two-Step Confirmation Guard */}
        <div className="space-y-2 text-xs">
          <label className="block text-slate-600 font-bold">
            Please type <span className="font-mono text-red-600 bg-red-50 px-1.5 py-0.5 rounded border border-red-200">EMPTY</span> to confirm:
          </label>
          <input
            type="text"
            placeholder="Type EMPTY"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            className="w-full border border-slate-300 rounded-xl p-2.5 font-mono font-bold text-center text-slate-900 outline-none focus:ring-2 focus:ring-red-500 uppercase"
            autoFocus
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end space-x-3 pt-2 border-t border-slate-100">
          <button
            onClick={onClose}
            className="px-5 py-2.5 border rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
          >
            Cancel
          </button>

          <button
            onClick={handleEmptyFleet}
            disabled={!isConfirmed || loading}
            className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-red-500/20 transition flex items-center space-x-2 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
                <span>Emptying Pool...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4 mr-1.5" />
                <span>Delete All Vehicles</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};