import React, { useState, useEffect, useRef } from 'react';
import { 
  Check, 
  Upload, 
  FileText, 
  AlertCircle, 
  Car, 
  ArrowLeft, 
  ChevronUp, 
  ChevronDown, 
  Info, 
  Settings2, 
  Zap, 
  Fuel, 
  Calendar, 
  Gauge, 
  Users, 
  Briefcase,
  Sparkles,
  Loader2,
  Search,
  X
} from 'lucide-react';
import { apiRequest } from '../lib/api';

// ---------------------------------------------------------------------------
// REUSABLE SEARCHABLE LOOKUP COMBOBOX COMPONENT
// ---------------------------------------------------------------------------
interface SearchableLookupProps {
  label: string;
  placeholder: string;
  value: string;
  options: string[];
  disabled?: boolean;
  loading?: boolean;
  error?: string;
  required?: boolean;
  onSelect: (selected: string) => void;
}

const SearchableLookup: React.FC<SearchableLookupProps> = ({
  label,
  placeholder,
  value,
  options,
  disabled = false,
  loading = false,
  error,
  required = false,
  onSelect,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const filteredOptions = options.filter((opt) =>
    opt.toLowerCase().includes(query.toLowerCase())
  );

  const handleOpen = () => {
    if (disabled || loading) return;
    setIsOpen(!isOpen);
    if (!isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  return (
    <div className="grid grid-cols-3 items-center gap-2 relative" ref={containerRef}>
      <label className="text-slate-600 font-medium">
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      <div className="col-span-2 relative">
        {/* Trigger Button */}
        <div
          onClick={handleOpen}
          className={`w-full border rounded-lg p-2 font-medium flex items-center justify-between cursor-pointer transition select-none ${
            disabled ? 'bg-slate-50 text-slate-400 cursor-not-allowed border-slate-200' :
            error ? 'border-red-500 bg-red-50/20 text-slate-800' :
            isOpen ? 'border-blue-600 ring-2 ring-blue-100 bg-white' :
            'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
          }`}
        >
          <span className={value ? 'font-bold text-slate-900' : 'text-slate-400'}>
            {loading ? 'Loading from API...' : value || placeholder}
          </span>
          <div className="flex items-center space-x-1">
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
            ) : (
              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isOpen ? 'rotate-180 text-blue-600' : ''}`} />
            )}
          </div>
        </div>

        {/* Floating Searchable Dropdown Panel */}
        {isOpen && (
          <div className="absolute top-11 left-0 right-0 bg-white border border-slate-200 rounded-xl shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-100">
            {/* Search Filter Header */}
            <div className="p-2 border-b border-slate-100 bg-slate-50 flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 mr-2 flex-shrink-0" />
              <input
                ref={inputRef}
                type="text"
                placeholder={`Search ${label.toLowerCase()}...`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full bg-transparent text-xs text-slate-900 outline-none placeholder:text-slate-400"
              />
              {query && (
                <button onClick={() => setQuery('')} className="text-slate-400 hover:text-slate-600">
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Options List */}
            <div className="max-h-52 overflow-y-auto divide-y divide-slate-50 text-xs">
              {filteredOptions.length === 0 ? (
                <div className="p-3 text-center text-slate-400 text-[11px]">
                  No matching {label.toLowerCase()} found
                </div>
              ) : (
                filteredOptions.map((opt) => {
                  const isSelected = opt.toLowerCase() === value.toLowerCase();
                  return (
                    <div
                      key={opt}
                      onClick={() => {
                        onSelect(opt);
                        setIsOpen(false);
                        setQuery('');
                      }}
                      className={`p-2.5 flex items-center justify-between cursor-pointer transition ${
                        isSelected
                          ? 'bg-blue-50 font-bold text-blue-700'
                          : 'hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <span>{opt}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 stroke-[3]" />}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {error && <p className="text-[10px] text-red-500 mt-1 font-semibold">{error}</p>}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// MAIN VEHICLE ONBOARDING WIZARD COMPONENT
// ---------------------------------------------------------------------------
interface OnboardingProps {
  adminToken: string;
  onCancel: () => void;
  onSuccess: () => void;
}

export const VehicleOnboardingWizard: React.FC<OnboardingProps> = ({ adminToken, onCancel, onSuccess }) => {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // Live API States
  const [availableMakes, setAvailableMakes] = useState<string[]>([]);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [loadingModels, setLoadingModels] = useState<boolean>(false);
  const [fetchingSpecs, setFetchingSpecs] = useState<boolean>(false);
  const [autofillNotice, setAutofillNotice] = useState<string | null>(null);
  // Available agency branches
  const [agencyBranches, setAgencyBranches] = useState<any[]>([]);

  // Form State
  const [formData, setFormData] = useState({
    // Step 1: Technical Data
    branchId: '',
    type: 'Car',
    brand: '',
    model: '',
    transmission: '',
    fuel: '',
    power: '',
    cylinders: '',
    firstReg: '',
    mileage: '',
    vehicleRef: '',
    registrationPlate: '',
    image: '',
    regCertUploaded: false,

    // Step 2: Vehicle Features
    doorCount: '',
    seats: 5,
    climatisation: '',
    airbags: '',
    colour: '',
    interior: '',
    bags: '',
    features: [] as string[],
    featuresDocUploaded: false,

    // Step 3: Leasing Information
    isLeased: true,
    leasingProvider: '',
    leasingContractRef: '',
    leasingStart: '',
    leasingEnd: '',
    leasingType: 'Full amortisation',
    leasingAmount: '',
    downPayment: '',
    monthlyCharge: '',
    leasingDocUploaded: false,

    // Step 4: Insurance Information
    insuranceProvider: '',
    insuranceContractRef: '',
    insuranceStart: '',
    insuranceEnd: '-',
    insuranceType: 'Liability coverage',
    damageCoverage: '10.000.000 TND',
    insuranceMonthlyCharge: '',
    insuranceDocUploaded: false,

    // Step 5: Rental Information
    rentalCharge: '',
    rentalPackage: 'Standard Pack',
    securityDeposit: '2.000 TND',
    damageExcess: '4.000 TND',
    rentalMileage: 'unlimited',
    contractTemplateUploaded: false,
  });

  const steps = [
    '1. Technical data',
    '2. Vehicule features',
    '3. Leasing information',
    '4. Insurance information',
    '5. Rental information',
  ];
  
  // 1. Load Agency Branches
  useEffect(() => {
    async function loadBranches() {
      try {
        const res = await apiRequest<{ branches: any[] }>('/admin/fleet/branches', {}, adminToken);
        if (res.branches && res.branches.length > 0) {
          setAgencyBranches(res.branches);
          setFormData((prev) => ({ ...prev, branchId: res.branches[0].id }));
        }
      } catch (e) {}
    }
    loadBranches();
  }, [adminToken]);

  // 2. Fetch Live Brands / Makes on Mount
  useEffect(() => {
    async function loadMakes() {
      try {
        const res = await apiRequest<{ makes: string[] }>('/admin/catalog/makes', {}, adminToken);
        setAvailableMakes(res.makes);
      } catch (err) {
        console.error('Failed to load makes:', err);
      }
    }
    loadMakes();
  }, [adminToken]);

  // 3. Fetch Models when Brand is Selected
  const handleBrandSelect = async (selectedBrand: string) => {
    setFormData((prev) => ({
      ...prev,
      brand: selectedBrand,
      model: '',
      image: '',
    }));
    setAvailableModels([]);

    setLoadingModels(true);
    try {
      const res = await apiRequest<{ models: string[] }>(
        `/admin/catalog/models?make=${encodeURIComponent(selectedBrand)}`,
        {},
        adminToken
      );
      setAvailableModels(res.models);
    } catch (err) {
      console.error('Failed to load models:', err);
    } finally {
      setLoadingModels(false);
    }
  };

  // 4. Fetch car specifications and auto-generated reference when Model is Selected
  const handleModelSelect = async (selectedModel: string) => {
    if (!formData.brand || !selectedModel) return;

    setFetchingSpecs(true);
    setAutofillNotice('Retrieving live OEM specifications & generating vehicle reference...');

    try {
      // 1. Fetch live specifications
      const specs = await apiRequest<any>(
        `/admin/catalog/specs?make=${encodeURIComponent(formData.brand)}&model=${encodeURIComponent(selectedModel)}`,
        {},
        adminToken
      );

      // 2. Fetch platform auto-generated sequential reference (e.g. KP005)
      const refRes = await apiRequest<{ ref: string }>(
        `/admin/fleet/generate-ref?brand=${encodeURIComponent(formData.brand)}&model=${encodeURIComponent(selectedModel)}`,
        {},
        adminToken
      );

      setFormData((prev) => ({
        ...prev,
        model: selectedModel,
        vehicleRef: refRes.ref, // Platform-generated reference code
        type: specs.type,
        transmission: specs.transmission,
        fuel: specs.fuel,
        power: specs.power,
        cylinders: specs.cylinders,
        doorCount: specs.doorCount,
        seats: specs.seats,
        climatisation: specs.climatisation,
        airbags: specs.airbags,
        colour: prev.colour || specs.colour,
        interior: specs.interior,
        bags: specs.bags,
        features: specs.features,
        rentalCharge: prev.rentalCharge || specs.suggestedRate,
        image: specs.image,
      }));

      // Clear field errors
      setErrors((prevErrs) => {
        const updated = { ...prevErrs };
        delete updated.brand;
        delete updated.model;
        delete updated.transmission;
        delete updated.fuel;
        delete updated.power;
        delete updated.vehicleRef;
        return updated;
      });

      setAutofillNotice(`Auto-assigned Ref ${refRes.ref} & OEM specifications for ${formData.brand} ${selectedModel}`);
      setTimeout(() => setAutofillNotice(null), 4000);
    } catch (err: any) {
      console.error('Failed to fetch specs:', err);
      setAutofillNotice(null);
    } finally {
      setFetchingSpecs(false);
    }
  };

  // Validation
  const validateStep = (stepNumber: number): boolean => {
    const errs: Record<string, string> = {};

    if (stepNumber === 1) {
      if (!formData.brand) errs.brand = 'Please select a vehicle brand.';
      if (!formData.model) errs.model = 'Please select a vehicle model.';
      if (!formData.transmission) errs.transmission = 'Please select transmission.';
      if (!formData.fuel) errs.fuel = 'Please select fuel type.';
      if (!formData.power.trim()) errs.power = 'Power specification is required.';
      if (!formData.firstReg.trim()) errs.firstReg = 'Registration date is required (month/year).';
      if (!formData.mileage.trim() || isNaN(Number(formData.mileage.replace(/[^\d]/g, '')))) {
        errs.mileage = 'Please enter a valid mileage.';
      }
      if (!formData.vehicleRef.trim()) errs.vehicleRef = 'Vehicle reference is required (e.g. KP002).';
      if (!formData.registrationPlate.trim()) errs.registrationPlate = 'Registration plate is required.';
    }

    if (stepNumber === 2) {
      if (!formData.doorCount.trim()) errs.doorCount = 'Please specify door count (e.g. 4/5).';
      if (!formData.seats || Number(formData.seats) < 1) errs.seats = 'Number of seats must be at least 1.';
      if (!formData.colour.trim()) errs.colour = 'Vehicle color is required.';
    }

    if (stepNumber === 3 && formData.isLeased) {
      if (!formData.leasingProvider.trim()) errs.leasingProvider = 'Leasing provider name is required.';
      if (!formData.leasingContractRef.trim()) errs.leasingContractRef = 'Contract reference is required.';
    }

    if (stepNumber === 4) {
      if (!formData.insuranceProvider.trim()) errs.insuranceProvider = 'Insurance provider is required.';
      if (!formData.insuranceContractRef.trim()) errs.insuranceContractRef = 'Insurance policy reference is required.';
      if (!formData.insuranceStart.trim()) errs.insuranceStart = 'Insurance start date is required.';
    }

    if (stepNumber === 5) {
      const chargeNum = parseFloat(formData.rentalCharge.replace(',', '.'));
      if (!formData.rentalCharge.trim() || isNaN(chargeNum) || chargeNum <= 0) {
        errs.rentalCharge = 'Please enter a valid daily rental rate in TND.';
      }
      if (!formData.rentalPackage) errs.rentalPackage = 'Please select a rental package.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setErrors({});
      if (currentStep < 5) {
        setCurrentStep(currentStep + 1);
      } else {
        handleFinalSave();
      }
    }
  };

  const handleStepClick = (targetStep: number) => {
    if (targetStep < currentStep) {
      setErrors({});
      setCurrentStep(targetStep);
    } else if (targetStep === currentStep + 1 && validateStep(currentStep)) {
      setErrors({});
      setCurrentStep(targetStep);
    }
  };

  const handleBack = () => {
    setErrors({});
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    } else {
      onCancel();
    }
  };

  const handleFinalSave = async () => {
    setLoading(true);
    try {
      await apiRequest(
        '/admin/fleet/vehicles',
        {
          method: 'POST',
          body: JSON.stringify({
            branchId: formData.branchId,
            brand: formData.brand,
            model: formData.model,
            year: parseInt(formData.firstReg.split('.')[1] || '2026', 10),
            category: formData.type === 'SUV' ? 'SUV' : 'Compact',
            transmission: formData.transmission.includes('Auto') ? 'AUTOMATIC' : 'MANUAL',
            fuelType: formData.fuel.includes('Diesel') ? 'DIESEL' : formData.fuel.includes('Elec') ? 'ELECTRIC' : 'GASOLINE',
            ratePerDay: parseFloat(formData.rentalCharge.replace(',', '.')),
            licensePlate: formData.registrationPlate,
            photos: formData.image ? [formData.image] : ['https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=600&q=80'],
            specs: {
              displayId: formData.vehicleRef,
              vehicleRef: formData.vehicleRef,
              power: formData.power,
              cylinders: formData.cylinders || '4',
              firstReg: formData.firstReg,
              mileage: `${formData.mileage} km`,
              seats: Number(formData.seats) || 5,
              doorCount: formData.doorCount,
              climatisation: formData.climatisation,
              airbags: formData.airbags,
              colour: formData.colour,
              interior: formData.interior,
              bags: formData.bags,
              features: formData.features,
              leasing: formData.isLeased ? {
                provider: formData.leasingProvider,
                contractRef: formData.leasingContractRef,
                start: formData.leasingStart,
                end: formData.leasingEnd,
                type: formData.leasingType,
                amount: formData.leasingAmount,
                downPayment: formData.downPayment,
                monthlyCharge: formData.monthlyCharge,
              } : null,
              insurance: {
                provider: formData.insuranceProvider,
                contractRef: formData.insuranceContractRef,
                start: formData.insuranceStart,
                end: formData.insuranceEnd,
                type: formData.insuranceType,
                damageCoverage: formData.damageCoverage,
                monthlyCharge: formData.insuranceMonthlyCharge,
              },
            },
          }),
        },
        adminToken
      );

      setIsCompleted(true);
    } catch (err: any) {
      alert(`Onboarding failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center text-xs font-semibold text-slate-400">
        <span className="hover:text-slate-600 cursor-pointer" onClick={onCancel}>Fleet</span>
        <span className="mx-2">&gt;</span>
        <span className="text-slate-900 font-bold">New Item</span>
      </div>

      {/* SUCCESS SCREEN */}
      {isCompleted ? (
        <div className="space-y-6">
          <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 flex items-center justify-between shadow-sm">
            <div>
              <p className="text-xs font-bold text-slate-800">
                Item <span className="font-extrabold text-slate-950">{formData.vehicleRef}</span> has been successfully added to your pool!
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                A notification E-Mail has been sent to <span className="font-semibold text-slate-900">bcarmanager@car-rental.com</span>
              </p>
            </div>
            <div className="flex items-center space-x-4 text-xs font-bold">
              <button 
                onClick={() => { setIsCompleted(false); setCurrentStep(1); }} 
                className="text-blue-600 hover:text-blue-800 underline"
              >
                Add another item
              </button>
              <button 
                onClick={onSuccess} 
                className="text-blue-600 hover:text-blue-800 underline"
              >
                Go to pool
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-4 flex flex-col items-center justify-center space-y-6">
                <img 
                  src={formData.image || 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=600&q=80'} 
                  alt={formData.model} 
                  className="max-h-48 object-contain"
                />
                <div className="border-2 border-slate-300 rounded-lg bg-black px-4 py-1.5 shadow-md flex items-center justify-center">
                  <span className="text-white font-mono text-xl font-bold tracking-widest">
                    {formData.registrationPlate}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-8 space-y-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h1 className="text-2xl font-black text-slate-900">{formData.brand} {formData.model}</h1>
                    <p className="text-xs font-semibold text-slate-400 mt-0.5">Ref. {formData.vehicleRef}</p>
                  </div>
                  <div className="text-right flex flex-col items-end">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-teal-500 text-white mb-1.5">available</span>
                    <span className="text-2xl font-black text-slate-900">
                      {formData.rentalCharge} TND <span className="text-xs font-normal text-slate-400">/day</span>
                    </span>
                    <span className="text-[11px] text-slate-400 flex items-center mt-0.5">
                      Standard pack <Info className="w-3 h-3 ml-1 text-slate-400" />
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-6 py-4 border-y border-slate-100 text-xs text-slate-700">
                  <div className="flex items-center space-x-2.5"><Settings2 className="w-4 h-4 text-slate-400" /><span>{formData.transmission}</span></div>
                  <div className="flex items-center space-x-2.5"><Zap className="w-4 h-4 text-slate-400" /><span>{formData.power}</span></div>
                  <div className="flex items-center space-x-2.5"><Fuel className="w-4 h-4 text-slate-400" /><span>{formData.fuel}</span></div>
                  <div className="flex items-center space-x-2.5"><Calendar className="w-4 h-4 text-slate-400" /><span>{formData.firstReg}</span></div>
                  <div className="flex items-center space-x-2.5"><Gauge className="w-4 h-4 text-slate-400" /><span>{formData.mileage} km</span></div>
                  <div className="flex items-center space-x-2.5"><Users className="w-4 h-4 text-slate-400" /><span>{formData.seats} seats</span></div>
                  <div className="flex items-center space-x-2.5"><Briefcase className="w-4 h-4 text-slate-400" /><span>{formData.bags}</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* WIZARD CONTAINER */
        <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm space-y-6">
          {/* Stepper Tabs */}
          <div className="border-b border-slate-200 flex space-x-8 text-xs font-semibold">
            {steps.map((label, idx) => {
              const stepNumber = idx + 1;
              const isActive = currentStep === stepNumber;
              return (
                <div
                  key={label}
                  className={`pb-3 transition-colors cursor-pointer select-none ${
                    isActive
                      ? 'border-b-2 border-blue-600 text-slate-950 font-bold'
                      : 'text-slate-400 hover:text-slate-600'
                  }`}
                  onClick={() => handleStepClick(stepNumber)}
                >
                  {label}
                </div>
              );
            })}
          </div>

          {/* Toast Notification */}
          {autofillNotice && (
            <div className="p-3 bg-blue-50 border-l-4 border-blue-500 rounded text-blue-800 text-xs font-bold flex items-center shadow-sm">
              {fetchingSpecs ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin text-blue-600" />
              ) : (
                <Sparkles className="w-4 h-4 mr-2 text-blue-600" />
              )}
              <span>{autofillNotice}</span>
            </div>
          )}

          {/* Validation Alert */}
          {Object.keys(errors).length > 0 && (
            <div className="p-3 bg-red-50 border-l-4 border-red-500 rounded text-red-700 text-xs font-semibold flex items-center">
              <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
              <span>Please fill in all mandatory fields before proceeding to the next step.</span>
            </div>
          )}

          {/* Form Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Column: Car Photo Preview or Silhouette */}
            <div className="lg:col-span-3 border border-slate-200 rounded-2xl p-6 bg-slate-50/50 flex flex-col items-center justify-center min-h-[220px]">
              {formData.image ? (
                <img
                  src={formData.image}
                  alt="Car Preview"
                  className="max-h-36 object-contain transition-all"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-300 space-y-2">
                  <Car className="w-20 h-20 stroke-[1.2]" />
                  <span className="text-[11px] text-slate-400 font-medium">Vehicle Preview</span>
                </div>
              )}
            </div>

            {/* Middle Column: Step Form Fields */}
            <div className="lg:col-span-6 space-y-3.5 text-xs">
              
              {/* STEP 1: TECHNICAL DATA */}
              {currentStep === 1 && (
                <div className="space-y-3">
                  {/* Master Catalog Verification Badge */}
                  <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center justify-between text-xs text-amber-800 font-semibold mb-2">
                    <span className="flex items-center">
                      <Sparkles className="w-4 h-4 mr-1.5 text-amber-600 flex-shrink-0" />
                      Showing platform-certified models from the Master Vehicle Catalog
                    </span>
                    <span className="text-[10px] font-mono font-bold bg-amber-200/60 text-amber-900 px-2 py-0.5 rounded">
                      OEM Vetted
                    </span>
                  </div>
                  
                  {/* Assigned Branch Hub Selector (FR-6.5) */}
                  {agencyBranches.length > 0 && (
                    <div className="grid grid-cols-3 items-center gap-2 pb-2 border-b border-slate-100">
                      <label className="text-slate-600 font-medium">Assigned Branch Hub</label>
                      <select
                        className="col-span-2 border border-slate-200 rounded-lg p-2 bg-white text-slate-800 font-bold"
                        value={formData.branchId}
                        onChange={(e) => setFormData({ ...formData, branchId: e.target.value })}
                      >
                        {agencyBranches.map((b) => (
                          <option key={b.id} value={b.id}>
                            📍 {b.name} ({b.city})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Type</label>
                    <select
                      className="col-span-2 border border-slate-200 rounded-lg p-2 bg-white text-slate-800 font-medium"
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    >
                      <option value="Car">Car</option>
                      <option value="SUV">SUV</option>
                      <option value="Van">Van</option>
                    </select>
                  </div>

                  {/* 1. SEARCHABLE BRAND LOOKUP (ONLY MASTER CATALOG MAKES) */}
                  <SearchableLookup
                    label="Brand"
                    placeholder="Select brand from catalog"
                    value={formData.brand}
                    options={availableMakes}
                    required
                    error={errors.brand}
                    onSelect={handleBrandSelect}
                  />

                  {/* 2. SEARCHABLE MODEL LOOKUP (ONLY MASTER CATALOG MODELS) */}
                  <SearchableLookup
                    label="Model"
                    placeholder={!formData.brand ? 'Select brand first' : 'Select certified model'}
                    value={formData.model}
                    options={availableModels}
                    disabled={!formData.brand}
                    loading={loadingModels}
                    required
                    error={errors.model}
                    onSelect={handleModelSelect}
                  />

                  {/* Transmission */}
                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Transmission <span className="text-red-500">*</span></label>
                    <div className="col-span-2">
                      <select
                        className={`w-full border rounded-lg p-2 bg-white font-medium ${errors.transmission ? 'border-red-500 bg-red-50/30' : 'border-slate-200 text-slate-800'}`}
                        value={formData.transmission}
                        onChange={(e) => setFormData({ ...formData, transmission: e.target.value })}
                      >
                        <option value="">Select transmission</option>
                        <option value="Manual gearbox">Manual gearbox</option>
                        <option value="Automatic">Automatic</option>
                      </select>
                      {errors.transmission && <p className="text-[10px] text-red-500 mt-1 font-semibold">{errors.transmission}</p>}
                    </div>
                  </div>

                  {/* Fuel */}
                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Fuel <span className="text-red-500">*</span></label>
                    <div className="col-span-2">
                      <select
                        className={`w-full border rounded-lg p-2 bg-white font-medium ${errors.fuel ? 'border-red-500 bg-red-50/30' : 'border-slate-200 text-slate-800'}`}
                        value={formData.fuel}
                        onChange={(e) => setFormData({ ...formData, fuel: e.target.value })}
                      >
                        <option value="">Select fuel</option>
                        <option value="Petrol">Petrol</option>
                        <option value="Diesel">Diesel</option>
                        <option value="Electric">Electric</option>
                        <option value="Hybrid">Hybrid</option>
                      </select>
                      {errors.fuel && <p className="text-[10px] text-red-500 mt-1 font-semibold">{errors.fuel}</p>}
                    </div>
                  </div>

                  {/* Power */}
                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Power <span className="text-red-500">*</span></label>
                    <div className="col-span-2">
                      <input
                        placeholder="e.g. 63 kW (86 hp)"
                        className={`w-full border rounded-lg p-2 font-medium ${errors.power ? 'border-red-500 bg-red-50/30' : 'border-slate-200 text-slate-800'}`}
                        value={formData.power}
                        onChange={(e) => setFormData({ ...formData, power: e.target.value })}
                      />
                      {errors.power && <p className="text-[10px] text-red-500 mt-1 font-semibold">{errors.power}</p>}
                    </div>
                  </div>

                  {/* Cylinders */}
                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Cylinders</label>
                    <input
                      placeholder="e.g. 4"
                      className="col-span-2 border border-slate-200 rounded-lg p-2 font-medium"
                      value={formData.cylinders}
                      onChange={(e) => setFormData({ ...formData, cylinders: e.target.value })}
                    />
                  </div>

                  {/* First Registration */}
                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">First registration <span className="text-red-500">*</span></label>
                    <div className="col-span-2">
                      <input
                        placeholder="month/year (e.g. 01.2024)"
                        className={`w-full border rounded-lg p-2 font-medium ${errors.firstReg ? 'border-red-500 bg-red-50/30' : 'border-slate-200 text-slate-800'}`}
                        value={formData.firstReg}
                        onChange={(e) => setFormData({ ...formData, firstReg: e.target.value })}
                      />
                      {errors.firstReg && <p className="text-[10px] text-red-500 mt-1 font-semibold">{errors.firstReg}</p>}
                    </div>
                  </div>

                  {/* Mileage */}
                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Mileage <span className="text-red-500">*</span></label>
                    <div className="col-span-2">
                      <div className="flex items-center">
                        <input
                          placeholder="enter current mileage"
                          className={`w-full border rounded-lg p-2 font-medium mr-2 ${errors.mileage ? 'border-red-500 bg-red-50/30' : 'border-slate-200 text-slate-800'}`}
                          value={formData.mileage}
                          onChange={(e) => setFormData({ ...formData, mileage: e.target.value })}
                        />
                        <span className="font-bold text-slate-400">km</span>
                      </div>
                      {errors.mileage && <p className="text-[10px] text-red-500 mt-1 font-semibold">{errors.mileage}</p>}
                    </div>
                  </div>
                  
                  {/* Platform-Generated Vehicle Reference */}
                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Vehicule Ref.</label>
                    <div className="col-span-2 flex items-center space-x-2">
                      <div className="flex-1 flex items-center justify-between border border-slate-200 bg-slate-50/80 rounded-lg p-2 font-mono font-bold text-slate-900 select-all">
                      <span className={formData.vehicleRef ? 'text-blue-700' : 'text-slate-400 font-normal'}>
                        {formData.vehicleRef || 'Generated upon brand/model selection'}
                      </span>
                      {formData.vehicleRef && (
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[9px] font-black rounded-md uppercase tracking-wide">
                          Auto-Generated
                        </span>
                      )}
                      </div>
                    </div>
                  </div>

                  {/* Registration Plate */}
                  <div className="grid grid-cols-3 items-center gap-2 pt-1">
                    <label className="text-slate-600 font-medium">Registration plate <span className="text-red-500">*</span></label>
                    <div className="col-span-2">
                      <input
                        placeholder="e.g. 256 تونس 8331"
                        className={`w-full border rounded-lg p-2 font-bold font-mono ${errors.registrationPlate ? 'border-red-500 bg-red-50/30' : 'border-slate-200 text-slate-800'}`}
                        value={formData.registrationPlate}
                        onChange={(e) => setFormData({ ...formData, registrationPlate: e.target.value })}
                      />
                      {errors.registrationPlate && <p className="text-[10px] text-red-500 mt-1 font-semibold">{errors.registrationPlate}</p>}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: VEHICLE FEATURES */}
              {currentStep === 2 && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Door count <span className="text-red-500">*</span></label>
                    <div className="col-span-2">
                      <input
                        placeholder="e.g. 4/5"
                        className={`w-full border rounded-lg p-2 font-medium ${errors.doorCount ? 'border-red-500 bg-red-50/30' : 'border-slate-200'}`}
                        value={formData.doorCount}
                        onChange={(e) => setFormData({ ...formData, doorCount: e.target.value })}
                      />
                      {errors.doorCount && <p className="text-[10px] text-red-500 mt-1 font-semibold">{errors.doorCount}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Number of seats <span className="text-red-500">*</span></label>
                    <div className="col-span-2">
                      <input
                        type="number"
                        placeholder="e.g. 5"
                        className={`w-full border rounded-lg p-2 font-medium ${errors.seats ? 'border-red-500 bg-red-50/30' : 'border-slate-200'}`}
                        value={formData.seats}
                        onChange={(e) => setFormData({ ...formData, seats: Number(e.target.value) })}
                      />
                      {errors.seats && <p className="text-[10px] text-red-500 mt-1 font-semibold">{errors.seats}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Climatisation</label>
                    <input
                      placeholder="e.g. Automatic Air Conditioning"
                      className="col-span-2 border border-slate-200 rounded-lg p-2 font-medium"
                      value={formData.climatisation}
                      onChange={(e) => setFormData({ ...formData, climatisation: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Airbags</label>
                    <input
                      placeholder="e.g. Front Airbags"
                      className="col-span-2 border border-slate-200 rounded-lg p-2 font-medium"
                      value={formData.airbags}
                      onChange={(e) => setFormData({ ...formData, airbags: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Colour <span className="text-red-500">*</span></label>
                    <div className="col-span-2">
                      <input
                        placeholder="e.g. White"
                        className={`w-full border rounded-lg p-2 font-medium ${errors.colour ? 'border-red-500 bg-red-50/30' : 'border-slate-200'}`}
                        value={formData.colour}
                        onChange={(e) => setFormData({ ...formData, colour: e.target.value })}
                      />
                      {errors.colour && <p className="text-[10px] text-red-500 mt-1 font-semibold">{errors.colour}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Interior</label>
                    <input
                      placeholder="e.g. Cloth, Other"
                      className="col-span-2 border border-slate-200 rounded-lg p-2 font-medium"
                      value={formData.interior}
                      onChange={(e) => setFormData({ ...formData, interior: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Bags capacity</label>
                    <input
                      placeholder="e.g. 1x Large, 1x Small"
                      className="col-span-2 border border-slate-200 rounded-lg p-2 font-medium"
                      value={formData.bags}
                      onChange={(e) => setFormData({ ...formData, bags: e.target.value })}
                    />
                  </div>

                  {/* Feature Checkboxes */}
                  <div className="pt-2">
                    <span className="text-slate-500 font-medium block mb-2">Other features</span>
                    <div className="grid grid-cols-3 gap-2">
                      {['ABS', 'Ambient lighting', 'Central locking', 'Isofix', 'Bluetooth', 'CD player', 'Cruise control', 'AWD', 'Keyless entry'].map((feat) => {
                        const isChecked = formData.features.includes(feat);
                        return (
                          <label key={feat} className="flex items-center text-[11px] font-semibold text-slate-800 cursor-pointer">
                            <input
                              type="checkbox"
                              className="mr-1.5 rounded text-blue-600"
                              checked={isChecked}
                              onChange={(e) => {
                                if (e.target.checked) setFormData({ ...formData, features: [...formData.features, feat] });
                                else setFormData({ ...formData, features: formData.features.filter(f => f !== feat) });
                              }}
                            />
                            {feat}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: LEASING INFORMATION */}
              {currentStep === 3 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl mb-3">
                    <span className="font-bold text-slate-900">Commercial Leasing Contract?</span>
                    <input
                      type="checkbox"
                      className="w-4 h-4 text-blue-600 rounded"
                      checked={formData.isLeased}
                      onChange={(e) => setFormData({ ...formData, isLeased: e.target.checked })}
                    />
                  </div>

                  {formData.isLeased ? (
                    <>
                      <div className="grid grid-cols-3 items-center gap-2">
                        <label className="text-slate-600 font-medium">Leasing provider <span className="text-red-500">*</span></label>
                        <div className="col-span-2">
                          <input
                            placeholder="e.g. Tunisie Leasing SA"
                            className={`w-full border rounded-lg p-2 font-medium ${errors.leasingProvider ? 'border-red-500 bg-red-50/30' : 'border-slate-200'}`}
                            value={formData.leasingProvider}
                            onChange={(e) => setFormData({ ...formData, leasingProvider: e.target.value })}
                          />
                          {errors.leasingProvider && <p className="text-[10px] text-red-500 mt-1 font-semibold">{errors.leasingProvider}</p>}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 items-center gap-2">
                        <label className="text-slate-600 font-medium">Contract Ref. <span className="text-red-500">*</span></label>
                        <div className="col-span-2">
                          <input
                            placeholder="e.g. LS8436B"
                            className={`w-full border rounded-lg p-2 font-medium font-mono ${errors.leasingContractRef ? 'border-red-500 bg-red-50/30' : 'border-slate-200'}`}
                            value={formData.leasingContractRef}
                            onChange={(e) => setFormData({ ...formData, leasingContractRef: e.target.value })}
                          />
                          {errors.leasingContractRef && <p className="text-[10px] text-red-500 mt-1 font-semibold">{errors.leasingContractRef}</p>}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 items-center gap-2">
                        <label className="text-slate-600 font-medium">Leasing start</label>
                        <input
                          placeholder="e.g. 15.04.2026"
                          className="col-span-2 border border-slate-200 rounded-lg p-2 font-medium"
                          value={formData.leasingStart}
                          onChange={(e) => setFormData({ ...formData, leasingStart: e.target.value })}
                        />
                      </div>

                      <div className="grid grid-cols-3 items-center gap-2">
                        <label className="text-slate-600 font-medium">Leasing end</label>
                        <input
                          placeholder="e.g. 15.04.2029"
                          className="col-span-2 border border-slate-200 rounded-lg p-2 font-medium"
                          value={formData.leasingEnd}
                          onChange={(e) => setFormData({ ...formData, leasingEnd: e.target.value })}
                        />
                      </div>

                      <div className="grid grid-cols-3 items-center gap-2">
                        <label className="text-slate-600 font-medium">Total leasing amount</label>
                        <input
                          placeholder="e.g. 86.800,00 TND"
                          className="col-span-2 border border-slate-200 rounded-lg p-2 font-medium"
                          value={formData.leasingAmount}
                          onChange={(e) => setFormData({ ...formData, leasingAmount: e.target.value })}
                        />
                      </div>
                    </>
                  ) : (
                    <p className="text-slate-400 py-6 text-center">Vehicle is owned directly by the rental company.</p>
                  )}
                </div>
              )}

              {/* STEP 4: INSURANCE INFORMATION */}
              {currentStep === 4 && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Insurance provider <span className="text-red-500">*</span></label>
                    <div className="col-span-2">
                      <input
                        placeholder="e.g. Tunisie Assurance SA"
                        className={`w-full border rounded-lg p-2 font-medium ${errors.insuranceProvider ? 'border-red-500 bg-red-50/30' : 'border-slate-200'}`}
                        value={formData.insuranceProvider}
                        onChange={(e) => setFormData({ ...formData, insuranceProvider: e.target.value })}
                      />
                      {errors.insuranceProvider && <p className="text-[10px] text-red-500 mt-1 font-semibold">{errors.insuranceProvider}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Contract Ref. <span className="text-red-500">*</span></label>
                    <div className="col-span-2">
                      <input
                        placeholder="e.g. TAF923715"
                        className={`w-full border rounded-lg p-2 font-medium font-mono ${errors.insuranceContractRef ? 'border-red-500 bg-red-50/30' : 'border-slate-200'}`}
                        value={formData.insuranceContractRef}
                        onChange={(e) => setFormData({ ...formData, insuranceContractRef: e.target.value })}
                      />
                      {errors.insuranceContractRef && <p className="text-[10px] text-red-500 mt-1 font-semibold">{errors.insuranceContractRef}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Insurance start <span className="text-red-500">*</span></label>
                    <div className="col-span-2">
                      <input
                        placeholder="e.g. 14.04.2026"
                        className={`w-full border rounded-lg p-2 font-medium ${errors.insuranceStart ? 'border-red-500 bg-red-50/30' : 'border-slate-200'}`}
                        value={formData.insuranceStart}
                        onChange={(e) => setFormData({ ...formData, insuranceStart: e.target.value })}
                      />
                      {errors.insuranceStart && <p className="text-[10px] text-red-500 mt-1 font-semibold">{errors.insuranceStart}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Damage coverage</label>
                    <input
                      placeholder="e.g. 10.000.000 TND"
                      className="col-span-2 border border-slate-200 rounded-lg p-2 font-medium"
                      value={formData.damageCoverage}
                      onChange={(e) => setFormData({ ...formData, damageCoverage: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Monthly charge</label>
                    <input
                      placeholder="e.g. 928,00 TND"
                      className="col-span-2 border border-slate-200 rounded-lg p-2 font-medium"
                      value={formData.insuranceMonthlyCharge}
                      onChange={(e) => setFormData({ ...formData, insuranceMonthlyCharge: e.target.value })}
                    />
                  </div>
                </div>
              )}

              {/* STEP 5: RENTAL INFORMATION */}
              {currentStep === 5 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Rental charge * <span className="text-red-500">*</span></label>
                    <div className="col-span-2">
                      <div className="flex items-center">
                        <input
                          placeholder="enter the rental amount"
                          className={`w-full border rounded-lg p-2 font-bold text-slate-900 mr-2 ${errors.rentalCharge ? 'border-red-500 bg-red-50/30' : 'border-slate-200'}`}
                          value={formData.rentalCharge}
                          onChange={(e) => setFormData({ ...formData, rentalCharge: e.target.value })}
                        />
                        <span className="font-bold text-slate-700">TND</span>
                      </div>
                      {errors.rentalCharge && <p className="text-[10px] text-red-500 mt-1 font-semibold">{errors.rentalCharge}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-slate-600 font-medium">Rental package</label>
                    <select
                      className="col-span-2 border border-slate-200 rounded-lg p-2 font-medium bg-white"
                      value={formData.rentalPackage}
                      onChange={(e) => setFormData({ ...formData, rentalPackage: e.target.value })}
                    >
                      <option value="Standard Pack">Standard Pack</option>
                      <option value="Premium Pack">Premium Pack</option>
                    </select>
                  </div>

                  <div className="pt-2 border-t border-slate-100 space-y-2 text-xs">
                    <div className="flex justify-between"><span className="text-slate-400">Security deposit</span><span className="font-bold text-slate-900">{formData.securityDeposit}</span></div>
                    <div className="flex justify-between"><span className="text-slate-400">Damage excess</span><span className="font-bold text-slate-900">{formData.damageExcess}</span></div>
                    <div className="flex justify-between"><span className="text-slate-400">Mileage</span><span className="font-bold text-slate-900">{formData.rentalMileage}</span></div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Document Upload Zone */}
            <div className="lg:col-span-3">
              {currentStep === 5 && formData.contractTemplateUploaded ? (
                <div className="border-2 border-teal-500 rounded-2xl p-4 relative bg-white shadow-sm flex flex-col items-center">
                  <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-teal-500 text-white flex items-center justify-center">
                    <Check className="w-4 h-4 stroke-[3]" />
                  </div>
                  <div className="w-full border border-slate-200 rounded p-2 bg-slate-50 text-[9px] text-slate-400 font-mono space-y-1 my-2">
                    <p className="font-bold text-slate-600">CONTRAT DE LOCATION</p>
                    <div className="grid grid-cols-2 gap-1 border-y py-1">
                      <span>LOCATAIRE: [Client]</span>
                      <span>VEHICULE: [{formData.model || 'Model'}]</span>
                    </div>
                    <p className="pt-1">INSPECTION CHECKLIST INCLUDED</p>
                  </div>
                </div>
              ) : (
                <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center space-y-4 bg-slate-50/50">
                  <p className="text-xs font-semibold text-slate-400">
                    {currentStep === 1 && 'Vehicule Registration Certificate*'}
                    {currentStep === 2 && 'Vehicule Features Document'}
                    {currentStep === 3 && 'Leasing Contract Policy'}
                    {currentStep === 4 && 'Insurance Policy Document'}
                    {currentStep === 5 && 'Rental Contract Template'}
                  </p>
                  <label className="text-xs font-bold text-blue-600 hover:text-blue-800 cursor-pointer block underline">
                    select file
                    <input 
                      type="file" 
                      className="hidden" 
                      onChange={() => {
                        if (currentStep === 5) setFormData({ ...formData, contractTemplateUploaded: true });
                      }}
                    />
                  </label>
                  <button 
                    type="button"
                    onClick={() => {
                      if (currentStep === 5) setFormData({ ...formData, contractTemplateUploaded: true });
                    }}
                    className="w-full py-2 bg-blue-400 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition shadow-sm"
                  >
                    upload
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Navigation Buttons */}
          <div className="flex justify-between items-center pt-6 border-t border-slate-100">
            <button
              onClick={handleBack}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 px-4 py-2"
            >
              Back
            </button>
            <button
              onClick={handleNext}
              disabled={loading || fetchingSpecs}
              className="px-8 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md transition disabled:opacity-50 flex items-center"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Saving...
                </>
              ) : currentStep === 5 ? 'Save' : 'Next'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};