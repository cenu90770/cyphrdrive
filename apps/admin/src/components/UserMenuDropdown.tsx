import React from 'react';
import { 
  User, 
  Building2, 
  ShieldCheck, 
  ExternalLink, 
  LogOut, 
  X, 
  ChevronRight 
} from 'lucide-react';

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  branchName: string;
  branchCode: string;
}

interface UserMenuProps {
  user: UserProfile;
  onClose: () => void;
  onNavigateToSettings: () => void;
  onLogout: () => void;
}

export const UserMenuDropdown: React.FC<UserMenuProps> = ({
  user,
  onClose,
  onNavigateToSettings,
  onLogout,
}) => {
  // Extract initials (e.g. "Marcus Lindner" -> "ML")
  const initials = user.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="absolute right-0 top-12 w-80 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden font-sans select-none animate-in fade-in slide-in-from-top-2 duration-150">
      {/* 1. User Profile Header */}
      <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-start justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-11 h-11 rounded-xl bg-slate-900 text-white font-black text-sm flex items-center justify-center shadow-md">
            {initials}
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <h3 className="font-extrabold text-sm text-slate-900 leading-tight">{user.name}</h3>
              <span className="px-1.5 py-0.5 bg-blue-100 text-blue-700 text-[9px] font-black rounded uppercase">
                {user.role === 'FLEET_ADMIN' ? 'Fleet Admin' : user.role}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[170px]">{user.email}</p>
          </div>
        </div>

        <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 2. Active Branch Badge */}
      <div className="px-4 py-2.5 bg-teal-50/60 border-b border-teal-100 flex items-center justify-between text-xs">
        <span className="text-teal-800 font-semibold flex items-center">
          <Building2 className="w-3.5 h-3.5 mr-1.5 text-teal-600" />
          {user.branchCode}
        </span>
        <span className="text-[10px] text-teal-600 font-mono font-bold truncate max-w-[140px]">
          {user.branchName}
        </span>
      </div>

      {/* 3. Menu Navigation List */}
      <div className="p-2 space-y-1 text-xs font-semibold text-slate-700">
        <button
          onClick={() => {
            onClose();
            onNavigateToSettings();
          }}
          className="w-full p-2.5 rounded-xl hover:bg-slate-100 flex items-center justify-between transition text-left"
        >
          <span className="flex items-center">
            <User className="w-4 h-4 mr-2.5 text-slate-400" />
            My Profile & Details
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        </button>

        <button
          onClick={() => {
            onClose();
            onNavigateToSettings();
          }}
          className="w-full p-2.5 rounded-xl hover:bg-slate-100 flex items-center justify-between transition text-left"
        >
          <span className="flex items-center">
            <ShieldCheck className="w-4 h-4 mr-2.5 text-slate-400" />
            Security & 2FA Settings
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        </button>

        <a
          href="http://localhost:5173"
          target="_blank"
          rel="noreferrer"
          className="w-full p-2.5 rounded-xl hover:bg-slate-100 flex items-center justify-between transition text-left text-blue-600"
        >
          <span className="flex items-center font-bold">
            <ExternalLink className="w-4 h-4 mr-2.5" />
            Customer Storefront (5-Step)
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-blue-400" />
        </a>
      </div>

      {/* 4. Logout / Session Reset */}
      <div className="p-2 border-t border-slate-100">
        <button
          onClick={onLogout}
          className="w-full p-2.5 rounded-xl text-red-600 hover:bg-red-50 flex items-center space-x-2.5 transition text-xs font-bold text-left"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
};