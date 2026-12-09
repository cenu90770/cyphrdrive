import React, { useState } from 'react';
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
  Check 
} from 'lucide-react';
import { apiRequest } from '../lib/api';

interface RegisterPageProps {
  onNavigateToLogin: () => void;
  onRegisterSuccess: (token: string, user: any) => void;
}

export const AgencyRegisterPage: React.FC<RegisterPageProps> = ({
  onNavigateToLogin,
  onRegisterSuccess,
}) => {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    // Step 1: Agency Profile
    agencyName: '',
    agencyCode: '',
    taxId: '',
    contactEmail: '',
    contactPhone: '+216 ',

    // Step 2: Manager Credentials
    managerFirstName: '',
    managerLastName: '',
    managerEmail: '',
    managerPassword: '',
    confirmPassword: '',
    managerPhone: '+216 ',

    // Step 3: Primary Branch Hub
    primaryBranchName: '',
    primaryBranchCity: 'Tunis',
    primaryBranchAddress: '',
    primaryBranchCapacity: 50,
    latitude: 36.8520,
    longitude: 10.2280,

    // Step 4: Subscription Plan
    subscriptionPlan: 'GROWTH' as 'STARTER' | 'GROWTH' | 'ENTERPRISE',
  });

  // Real-time agency code derivation
  const handleAgencyNameChange = (name: string) => {
    const derivedCode = `${name.replace(/[^a-zA-Z]/g, '').slice(0, 8).toUpperCase()}-TN`;
    setFormData((prev) => ({
      ...prev,
      agencyName: name,
      agencyCode: derivedCode,
      primaryBranchName: prev.primaryBranchName || `${name} Main Hub`,
    }));
  };

  // Step Validation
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
      if (!formData.primaryBranchAddress.trim()) { setErrorMessage('Branch physical address is required.'); return false; }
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
      {/* Background Glows */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[140px]" />
        <div className="absolute -bottom-40 -left-40 w-[600px] h-[600px] bg-blue-600/20 rounded-full blur-[140px]" />
      </div>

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
              <p className="text-[10px] text-slate-400 mt-1">This will be your primary login to the Fleet Admin Workspace.</p>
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

        {/* STEP 3: MAIN BRANCH HUB */}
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
              <div>
                <label className="block text-slate-700 font-bold mb-1">City Location Preset</label>
                <select
                  className="w-full border rounded-xl p-2.5 bg-white font-medium"
                  value={formData.primaryBranchCity}
                  onChange={(e) => {
                    const city = e.target.value;
                    const presets: Record<string, { lat: number; lon: number }> = {
                      Tunis: { lat: 36.8520, lon: 10.2280 },
                      Sousse: { lat: 35.8920, lon: 10.5982 },
                      Djerba: { lat: 33.8075, lon: 10.9925 },
                      Sfax: { lat: 34.7406, lon: 10.7603 },
                      Monastir: { lat: 35.7643, lon: 10.8113 },
                    };
                    const coords = presets[city] || presets.Tunis;
                    setFormData({
                      ...formData,
                      primaryBranchCity: city,
                      latitude: coords.lat,
                      longitude: coords.lon,
                    });
                  }}
                >
                  <option value="Tunis">Tunis (Capital & Airport)</option>
                  <option value="Sousse">Sousse (Marina Port)</option>
                  <option value="Djerba">Djerba (Island Hub)</option>
                  <option value="Sfax">Sfax (Commercial Port)</option>
                  <option value="Monastir">Monastir (Airport)</option>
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

            <div>
              <label className="block text-slate-700 font-bold mb-1">Physical Street Address *</label>
              <input
                required
                placeholder="e.g. Avenue Habib Bourguiba"
                className="w-full border rounded-xl p-2.5 font-medium"
                value={formData.primaryBranchAddress}
                onChange={(e) => setFormData({ ...formData, primaryBranchAddress: e.target.value })}
              />
            </div>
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