import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Filter, LayoutGrid, List, RefreshCw } from 'lucide-react';
import { AdminSidebar, NavTab } from './components/AdminSidebar';
import { AdminHeader } from './components/AdminHeader';
import { FleetTable } from './components/FleetTable';
import { FleetGrid } from './components/FleetGrid';
import { VehicleDetailsView } from './components/VehicleDetailsView';
import { VehicleOnboardingWizard } from './components/VehicleOnboardingWizard';
import { AdminBookingWizard } from './components/AdminBookingWizard';
import { BookingManagement } from './components/BookingManagement';
import { CarTrackingMap } from './components/CarTrackingMap';
import { DashboardOverview } from './components/DashboardOverview';
import { AnalyticsReports } from './components/AnalyticsReports';
import { BranchSettingsView } from './components/BranchSettingsView';
import { LoginPage } from './components/LoginPage';
import { FleetVehicle } from '@cyphrdrive/contracts';
import { FleetEmptyState } from './components/FleetEmptyState';
import { BranchManagementView } from './components/BranchManagementView';
import { AgencyRegisterPage } from './components/AgencyRegisterPage';
import { apiRequest } from './lib/api';

const TOKEN_STORAGE_KEY = 'cyphrdrive_admin_token';
const USER_STORAGE_KEY = 'cyphrdrive_admin_user';

export default function App() {
  // Session State (persisted in localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(() => {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  });

  const [currentUser, setCurrentUser] = useState<any>(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      // Guard against "[object] [object]" or any empty values
      if (!saved || saved == '[object] [object]' || saved === 'undefined') {
        localStorage.removeItem(USER_STORAGE_KEY);
        return null;
      }
      return JSON.parse(saved);
    } catch(e) {
      // Auto-heal by removing corrupt localStorge key
      localStorage.removeItem(USER_STORAGE_KEY);
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('grid');
  const [selectedVehicle, setSelectedVehicle] = useState<FleetVehicle | null>(null);
  const [bookingVehicle, setBookingVehicle] = useState<FleetVehicle | null>(null);
  const [isOnboarding, setIsOnboarding] = useState<boolean>(false);
  const [showFilterBar, setShowFilterBar] = useState<boolean>(true);

  // Live Data States
  const [vehicles, setVehicles] = useState<FleetVehicle[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters state
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('20.07.2026');
  const [dateTo, setDateTo] = useState('28.07.2026');

  // Agency sign-up state
  const [authView, setAuthView] = useState<'login' | 'register'>('login');

  // Handle successful login
  const handleLoginSuccess = (token: string, user: any) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    if (user) {
      localStorage.setItem(USER_STORAGE_KEY, typeof user === 'string' ? user: JSON.stringify(user));
    }
    setAdminToken(token);
    setCurrentUser(user);
    setActiveTab('dashboard');
  };

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setAdminToken(null);
    setCurrentUser(null);
    setSelectedVehicle(null);
    setBookingVehicle(null);
  };

  // Fetch live fleet data
  const fetchFleetVehicles = useCallback(async () => {
    if (!adminToken) return;
    setLoading(true);
    setErrorMessage(null);

    try {
      const data = await apiRequest<{ count: number; vehicles: any[] }>(
        '/admin/fleet/vehicles',
        {},
        adminToken
      );

      const mappedVehicles: FleetVehicle[] = data.vehicles.map((v, index) => ({
        id: v.id,
        displayId: v.specs?.displayId || v.id.replace(/-/g, '').slice(-6).toUpperCase(),
        ref: v.specs?.vehicleRef || `SB${String(index + 2).padStart(3, '0')}`,
        brand: v.brand,
        model: v.model,
        transmission: v.transmission,
        fuel: v.fuel,
        power: v.power,
        firstReg: v.specs?.firstReg || v.firstReg,
        mileage: v.specs?.mileage || v.mileage,
        nextMaint: v.specs?.nextMaint || v.specs?.nextMaintenance || '01.12.2027',
        status: (v.specs?.csvStatus || v.status) as any,
        ratePerDay: v.ratePerDay,
        image: v.image || undefined,
        licensePlate: v.license_plate,
        specs: v.specs,
        leasing: v.specs?.leasing,
        insurance: v.specs?.insurance,
      }));

      setVehicles(mappedVehicles);
    } catch (err: any) {
      if (err.message.includes('token') || err.message.includes('denied')) {
        handleLogout();
      } else {
        setErrorMessage(`Failed to load fleet: ${err.message}`);
      }
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    if (adminToken) {
      fetchFleetVehicles();
    }
  }, [adminToken, fetchFleetVehicles]);

  const filteredVehicles = vehicles.filter((v) => {
    if (statusFilter === 'all') return true;
    return v.status.toLowerCase() === statusFilter.toLowerCase();
  });

  const getBreadcrumbs = () => {
    if (activeTab === 'settings') return ['Settings', 'Branch Configuration'];
    if (activeTab === 'analytics') return ['Analytics', 'Overview'];
    if (activeTab === 'tracking') return ['Car Tracking'];
    if (bookingVehicle) return ['Booking', 'New Booking'];
    if (activeTab === 'booking') return ['Booking', 'Overview'];
    if (activeTab === 'dashboard') return ['Dashboard'];
    if (activeTab === 'branches') return ['Branch Management', 'Agency Network'];
    if (activeTab === 'fleet') {
      if (isOnboarding) return ['Fleet', 'New Item'];
      if (selectedVehicle) return ['Fleet', 'Vehicle Details'];
      return ['Fleet', 'Overview'];
    }
    const tabLabel = String(activeTab);
    return [tabLabel.charAt(0).toUpperCase() + tabLabel.slice(1)];
  };

// 1. IF NOT LOGGED IN: Render Login or Agency Registration Page
  if (!adminToken) {
    if (authView === 'register') {
      return (
        <AgencyRegisterPage
          onNavigateToLogin={() => setAuthView('login')}
          onRegisterSuccess={handleLoginSuccess}
        />
      );
    }
    return (
      <LoginPage 
        onLoginSuccess={handleLoginSuccess} 
        onNavigateToRegister={() => setAuthView('register')}
      />
    );
  }

  // 2. IF LOGGED IN: Render Full Fleet Admin Workspace
  return (
    <div className="min-h-screen bg-slate-50 flex">
{/* 1. Left Sidebar Navigation */}
      <AdminSidebar 
        activeTab={activeTab} 
        userRole={currentUser?.role}
        onSelectTab={(tab) => {
          // Guard against unauthorized branch access
          if (tab === 'branches' && currentUser?.role !== 'AGENCY_MANAGER' && currentUser?.role !== 'SUPER_ADMIN') {
            setActiveTab('dashboard');
            return;
          }
          setActiveTab(tab);
          setSelectedVehicle(null);
          setIsOnboarding(false);
          setBookingVehicle(null);
        }} 
      />

      {/* 2. Main Workspace Layout */}
      <div className="flex-1 flex flex-col min-w-0">
        <AdminHeader 
          breadcrumbs={getBreadcrumbs()} 
          adminToken={adminToken}
          user={currentUser}
          onNavigateToBooking={() => setActiveTab('booking')}
          onNavigateToTracking={() => setActiveTab('tracking')}
          onNavigateToSettings={() => setActiveTab('settings')}
          onLogout={handleLogout}
        />

        <main className="p-8 ml-16 flex-1">
          {errorMessage && (
            <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm font-medium rounded">
              {errorMessage}
            </div>
          )}

          {/* VIEW: DASHBOARD OVERVIEW */}
          {activeTab === 'dashboard' && (
            <DashboardOverview
              adminToken={adminToken}
              onNavigateToFleet={() => {
                setActiveTab('fleet');
                setSelectedVehicle(null);
                setIsOnboarding(false);
              }}
              onNavigateToBookings={() => {
                setActiveTab('booking');
                setBookingVehicle(null);
              }}
              onNavigateToTracking={() => {
                setActiveTab('tracking');
              }}
              onNewBookingClick={() => {
                const car = vehicles.find((v) => v.status === 'available') || vehicles[0];
                setBookingVehicle(car);
              }}
            />
          )}
          
          {/* VIEW: AGENCY MANAGER BRANCH MANAGEMENT (EXCLUSIVELY ROLE-GATED) */}
          {activeTab === 'branches' && (currentUser?.role === 'AGENCY_MANAGER' || currentUser?.role === 'SUPER_ADMIN') && adminToken && (
            <BranchManagementView adminToken={adminToken} />
          )}
          
          {/* VIEW: FLEET OVERVIEW */}
          {activeTab === 'fleet' && !selectedVehicle && !isOnboarding && !bookingVehicle && (
            <div className="space-y-6">
              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center space-x-3">
                  <button 
                    onClick={() => setIsOnboarding(true)}
                    className="px-4 py-2 border-2 border-blue-600 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl flex items-center transition shadow-sm"
                  >
                    <Plus className="w-4 h-4 mr-1.5" /> Add Item
                  </button>

                  {/* Filter Toolbar (Subtly dimmed when 0 total vehicles) */}
                  {showFilterBar && (
                    <div className={`flex items-center space-x-2 transition-opacity ${vehicles.length === 0 ? 'opacity-40 pointer-events-none' : ''}`}>
                      <select 
                        value={statusFilter}
                        disabled={vehicles.length === 0}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="border border-slate-200 bg-white px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700"
                      >
                        <option value="all">all</option>
                        <option value="available">available</option>
                        <option value="booked">booked</option>
                        <option value="picked-up">picked-up</option>
                        <option value="service">service</option>
                        <option value="issue">issue</option>
                      </select>

                      <input type="text" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="border border-slate-200 bg-white px-3 py-1.5 rounded-lg text-xs font-mono text-slate-700 w-28 text-center" />
                      <input type="text" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="border border-slate-200 bg-white px-3 py-1.5 rounded-lg text-xs font-mono text-slate-700 w-28 text-center" />
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-3">
                  <button onClick={fetchFleetVehicles} className="p-2 border border-slate-200 rounded-lg hover:bg-slate-100 text-slate-600">
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  </button>
                  <button onClick={() => setShowFilterBar(!showFilterBar)} className="p-2 border border-slate-200 rounded-lg hover:bg-slate-100 text-slate-600">
                    <Filter className="w-4 h-4" />
                  </button>

                  {/* View Mode Toggle */}
                  <div className="flex border border-slate-200 rounded-lg overflow-hidden bg-white">
                    <button onClick={() => setViewMode('table')} className={`p-2 transition ${viewMode === 'table' ? 'bg-slate-200 text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}>
                      <List className="w-4 h-4" />
                    </button>
                    <button onClick={() => setViewMode('grid')} className={`p-2 transition ${viewMode === 'grid' ? 'bg-slate-200 text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}>
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                  </div>

                  <span className="text-2xl font-black text-slate-900">
                    {filteredVehicles.length} <span className="text-sm font-normal text-slate-400">/50</span>
                  </span>
                </div>
              </div>

              {/* RENDER LOGIC: Empty vs Filtered vs Loaded */}
              {vehicles.length === 0 ? (
                // 1. Total Pool is 0: Show Empty Hero or Interactive Bay Slots
                viewMode === 'table' ? (
                  <FleetEmptyState
                    type="empty_pool"
                    adminToken={adminToken!}
                    onOnboardClick={() => setIsOnboarding(true)}
                    onImportComplete={() => fetchFleetVehicles()}
                  />
                ) : (
                  <FleetGrid 
                    vehicles={[]} 
                    onSelectVehicle={() => {}}
                    onAssignSlotClick={() => setIsOnboarding(true)}
                  />
                )
              ) : filteredVehicles.length === 0 ? (
                // 2. Filters yielded 0 results: Show Reset Filters Card
                <FleetEmptyState
                  type="filter_empty"
                  adminToken={adminToken!}
                  onOnboardClick={() => setIsOnboarding(true)}
                  onResetFilters={() => setStatusFilter('all')}
                />
              ) : viewMode === 'table' ? (
                // 3. Normal Table View
                <FleetTable vehicles={filteredVehicles} onSelectVehicle={setSelectedVehicle} />
              ) : (
                // 4. Normal Grid View
                <FleetGrid 
                  vehicles={filteredVehicles} 
                  onSelectVehicle={setSelectedVehicle}
                  onBookVehicle={(v) => setBookingVehicle(v)}
                />
              )}
            </div>
          )}

          {/* VIEW: BOOKINGS MANAGEMENT */}
          {activeTab === 'booking' && !bookingVehicle && (
            <BookingManagement
              adminToken={adminToken}
              onNewBookingClick={() => {
                const car = vehicles.find((v) => v.status === 'available') || vehicles[0];
                setBookingVehicle(car);
              }}
            />
          )}

          {/* VIEW: 4-STEP BOOKING WIZARD */}
          {bookingVehicle && (
            <AdminBookingWizard
              vehicle={bookingVehicle}
              adminToken={adminToken}
              onCancel={() => setBookingVehicle(null)}
              onBookingCompleted={() => {
                setBookingVehicle(null);
                setActiveTab('booking');
                fetchFleetVehicles();
              }}
            />
          )}

          {/* VIEW: ONBOARDING WIZARD */}
          {activeTab === 'fleet' && isOnboarding && (
            <VehicleOnboardingWizard
              adminToken={adminToken}
              onCancel={() => setIsOnboarding(false)}
              onSuccess={() => {
                setIsOnboarding(false);
                fetchFleetVehicles();
              }}
            />
          )}

          {/* VIEW: VEHICLE DETAILS */}
          {activeTab === 'fleet' && selectedVehicle && !isOnboarding && !bookingVehicle && (
            <VehicleDetailsView 
              vehicle={selectedVehicle} 
              onBack={() => setSelectedVehicle(null)} 
            />
          )}

          {/* VIEW: CAR TRACKING (LEAFLET LIVE MAP) */}
          {activeTab === 'tracking' && (
            <CarTrackingMap adminToken={adminToken} />
          )}

          {/* VIEW: ANALYTICS & REPORTS */}
          {activeTab === 'analytics' && (
            <AnalyticsReports adminToken={adminToken} />
          )}

          {/* VIEW: SETTINGS & BRANCH CONFIGURATION */}
          {activeTab === 'settings' && (
            <BranchSettingsView adminToken={adminToken} />
          )}
        </main>
      </div>
    </div>
  );
}