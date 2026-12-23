import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Filter, LayoutGrid, List, RefreshCw, Trash2 } from 'lucide-react';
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
import { EmptyFleetModal } from './components/EmptyFleetModal';
import { ReassignBranchModal } from './components/ReassignBranchModal';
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
  const [isBookingWizardOpen, setIsBookingWizardOpen] = useState<boolean>(false);
  const [isOnboarding, setIsOnboarding] = useState<boolean>(false);
  const [showFilterBar, setShowFilterBar] = useState<boolean>(true);
  const [isEmptyFleetModalOpen, setIsEmptyFleetModalOpen] = useState<boolean>(false);

const [reassigningVehicle, setReassigningVehicle] = useState<FleetVehicle | null>(null);
const [agencyBranches, setAgencyBranches] = useState<any[]>([]);

// Fetch agency branches
useEffect(() => {
  async function loadBranches() {
    if (!adminToken) return;
    try {
      const data = await apiRequest<{ branches: any[] }>('/admin/fleet/branches', {}, adminToken);
      setAgencyBranches(data.branches || []);
    } catch (e) {}
  }
  loadBranches();
}, [adminToken]);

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
        category: v.category || 'Compact',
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
        branchId: v.branch_id,       // <-- Map assigned branch ID
        branchName: v.branch_name,   // <-- Map assigned branch Name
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
    if (isBookingWizardOpen) return ['Booking', 'New Booking'];
    if (activeTab === 'booking') return ['Booking', 'Overview'];
    if (activeTab === 'dashboard') return ['Dashboard'];
    {/* VIEW: VEHICLE DETAILS */}
    {activeTab === 'fleet' && selectedVehicle && !isOnboarding && !isBookingWizardOpen && (
      <VehicleDetailsView 
        vehicle={selectedVehicle} 
        onBack={() => setSelectedVehicle(null)}
        onReassignClick={() => setReassigningVehicle(selectedVehicle)}
      />
      )}
    return [activeTab.charAt(0).toUpperCase() + activeTab.slice(1)];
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
          // 1. Reset all modal/subview/wizard states when navigating away
          setIsBookingWizardOpen(false);
          setIsOnboarding(false);
          setSelectedVehicle(null);
          setBookingVehicle(null);

          // 2. Role guard for branch management
          if (tab === 'branches' && currentUser?.role !== 'AGENCY_MANAGER' && currentUser?.role !== 'SUPER_ADMIN') {
            setActiveTab('dashboard');
            return;
          }

          setActiveTab(tab);
        }} 
      />

      {/* 2. Main Workspace Layout */}
      <div className="flex-1 flex flex-col min-w-0">
        <AdminHeader 
          breadcrumbs={getBreadcrumbs()} 
          adminToken={adminToken}
          user={currentUser}
          onNavigateToBooking={() => {
            setIsBookingWizardOpen(false);
            setIsOnboarding(false);
            setSelectedVehicle(null);
            setBookingVehicle(null);
            setActiveTab('booking');
          }}
          onNavigateToTracking={() => {
            setIsBookingWizardOpen(false);
            setIsOnboarding(false);
            setSelectedVehicle(null);
            setBookingVehicle(null);
            setActiveTab('tracking');
          }}
          onNavigateToSettings={() => {
            setIsBookingWizardOpen(false);
            setIsOnboarding(false);
            setSelectedVehicle(null);
            setBookingVehicle(null);
            setActiveTab('settings');
          }}
          onLogout={handleLogout}
        />
        
        <main className="p-8 ml-16 flex-1">
          {errorMessage && (
            <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm font-medium rounded">
              {errorMessage}
            </div>
          )}

          {/* =========================================================================
              1. PRIORITY SUBVIEWS (Exclusive Overlays: Wizard, Onboarding, Details)
              ========================================================================= */}
          {isBookingWizardOpen ? (
            /* WIZARD RENDERS COMPLETELY ALONE */
            <AdminBookingWizard
              initialVehicle={bookingVehicle}
              availableVehicles={vehicles}
              adminToken={adminToken!}
              onCancel={() => {
                setIsBookingWizardOpen(false);
                setBookingVehicle(null);
              }}
              onBookingCompleted={() => {
                setIsBookingWizardOpen(false);
                setBookingVehicle(null);
                fetchFleetVehicles();
              }}
            />
          ) : isOnboarding ? (
            /* VEHICLE ONBOARDING RENDERS ALONE */
            <VehicleOnboardingWizard
              adminToken={adminToken!}
              onCancel={() => setIsOnboarding(false)}
              onSuccess={() => {
                setIsOnboarding(false);
                fetchFleetVehicles();
              }}
            />
          ) : selectedVehicle && activeTab === 'fleet' ? (
            /* VEHICLE DETAILS VIEW RENDERS ALONE */
            <VehicleDetailsView 
              vehicle={selectedVehicle} 
              onBack={() => setSelectedVehicle(null)} 
            />
          ) : (
            /* =========================================================================
                2. MAIN NAVIGATION TABS (Only shown when no subview/wizard is open)
                ========================================================================= */
            <>
              {/* TAB: DASHBOARD */}
              {activeTab === 'dashboard' && (
                <DashboardOverview
                  adminToken={adminToken!}
                  onNavigateToFleet={() => {
                    setActiveTab('fleet');
                    setSelectedVehicle(null);
                    setIsOnboarding(false);
                  }}
                  onNavigateToBookings={() => {
                    setActiveTab('booking');
                    setIsBookingWizardOpen(false);
                    setBookingVehicle(null);
                  }}
                  onNavigateToTracking={() => {
                    setActiveTab('tracking');
                  }}
                  onNewBookingClick={() => {
                    setBookingVehicle(null);
                    setIsBookingWizardOpen(true);
                  }}
                />
              )}

              {/* TAB: FLEET OVERVIEW */}
              {activeTab === 'fleet' && (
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
                      
                      {/* Empty Pool Button (Visible only when vehicles exist) */}
                      {vehicles.length > 0 && (
                        <button 
                          onClick={() => setIsEmptyFleetModalOpen(true)}
                          className="px-3 py-2 border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs rounded-xl flex items-center transition shadow-sm"
                          title="Empty the fleet pool for this agency"
                        >
                          <Trash2 className="w-4 h-4 mr-1.5" /> Empty Pool
                        </button>
                      )}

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

                  {/* Fleet Grid or Table */}
                  {vehicles.length === 0 ? (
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
                    <FleetEmptyState
                      type="filter_empty"
                      adminToken={adminToken!}
                      onOnboardClick={() => setIsOnboarding(true)}
                      onResetFilters={() => setStatusFilter('all')}
                    />
                  ) : viewMode === 'table' ? (
                    <FleetTable vehicles={filteredVehicles} onSelectVehicle={setSelectedVehicle} onReassignVehicle={(v) => setReassigningVehicle(v)} />
                  ) : (
                    <FleetGrid 
                      vehicles={filteredVehicles} 
                      onSelectVehicle={setSelectedVehicle}
                      onBookVehicle={(v) => {
                        setBookingVehicle(v);
                        setIsBookingWizardOpen(true);
                      }}
                    />
                  )}
                  
                  {/* Empty Fleet Safety Modal */}
                  {isEmptyFleetModalOpen && (
                    <EmptyFleetModal
                      vehicleCount={vehicles.length}
                      adminToken={adminToken!}
                      onClose={() => setIsEmptyFleetModalOpen(false)}
                      onSuccess={() => {
                        setIsEmptyFleetModalOpen(false);
                        fetchFleetVehicles();
                      }}
                      />
                    )}
                </div>
              )}

              {/* TAB: BOOKINGS MANAGEMENT (TABLE RENDERS ALONE) */}
              {activeTab === 'booking' && (
                <BookingManagement
                  adminToken={adminToken!}
                  onNewBookingClick={() => {
                    setBookingVehicle(null);
                    setIsBookingWizardOpen(true);
                  }}
                />
              )}

              {/* TAB: CAR TRACKING (LEAFLET LIVE MAP) */}
              {activeTab === 'tracking' && (
                <CarTrackingMap adminToken={adminToken!} />
              )}

              {/* TAB: ANALYTICS & REPORTS */}
              {activeTab === 'analytics' && (
                <AnalyticsReports adminToken={adminToken!} />
              )}

              {/* TAB: BRANCH MANAGEMENT (AGENCY MANAGERS ONLY) */}
              {activeTab === 'branches' && (currentUser?.role === 'AGENCY_MANAGER' || currentUser?.role === 'SUPER_ADMIN') && (
                <BranchManagementView adminToken={adminToken!} />
              )}

              {/* TAB: SETTINGS & CONFIGURATION */}
              {activeTab === 'settings' && (
                <BranchSettingsView adminToken={adminToken!} />
              )}

              {/* Location Transfer Modal */}
              {reassigningVehicle && (
                <ReassignBranchModal
                  vehicle={reassigningVehicle}
                  branches={agencyBranches}
                  adminToken={adminToken!}
                  onClose={() => setReassigningVehicle(null)}
                  onSuccess={() => {
                    setReassigningVehicle(null);
                    fetchFleetVehicles();
                  }}
                />
                )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}