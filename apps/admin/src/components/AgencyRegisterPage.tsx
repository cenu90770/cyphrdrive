import React, { useState, useEffect, useRef } from 'react';
import { 
  Building2, 
  User, 
  MapPin, 
  CheckCircle2, 
  ArrowRight, 
  ArrowLeft, 
  Sparkles, 
  ShieldCheck, 
  AlertCircle, 
  Check,
  Search,
  Loader2,
  Navigation
} from 'lucide-react';
import { apiRequest } from '../lib/api';

interface RegisterPageProps {
  onNavigateToLogin: () => void;
  onRegisterSuccess: (token: string, user: any) => void;
}

interface AddressSuggestion {
  formattedAddress: string;
  street: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
}

export const AgencyRegisterPage: React.FC<RegisterPageProps> = ({
  onNavigateToLogin,
  onRegisterSuccess,
}) => {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Address Autocomplete States (Step 3)
  const [addressInput, setAddressInput] = useState('');
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);
  const [isAddressVerified, setIsAddressVerified] = useState(false);
  const [showAddressDropdown, setShowAddressDropdown] = useState(false);
  const addressContainerRef = useRef<HTMLDivElement>(null);

  // Form State
  const [formData, setFormData] = useState({
    agencyName: '',
    agencyCode: '',
    taxId: '',
    contactEmail: '',
    contactPhone: '+216 ',
    managerFirstName: '',
    managerLastName: '',
    managerEmail: '',
    managerPassword: '',
    confirmPassword: '',
    managerPhone: '+216 ',
    primaryBranchName: '',
    primaryBranchCity: 'Tunis',
    primaryBranchAddress: '',
    primaryBranchCapacity: 50,
    latitude: 36.8520,
    longitude: 10.2280,
    subscriptionPlan: 'GROWTH' as 'STARTER' | 'GROWTH' | 'ENTERPRISE',
  });


  // Debounced Real-World Address Lookup (Scoped by City Region)
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (addressInput.trim().length >= 2 && !isAddressVerified) {
        setIsSearchingAddress(true);
        try {
          const data = await apiRequest<{ results: AddressSuggestion[] }>(
            `/geo/autocomplete?q=${encodeURIComponent(addressInput)}&city=${encodeURIComponent(formData.primaryBranchCity)}`
          );
          setSuggestions(data.results || []);
          setShowAddressDropdown(data.results && data.results.length > 0);
        } catch (e) {
          setSuggestions([]);
        } finally {
          setIsSearchingAddress(false);
        }
      } else {
        setSuggestions([]);
        setShowAddressDropdown(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [addressInput, formData.primaryBranchCity, isAddressVerified]);

  // Click outside to close address dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (addressContainerRef.current && !addressContainerRef.current.contains(e.target as Node)) {
        setShowAddressDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectVerifiedAddress = (item: AddressSuggestion) => {
    setAddressInput(item.street || item.formattedAddress);
    setIsAddressVerified(true);
    setShowAddressDropdown(false);

    // Guaranteed safe numeric coordinates
    const safeLat = typeof item.latitude === 'number' && !isNaN(item.latitude) 
      ? item.latitude 
      : parseFloat(String(item.latitude)) || 36.8520;
    const safeLon = typeof item.longitude === 'number' && !isNaN(item.longitude) 
      ? item.longitude 
      : parseFloat(String(item.longitude)) || 10.2280;

    setFormData((prev) => ({
      ...prev,
      primaryBranchAddress: item.formattedAddress,
      primaryBranchCity: item.city || prev.primaryBranchCity,
      latitude: safeLat,
      longitude: safeLon,
    }));
  };

  const handleAgencyNameChange = (name: string) => {
    const derivedCode = `${name.replace(/[^a-zA-Z]/g, '').slice(0, 8).toUpperCase()}-TN`;
    setFormData((prev) => ({
      ...prev,
      agencyName: name,
      agencyCode: derivedCode,
      primaryBranchName: prev.primaryBranchName || `${name} Main Hub`,
    }));
  };

  // Step Validation Guard
  const validateStep = (step: number): boolean => {
    setErrorMessage(null);
    if (step === 1) {
      if (!formData.agencyName.trim()) { setErrorMessage('Company / Agency Name is required.'); return false; }
      if (!formData.taxId.trim()) { setErrorMessage('Commercial Tax ID (RNE) is required.'); return false; }
      if (!formData.contactEmail.trim()) { setErrorMessage('Company Email is required.'); return false; }
      if (!formData.contactPhone.trim() || formData.contactPhone === '+216 ') { setErrorMessage('Company Phone is required.'); return false; }
    }
    if (step === 2) {
      if (!formData.managerFirstName.trim() || !formData.managerLastName.trim()) { setErrorMessage('Manager full name is required.'); return false; }
      if (!formData.managerEmail.trim()) { setErrorMessage('Manager login email is required.'); return false; }
      if (formData.managerPassword.length < 8) { setErrorMessage('Password must be at least 8 characters.'); return false; }
      if (formData.managerPassword !== formData.confirmPassword) { setErrorMessage('Passwords do not match.'); return false; }
    }
    if (step === 3) {
      if (!formData.primaryBranchName.trim()) { setErrorMessage('Primary branch name is required.'); return false; }
      if (!formData.primaryBranchAddress.trim()) { setErrorMessage('Please select a verified physical street address.'); return false; }
      if (!isAddressVerified) {
        setErrorMessage('Please select a verified physical address from the real-world suggestions.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((s) => s + 1);
    }
  };

  const handleCompleteRegistration = async () => {
    setLoading(true);
    setErrorMessage(null);

    try {
      const data = await apiRequest<{ accessToken: string; user: any }>(
        '/auth/agency-signup',
        {
          method: 'POST',
          body: JSON.stringify(formData),
        }
      );

      onRegisterSuccess(data.accessToken, data.user);
    } catch (err: any) {
      setErrorMessage(err.message || 'Registration failed.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b19] flex items-center justify-center p-4 relative font-sans">
      <div className="w-full max-w-2xl bg-white rounded-3xl p-8 shadow-2xl relative z-10 border border-slate-100 space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-red-600 rounded-xl flex items-center justify-center text-white font-black text-xs tracking-tighter">
              CDW
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 leading-tight">Register Your Car Rental Agency</h1>
              <p className="text-xs text-slate-400">Join the CyphrDrive platform with a 14-day free trial</p>
            </div>
          </div>

          <button
            onClick={onNavigateToLogin}
            className="text-xs font-bold text-slate-400 hover:text-slate-700 transition"
          >
            Already registered? <span className="text-blue-600 underline">Sign in</span>
          </button>
        </div>

        {/* 4-Step Progress Indicator */}
        <div className="flex justify-between items-center px-4 text-xs font-bold text-slate-400">
          {[
            { num: 1, label: 'Agency Profile' },
            { num: 2, label: 'Manager Account' },
            { num: 3, label: 'Main Hub' },
            { num: 4, label: 'Select Plan' },
          ].map((s) => (
            <div key={s.num} className="flex items-center space-x-2">
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                currentStep >= s.num ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'
              }`}>
                {currentStep > s.num ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : s.num}
              </span>
              <span className={currentStep === s.num ? 'text-slate-900 font-extrabold' : ''}>{s.label}</span>
            </div>
          ))}
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="p-3 bg-red-50 border-l-4 border-red-500 rounded text-red-700 text-xs font-semibold flex items-center">
            <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* STEP 1: AGENCY PROFILE */}
        {currentStep === 1 && (
          <div className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Company / Commercial Name *</label>
              <input
                required
                placeholder="e.g. Apex Car Rental Tunisia"
                className="w-full border rounded-xl p-2.5 font-medium outline-none focus:ring-2 focus:ring-blue-600"
                value={formData.agencyName}
                onChange={(e) => handleAgencyNameChange(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-bold mb-1 flex justify-between">
                  <span>Agency Code</span>
                  <span className="text-[9px] text-purple-700 bg-purple-100 px-1 rounded uppercase font-extrabold">Auto</span>
                </label>
                <input
                  readOnly
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl p-2.5 font-mono font-bold text-purple-700"
                  value={formData.agencyCode || 'Auto-generated'}
                />
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">Tax ID / Commercial RNE *</label>
                <input
                  required
                  placeholder="e.g. MF-1489201/C"
                  className="w-full border rounded-xl p-2.5 font-medium"
                  value={formData.taxId}
                  onChange={(e) => setFormData({ ...formData, taxId: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Company Email *</label>
                <input
                  required
                  type="email"
                  placeholder="contact@agency.com.tn"
                  className="w-full border rounded-xl p-2.5 font-medium"
                  value={formData.contactEmail}
                  onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value, managerEmail: formData.managerEmail || e.target.value })}
                />
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">Company Phone *</label>
                <input
                  required
                  className="w-full border rounded-xl p-2.5 font-mono font-medium"
                  value={formData.contactPhone}
                  onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value, managerPhone: formData.managerPhone === '+216 ' ? e.target.value : formData.managerPhone })}
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: MANAGER ACCOUNT */}
        {currentStep === 2 && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-bold mb-1">First Name *</label>
                <input
                  required
                  placeholder="e.g. Karim"
                  className="w-full border rounded-xl p-2.5 font-medium"
                  value={formData.managerFirstName}
                  onChange={(e) => setFormData({ ...formData, managerFirstName: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">Last Name *</label>
                <input
                  required
                  placeholder="e.g. Mansour"
                  className="w-full border rounded-xl p-2.5 font-medium"
                  value={formData.managerLastName}
                  onChange={(e) => setFormData({ ...formData, managerLastName: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Administrator Work Email *</label>
              <input
                required
                type="email"
                placeholder="karim.mansour@agency.com.tn"
                className="w-full border rounded-xl p-2.5 font-medium"
                value={formData.managerEmail}
                onChange={(e) => setFormData({ ...formData, managerEmail: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Password *</label>
                <input
                  required
                  type="password"
                  placeholder="Min. 8 characters"
                  className="w-full border rounded-xl p-2.5 font-medium"
                  value={formData.managerPassword}
                  onChange={(e) => setFormData({ ...formData, managerPassword: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">Confirm Password *</label>
                <input
                  required
                  type="password"
                  placeholder="Repeat password"
                  className="w-full border rounded-xl p-2.5 font-medium"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: MAIN BRANCH HUB WITH EDITABLE CITY & CITY-SCOPED ADDRESS VALIDATION */}
        {currentStep === 3 && (
          <div className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Primary Branch / Depot Name *</label>
              <input
                required
                placeholder="e.g. Apex Tunis Central Hub"
                className="w-full border rounded-xl p-2.5 font-medium"
                value={formData.primaryBranchName}
                onChange={(e) => setFormData({ ...formData, primaryBranchName: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* EDITABLE CITY REGION SELECTOR */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">City Region *</label>
                <select
                  className="w-full border border-slate-300 rounded-xl p-2.5 font-bold text-slate-900 bg-white focus:ring-2 focus:ring-blue-600 outline-none"
                  value={formData.primaryBranchCity}
                  onChange={(e) => {
                    const city = e.target.value;
                    const presets: Record<string, { lat: number; lon: number }> = {
                      Tunis: { lat: 36.8520, lon: 10.2280 },
                      Sousse: { lat: 35.8920, lon: 10.5982 },
                      Djerba: { lat: 33.8075, lon: 10.9925 },
                      Sfax: { lat: 34.7406, lon: 10.7603 },
                      Monastir: { lat: 35.7643, lon: 10.8113 },
                      'Nabeul / Hammamet': { lat: 36.4513, lon: 10.7357 },
                      Bizerte: { lat: 37.2746, lon: 9.8739 },
                      Tozeur: { lat: 33.9197, lon: 8.1335 },
                    };
                    const coords = presets[city] || presets.Tunis;

                    setFormData((prev) => ({
                      ...prev,
                      primaryBranchCity: city,
                      latitude: coords.lat,
                      longitude: coords.lon,
                    }));

                    // Invalidate address verification if city changes
                    setIsAddressVerified(false);
                  }}
                >
                  <option value="Tunis">Tunis (Capital & Carthage Airport)</option>
                  <option value="Sousse">Sousse (Marina Port & Corniche)</option>
                  <option value="Djerba">Djerba (Midoun & Island Hub)</option>
                  <option value="Sfax">Sfax (Commercial Port)</option>
                  <option value="Monastir">Monastir (Habib Bourguiba Airport)</option>
                  <option value="Nabeul / Hammamet">Nabeul / Hammamet (Yasmine Beach)</option>
                  <option value="Bizerte">Bizerte (North Port)</option>
                  <option value="Tozeur">Tozeur (Oasis Hub)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Parking Bay Capacity</label>
                <input
                  type="number"
                  min="5"
                  className="w-full border rounded-xl p-2.5 font-bold font-mono"
                  value={formData.primaryBranchCapacity}
                  onChange={(e) => setFormData({ ...formData, primaryBranchCapacity: Number(e.target.value) })}
                />
              </div>
            </div>

            {/* REAL-WORLD PHYSICAL ADDRESS AUTOCOMPLETE SEARCH (SCOPED BY CITY) */}
            <div className="relative" ref={addressContainerRef}>
              <label className="block text-slate-700 font-bold mb-1 flex justify-between items-center">
                <span>Physical Street Address (Validated in {formData.primaryBranchCity}) *</span>
                {isAddressVerified && (
                  <span className="text-[10px] text-emerald-600 font-bold flex items-center">
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Verified Address
                  </span>
                )}
              </label>

              <div className="relative flex items-center">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  required
                  placeholder={`Search street in ${formData.primaryBranchCity} (e.g. Avenue Habib Bourguiba)...`}
                  className={`w-full pl-9 pr-10 py-2.5 border rounded-xl font-medium outline-none transition ${
                    isAddressVerified
                      ? 'border-emerald-500 bg-emerald-50/20 text-slate-900'
                      : 'border-slate-300 focus:border-blue-600 bg-white'
                  }`}
                  value={addressInput}
                  onChange={(e) => {
                    setAddressInput(e.target.value);
                    setIsAddressVerified(false);
                  }}
                />
                {isSearchingAddress && (
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600 absolute right-3" />
                )}
              </div>

              {/* Autocomplete Dropdown List */}
              {showAddressDropdown && suggestions.length > 0 && (
                <div className="absolute top-14 left-0 right-0 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden divide-y divide-slate-100 max-h-56 overflow-y-auto">
                  <div className="px-3 py-1.5 bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center">
                    <Navigation className="w-3 h-3 mr-1 text-blue-600" />
                    Verified Locations in {formData.primaryBranchCity}:
                  </div>
                  {suggestions.map((item, idx) => (
                    <div
                      key={idx}
                      onClick={() => selectVerifiedAddress(item)}
                      className="p-3 hover:bg-blue-50/60 cursor-pointer transition text-left"
                    >
                      <p className="font-bold text-slate-900 leading-snug">{item.street || item.formattedAddress.split(',')[0]}</p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">{item.formattedAddress}</p>
                      <p className="text-[10px] text-blue-600 font-mono font-semibold mt-1">
                        GPS: {Number(item.latitude || 36.852).toFixed(4)}, {Number(item.longitude || 10.228).toFixed(4)} • {item.city}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Verified Geocoding Confirmation Pill */}
            {isAddressVerified && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-[11px] text-slate-600 font-mono">
                <span>Exact GPS Coordinates:</span>
                <strong className="text-slate-900">
                  {Number(formData.latitude || 36.852).toFixed(4)}° N, {Number(formData.longitude || 10.228).toFixed(4)}° E
                </strong>
              </div>
            )}
          </div>
        )}
        {/* STEP 4: SUBSCRIPTION PLAN */}
        {currentStep === 4 && (
          <div className="space-y-4">
            <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl flex items-center justify-between text-xs text-teal-900 font-semibold">
              <span className="flex items-center"><Sparkles className="w-4 h-4 mr-2 text-teal-600" /> 14-Day Free Trial included on all plans.</span>
              <span className="font-bold text-[11px] text-teal-700">No card required upfront</span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs">
              {[
                { id: 'STARTER', name: 'Starter', fleet: '15 Cars', fee: '5.0%', desc: 'Ideal for independent local rental desks' },
                { id: 'GROWTH', name: 'Growth', fleet: '50 Cars', fee: '3.5%', desc: 'For scaling agencies with multiple hubs', popular: true },
                { id: 'ENTERPRISE', name: 'Enterprise', fleet: '100+ Cars', fee: '2.75%', desc: 'Full custom white-label fleet operations' },
              ].map((tier) => (
                <div
                  key={tier.id}
                  onClick={() => setFormData({ ...formData, subscriptionPlan: tier.id as any })}
                  className={`p-4 rounded-2xl border-2 cursor-pointer transition flex flex-col justify-between h-44 relative ${
                    formData.subscriptionPlan === tier.id
                      ? 'border-blue-600 bg-blue-50/20 shadow-md'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  {tier.popular && (
                    <span className="absolute -top-2 right-3 px-2 py-0.5 bg-blue-600 text-white text-[9px] font-black rounded-full uppercase">
                      Popular
                    </span>
                  )}
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm">{tier.name}</h3>
                    <p className="text-[11px] text-slate-400 mt-1">{tier.desc}</p>
                  </div>
                  <div className="pt-2 border-t border-slate-100">
                    <p className="font-black text-slate-900">{tier.fleet}</p>
                    <p className="text-[10px] text-slate-500 font-semibold">{tier.fee} Platform Commission</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Navigation */}
        <div className="flex justify-between items-center pt-4 border-t border-slate-100">
          <button
            onClick={() => (currentStep > 1 ? setCurrentStep((s) => s - 1) : onNavigateToLogin())}
            className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition flex items-center"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />
            {currentStep === 1 ? 'Back to Login' : 'Back'}
          </button>

          {currentStep < 4 ? (
            <button
              onClick={handleNext}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center"
            >
              <span>Continue</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </button>
          ) : (
            <button
              onClick={handleCompleteRegistration}
              disabled={loading}
              className="px-8 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-lg transition flex items-center disabled:opacity-50"
            >
              <span>{loading ? 'Creating Agency...' : 'Complete & Launch Workspace'}</span>
              <Sparkles className="w-3.5 h-3.5 ml-1.5" />
            </button>
          )}
        </div>

      </div>
    </div>
  );
};