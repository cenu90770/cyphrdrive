import React, { useState } from 'react';
import { 
  Activity, 
  Building2, 
  Car, 
  LogOut, 
  ShieldCheck, 
  ShieldAlert
} from 'lucide-react';
import { SuperAdminLogin } from './components/SuperAdminLogin';
import { GlobalPulseView } from './components/GlobalPulseView';
import { AgencyTenantsView } from './components/AgencyTenantsView';
import { MasterCatalogView } from './components/MasterCatalogView';
import { AuditLogsView } from './components/AuditLogsView';

const STORAGE_KEY = 'cyphrdrive_super_token';

export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(STORAGE_KEY));
  const [activeTab, setActiveTab] = useState<'pulse' | 'agencies' | 'catalog' | 'audit'>('pulse');

  const handleLogin = (jwt: string) => {
    localStorage.setItem(STORAGE_KEY, jwt);
    setToken(jwt);
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setToken(null);
  };

  if (!token) {
    return <SuperAdminLogin onLoginSuccess={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-[#070A12] text-slate-100 flex font-sans">
      {/* Left Sidebar */}
      <aside className="w-64 bg-[#0D1322] border-r border-slate-800 flex flex-col justify-between p-6 h-screen sticky top-0 select-none">
        <div className="space-y-8">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-amber-500 text-slate-950 rounded-xl flex items-center justify-center font-black">
              <ShieldCheck className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <span className="font-black text-sm tracking-tight text-white block">CyphrDrive®</span>
              <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider">Super Admin</span>
            </div>
          </div>

          <nav className="space-y-1 text-xs font-bold text-slate-400">
            <button
              onClick={() => setActiveTab('pulse')}
              className={`w-full p-3 rounded-xl flex items-center space-x-3 transition ${
                activeTab === 'pulse' ? 'bg-[#151D32] text-amber-400 border border-slate-700' : 'hover:bg-slate-800/40 hover:text-white'
              }`}
            >
              <Activity className="w-4 h-4" />
              <span>Global Pulse</span>
            </button>

            <button
              onClick={() => setActiveTab('agencies')}
              className={`w-full p-3 rounded-xl flex items-center space-x-3 transition ${
                activeTab === 'agencies' ? 'bg-[#151D32] text-amber-400 border border-slate-700' : 'hover:bg-slate-800/40 hover:text-white'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Agency Tenants</span>
            </button>

            <button
              onClick={() => setActiveTab('catalog')}
              className={`w-full p-3 rounded-xl flex items-center space-x-3 transition ${
                activeTab === 'catalog' ? 'bg-[#151D32] text-amber-400 border border-slate-700' : 'hover:bg-slate-800/40 hover:text-white'
              }`}
            >
              <Car className="w-4 h-4" />
              <span>Master Catalog</span>
            </button>
            
            <button
              onClick={() => setActiveTab('audit')}
              className={`w-full p-3 rounded-xl flex items-center space-x-3 transition ${
                activeTab === 'audit' ? 'bg-[#151D32] text-amber-400 border border-slate-700' : 'hover:bg-slate-800/40 hover:text-white'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Audit Trail & Security</span>
            </button>
          </nav>
        </div>

        {/* Footer */}
        <div className="pt-6 border-t border-slate-800 space-y-3">
          <div className="text-xs">
            <p className="font-bold text-white">Alexander Vance</p>
            <p className="text-[10px] text-amber-400 font-mono">superadmin@cyphrdrive.io</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full py-2 bg-slate-800 hover:bg-red-950/60 text-slate-400 hover:text-red-400 border border-slate-700 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
      
      {/* Main Content Area */}
      <main className="flex-1 p-10 max-w-7xl">
        {activeTab === 'pulse' && <GlobalPulseView token={token} />}
        {activeTab === 'agencies' && <AgencyTenantsView token={token} />}
        {activeTab === 'catalog' && <MasterCatalogView token={token} />}
        {activeTab === 'audit' && <AuditLogsView token={token} />}
      </main>
    </div>
  );
}