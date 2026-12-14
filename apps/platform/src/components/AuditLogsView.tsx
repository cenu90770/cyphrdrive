import React, { useState, useEffect, useCallback } from 'react';
import { 
  ShieldCheck, 
  Search, 
  RefreshCw, 
  Download, 
  FileCode, 
  User, 
  Layers, 
  Clock, 
  X, 
  AlertTriangle,
  CheckCircle2,
  Lock
} from 'lucide-react';
import { apiRequest } from '../lib/api';

export interface AuditRecord {
  id: string;
  actorId?: string;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  ipAddress: string;
  changes: any;
  recordedAt: string;
}

export const AuditLogsView: React.FC<{ token: string }> = ({ token }) => {
  const [logs, setLogs] = useState<AuditRecord[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [category, setCategory] = useState<string>('ALL');

  // Modal payload inspection state
  const [inspectedLog, setInspectedLog] = useState<AuditRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const data = await apiRequest<{ logs: AuditRecord[]; totalCount: number }>(
        `/super/audit-logs?category=${category}&search=${encodeURIComponent(search)}`,
        {},
        token
      );
      setLogs(data.logs || []);
      setTotalCount(data.totalCount || 0);
    } catch (err: any) {
      setErrorMessage(`Failed to load audit logs: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, [token, category, search]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleExportCsv = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['Timestamp,Actor Name,Actor Email,Role,Action,Resource Type,Resource ID,IP Address']
        .concat(
          logs.map(
            (l) =>
              `"${l.recordedAt}","${l.actorName}","${l.actorEmail}","${l.actorRole}","${l.action}","${l.resourceType}","${l.resourceId}","${l.ipAddress}"`
          )
        )
        .join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `cyphrdrive_audit_ledger_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getActionBadge = (action: string) => {
    if (action.includes('CRITICAL') || action.includes('ALERT')) {
      return <span className="px-2 py-0.5 rounded text-[10px] font-black bg-rose-950 text-rose-400 border border-rose-800">CRITICAL</span>;
    }
    if (action.includes('BOOKING')) {
      return <span className="px-2 py-0.5 rounded text-[10px] font-black bg-blue-950 text-blue-400 border border-blue-800">BOOKING</span>;
    }
    if (action.includes('VEHICLE')) {
      return <span className="px-2 py-0.5 rounded text-[10px] font-black bg-teal-950 text-teal-400 border border-teal-800">FLEET</span>;
    }
    if (action.includes('TENANT') || action.includes('BRANCH')) {
      return <span className="px-2 py-0.5 rounded text-[10px] font-black bg-purple-950 text-purple-400 border border-purple-800">TENANT</span>;
    }
    return <span className="px-2 py-0.5 rounded text-[10px] font-black bg-slate-800 text-slate-300">{action}</span>;
  };

  return (
    <div className="space-y-6 font-sans">
      {/* 1. Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-black text-white tracking-tight">Audit Trail & Security Logs</h1>
            <span className="px-2 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-black rounded-md uppercase tracking-wider flex items-center">
              <Lock className="w-3 h-3 mr-1" /> NFR-7.1 Compliant
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Immutable fiscal ledger tracking administrative actions, security anomalies, and configuration overrides
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={fetchLogs}
            className="p-2 bg-[#151D32] hover:bg-slate-800 text-slate-300 rounded-xl border border-slate-700 transition"
            title="Refresh logs"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleExportCsv}
            className="px-4 py-2 bg-[#151D32] hover:bg-slate-800 text-slate-200 border border-slate-700 font-bold text-xs rounded-xl flex items-center transition shadow-sm"
          >
            <Download className="w-4 h-4 mr-1.5 text-slate-400" /> Export CSV Ledger
          </button>
        </div>
      </div>

      {/* 2. Filter & Search Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#0D1322] border border-slate-800 p-4 rounded-2xl text-xs">
        <div className="flex items-center space-x-3">
          {/* Search Box */}
          <div className="flex items-center bg-[#151D32] border border-slate-700 rounded-xl px-3 py-1.5 w-72">
            <Search className="w-4 h-4 text-slate-400 mr-2 flex-shrink-0" />
            <input
              type="text"
              placeholder="Search action, actor, IP, UUID..."
              className="bg-transparent text-white outline-none w-full placeholder:text-slate-500"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Category Filters */}
          <div className="flex items-center space-x-1 bg-[#151D32] p-1 rounded-xl border border-slate-700 font-bold text-slate-400 text-[11px]">
            {['ALL', 'BOOKING', 'VEHICLE', 'TENANT', 'CRITICAL'].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1 rounded-lg transition ${
                  category === cat ? 'bg-amber-500 text-slate-950 font-black' : 'hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <span className="font-mono text-slate-400 font-bold">
          {logs.length} <span className="font-normal text-slate-500">of {totalCount} records</span>
        </span>
      </div>
      
      {errorMessage && (
        <div className="p-4 bg-red-950/60 border border-red-800 rounded-2xl text-red-300 text-xs flex items-center">
          <AlertTriangle className="w-4 h-4 mr-2 text-red-400 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 3. Audit Logs Table */}
      <div className="bg-[#0D1322] border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-[#151D32] text-slate-400 font-semibold uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Timestamp</th>
                <th className="py-3.5 px-3">Actor</th>
                <th className="py-3.5 px-3">Action</th>
                <th className="py-3.5 px-3">Target Resource</th>
                <th className="py-3.5 px-3">Client IP</th>
                <th className="py-3.5 px-4 text-right">Payload Diff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500 font-medium">
                    {loading ? 'Retrieving immutable audit records...' : 'No audit records match the selected filters.'}
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-400">
                      {new Date(log.recordedAt).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3">
                      <p className="font-bold text-white leading-tight">
                        {log.actorName && log.actorName.trim().length > 0
                          ? log.actorName
                          : log.actorRole === 'TELEMATICS_SYSTEM'
                          ? 'Telematics IoT Gateway'
                          : 'Platform System'}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                        {log.actorEmail} • <span className="text-amber-400 font-semibold">{log.actorRole}</span>
                      </p>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="space-y-1">
                        <p className="font-bold text-slate-200 font-mono text-[11px]">{log.action}</p>
                        {getActionBadge(log.action)}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <p className="font-semibold text-slate-300 uppercase text-[10px] tracking-wider">{log.resourceType}</p>
                      <p className="text-[10px] font-mono text-slate-500 truncate max-w-[140px]">{log.resourceId}</p>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-slate-400 text-[11px]">
                      {log.ipAddress}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => setInspectedLog(log)}
                        className="px-3 py-1.5 bg-[#151D32] hover:bg-slate-800 text-blue-400 hover:text-blue-300 font-bold text-xs rounded-lg border border-slate-700 transition inline-flex items-center"
                      >
                        <FileCode className="w-3.5 h-3.5 mr-1 text-blue-400" />
                        Inspect Diff
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. JSON PAYLOAD DIFF INSPECTION MODAL */}
      {inspectedLog && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0D1322] border border-slate-800 rounded-3xl max-w-2xl w-full p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="text-lg font-black text-white">{inspectedLog.action}</h2>
                  <span className="text-xs font-mono text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                    {inspectedLog.resourceType}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Actor: <strong className="text-white">{inspectedLog.actorName}</strong> ({inspectedLog.actorEmail}) • IP: {inspectedLog.ipAddress}
                </p>
              </div>

              <button onClick={() => setInspectedLog(null)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Structured JSON Payload Display */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Recorded JSONB Mutation Diff:
              </span>
              <div className="p-4 bg-[#070A12] border border-slate-800 rounded-2xl overflow-x-auto text-emerald-400 font-mono text-xs leading-relaxed max-h-80">
                <pre>{JSON.stringify(inspectedLog.changes, null, 2)}</pre>
              </div>
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-slate-800 text-xs text-slate-500">
              <span className="font-mono">Log UUID: {inspectedLog.id}</span>
              <button
                onClick={() => setInspectedLog(null)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};