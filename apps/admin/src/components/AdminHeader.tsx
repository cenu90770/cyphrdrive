import React, { useState, useEffect, useRef } from 'react';
import { Bell, User, ChevronRight } from 'lucide-react';
import { NotificationsDropdown, AppNotification } from './NotificationsDropdown';
import { UserMenuDropdown, UserProfile } from './UserMenuDropdown';
import { apiRequest } from '../lib/api';

interface HeaderProps {
  breadcrumbs: string[];
  adminToken?: string | null;
  user?: any;
  onNavigateToBooking?: () => void;
  onNavigateToTracking?: () => void;
  onNavigateToSettings?: () => void;
  onLogout?: () => void;
}

export const AdminHeader: React.FC<HeaderProps> = ({
  breadcrumbs,
  adminToken,
  user,
  onNavigateToBooking,
  onNavigateToTracking,
  onNavigateToSettings,
  onLogout,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
  const [userMenuOpen, setUserMenuOpen] = useState<boolean>(false);
  const [hoveredBtn, setHoveredBtn] = useState<'notifications' | 'user' | null>(null);

  const [unreadCount, setUnreadCount] = useState<number>(4);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  
  // Default User State matching Wireframe Page 5 & Database Seed
  // const [userProfile] = useState<UserProfile>({
  //   name: 'Marcus Lindner',
  //   email: 'fleet.admin@cyphrdrive.io',
  //   role: 'FLEET_ADMIN',
  //   branchName: 'Tunis-Carthage Airport Hub',
  //   branchCode: 'TUN-AIRPORT',
  // });
  const activeUserProfile: UserProfile = {
    name: user ? `${user.firstName}${user.lastName}` : 'n.a.',
    email: user ? user.email : 'n.a.',
    role: user ? user.role : 'n.a.',
    branchName: user?.role === 'AGENCY_MANAGER' ? 'All Regional Hubs (Agency Network)' : 'n.a.',
    branchCode: user?.role === 'AGENCY_MANAGER' ? 'HQ-BRANCH' : 'n.a.',
  };

  const headerRef = useRef<HTMLDivElement>(null);

  // Fetch Live Notifications from Backend
  const fetchNotifications = async () => {
    if (!adminToken) return;
    try {
      const data = await apiRequest<{ unreadCount: number; notifications: AppNotification[] }>(
        '/admin/notifications',
        {},
        adminToken
      );

      if (data && Array.isArray(data.notifications)) {
        setNotifications(data.notifications);
        const computedCount = data.notifications.filter((n) => !n.read).length;
        setUnreadCount(typeof data.unreadCount === 'number' ? data.unreadCount : computedCount);
      }
    } catch (err: any) {
      console.warn('[AdminHeader] Notifications warning:', err.message);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5000);
    return () => clearInterval(interval);
  }, [adminToken]);

  // Click outside to close both dropdowns
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Notification read actions
  const handleMarkAsRead = async (id: string) => {
    try {
      await apiRequest(`/admin/notifications/${id}/read`, { method: 'PUT' }, adminToken || undefined);
    } catch (e) {}
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const handleMarkAllAsRead = async () => {
    try {
      await apiRequest('/admin/notifications/mark-all-read', { method: 'PUT' }, adminToken || undefined);
    } catch (e) {}
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const effectiveUnread = unreadCount > 0 ? unreadCount : notifications.filter((n) => !n.read).length;

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-30 ml-16">
      {/* Dynamic Breadcrumbs */}
      <div className="flex items-center text-sm font-semibold">
        {breadcrumbs.map((crumb, idx) => (
          <React.Fragment key={crumb}>
            {idx > 0 && <ChevronRight className="w-4 h-4 mx-2 text-slate-400" />}
            <span className={idx === breadcrumbs.length - 1 ? 'text-slate-900 font-bold text-lg' : 'text-slate-400'}>
              {crumb}
            </span>
          </React.Fragment>
        ))}
      </div>

      {/* Right Toolbar Controls */}
      <div className="flex items-center space-x-3 relative" ref={headerRef}>
        
        {/* 1. NOTIFICATIONS BELL */}
        <div 
          className="relative inline-flex items-center justify-center"
          onMouseEnter={() => setHoveredBtn('notifications')}
          onMouseLeave={() => setHoveredBtn(null)}
        >
          <button
            type="button"
            onClick={() => {
              setDropdownOpen(!dropdownOpen);
              setUserMenuOpen(false);
            }}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 hover:bg-slate-100 transition"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5 text-slate-700" />
          </button>

          {/* Red Counter Badge */}
          {effectiveUnread > 0 && (
            <span
              style={{ backgroundColor: '#dc2626', color: '#ffffff' }}
              className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white shadow-md z-30 pointer-events-none"
            >
              {effectiveUnread}
            </span>
          )}

          {/* Dark Hover Tooltip (Wireframe Page 6) */}
          {hoveredBtn === 'notifications' && !dropdownOpen && (
            <div className="absolute right-0 top-12 z-50 px-2.5 py-1 bg-slate-900 text-white text-xs font-semibold rounded-lg shadow-lg whitespace-nowrap animate-in fade-in duration-100">
              Notifications
            </div>
          )}

          {/* Notifications Drawer */}
          {dropdownOpen && (
            <NotificationsDropdown
              notifications={notifications}
              unreadCount={effectiveUnread}
              onMarkAsRead={handleMarkAsRead}
              onMarkAllAsRead={handleMarkAllAsRead}
              onClose={() => setDropdownOpen(false)}
              onNavigateToBooking={() => {
                setDropdownOpen(false);
                onNavigateToBooking?.();
              }}
              onNavigateToTracking={() => {
                setDropdownOpen(false);
                onNavigateToTracking?.();
              }}
            />
          )}
        </div>

        {/* 2. USER PROFILE MENU BUTTON */}
        <div 
          className="relative inline-flex items-center justify-center"
          onMouseEnter={() => setHoveredBtn('user')}
          onMouseLeave={() => setHoveredBtn(null)}
        >
          <button 
            type="button"
            onClick={() => {
              setUserMenuOpen(!userMenuOpen);
              setDropdownOpen(false);
            }}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 hover:bg-slate-100 transition"
            aria-label="User Menu"
          >
            <User className="w-5 h-5 text-slate-700" />
          </button>

          {/* Dark Hover Tooltip (Wireframe Page 5) */}
          {hoveredBtn === 'user' && !userMenuOpen && (
            <div className="absolute right-0 top-12 z-50 px-2.5 py-1 bg-slate-900 text-white text-xs font-semibold rounded-lg shadow-lg whitespace-nowrap animate-in fade-in duration-100">
              User Menu
            </div>
          )}

          {/* User Menu Dropdown */}
          {userMenuOpen && (
            <UserMenuDropdown
              user={activeUserProfile}
              onClose={() => setUserMenuOpen(false)}
              onNavigateToSettings={() => {
                setUserMenuOpen(false);
                onNavigateToSettings?.();
              }}
              onLogout={() => {
                setUserMenuOpen(false);
                onLogout?.();
              }}
            />
          )}

        </div>

      </div>
    </header>
  );
};