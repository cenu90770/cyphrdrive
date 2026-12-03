import React, { useState } from 'react';
import { 
  Car, 
  Plus, 
  FileSpreadsheet, 
  RotateCcw, 
  Layers, 
  ArrowRight, 
  CheckCircle2, 
  Loader2 
} from 'lucide-react';
import { apiRequest } from '../lib/api';

interface EmptyStateProps {
  type: 'empty_pool' | 'filter_empty';
  adminToken: string;
  onOnboardClick: () => void;
  onResetFilters?: () => void;
  onImportComplete?: () => void;
}

export const FleetEmptyState: React.FC<EmptyStateProps> = ({
  type,
  adminToken,
  onOnboardClick,
  onResetFilters,
  onImportComplete,
}) => {
  const [importing, setImporting] = useState(false);

  const handleImportCsv = async () => {
    setImporting(true);
    try {
      await apiRequest('/admin/fleet/import-csv', { method: 'POST' }, adminToken);
      onImportComplete?.();
    } catch (err: any) {
      alert(`Import failed: ${err.message}`);
    } finally {
      setImporting(false);
    }
  };

  // CASE B: FILTER PRODUCED ZERO MATCHES
  if (type === 'filter_empty') {
    return (
      <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center shadow-sm space-y-4 max-w-xl mx-auto my-8">
        <div className="w-14 h-14 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-center mx-auto text-slate-400">
          <Car className="w-7 h-7 stroke-[1.5]" />
        </div>
        <div>
          <h3 className="text-base font-black text-slate-900">No Vehicles Match Your Criteria</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            There are no vehicles available matching your current status filter and rental date selection.
          </p>
        </div>
        <button
          onClick={onResetFilters}
          className="px-5 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs rounded-xl inline-flex items-center transition"
        >
          <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Reset Filters to "All"
        </button>
      </div>
    );
  }

  // CASE A: TRUE EMPTY STATE (0 VEHICLES IN BRANCH POOL)
  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center shadow-sm space-y-8 max-w-3xl mx-auto my-6">
      {/* Icon Badge */}
      <div className="relative inline-flex items-center justify-center">
        <div className="w-20 h-20 rounded-3xl bg-blue-50/70 border border-blue-100 flex items-center justify-center text-blue-600 shadow-inner">
          <Car className="w-10 h-10 stroke-[1.4]" />
        </div>
        <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-xl bg-teal-500 text-white flex items-center justify-center shadow-md">
          <Layers className="w-4 h-4" />
        </div>
      </div>

      {/* Hero Headline */}
      <div className="space-y-1.5 max-w-md mx-auto">
        <h2 className="text-2xl font-black text-slate-900 tracking-tight">
          Your Fleet Pool is Ready
        </h2>
        <p className="text-xs text-slate-500 font-medium leading-relaxed">
          There are currently no vehicles registered in this branch. All <strong className="text-slate-800">50 parking bays</strong> are available. Onboard your first car or import the fleet pool to get started.
        </p>
      </div>

      {/* Dual Primary Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
        <button
          onClick={onOnboardClick}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-blue-500/20 transition flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>Onboard First Vehicle</span>
        </button>

        <button
          onClick={handleImportCsv}
          disabled={importing}
          className="px-6 py-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-bold rounded-xl shadow-sm transition flex items-center space-x-2 disabled:opacity-50"
        >
          {importing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              <span>Importing 20 Vehicles...</span>
            </>
          ) : (
            <>
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Import Fleet CSV (20 Cars)</span>
            </>
          )}
        </button>
      </div>

      {/* Quick Visual Onboarding Guide */}
      <div className="pt-8 border-t border-slate-100">
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-4">
          Vehicle Onboarding Steps:
        </p>
        <div className="grid grid-cols-5 gap-2 text-[11px] font-semibold text-slate-600 max-w-xl mx-auto">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-col items-center">
            <span className="text-blue-600 font-mono font-bold mb-0.5">01</span>
            <span>Technical</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-col items-center">
            <span className="text-blue-600 font-mono font-bold mb-0.5">02</span>
            <span>Features</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-col items-center">
            <span className="text-blue-600 font-mono font-bold mb-0.5">03</span>
            <span>Leasing</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-col items-center">
            <span className="text-blue-600 font-mono font-bold mb-0.5">04</span>
            <span>Insurance</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-col items-center">
            <span className="text-blue-600 font-mono font-bold mb-0.5">05</span>
            <span>Rates</span>
          </div>
        </div>
      </div>
    </div>
  );
};