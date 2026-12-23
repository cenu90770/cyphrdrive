import React, { useState, useEffect, useMemo } from 'react';
import { 
  Calendar, 
  MapPin, 
  CreditCard, 
  Check, 
  QrCode, 
  Search, 
  AlertCircle, 
  ChevronRight, 
  ArrowLeft,
  Clock,
  ShieldCheck,
  User,
  Car
} from 'lucide-react';
import { FleetVehicle } from '@cyphrdrive/contracts';
import { apiRequest } from '../lib/api';

interface BookingWizardProps {
  initialVehicle?: FleetVehicle | null;
  availableVehicles: FleetVehicle[];
  adminToken: string;
  onCancel: () => void;
  onBookingCompleted: () => void;
}

interface AgencyBranch {
  id: string;
  name: string;
  code: string;
  city: string;
}

export const AdminBookingWizard: React.FC<BookingWizardProps> = ({
  initialVehicle,
  availableVehicles,
  adminToken,
  onCancel,
  onBookingCompleted,
}) => {
  const [selectedVehicle, setSelectedVehicle] = useState<FleetVehicle | null>(initialVehicle || null);
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<any | null>(null);

  const [branches, setBranches] = useState<AgencyBranch[]>([]);

  // 1. DYNAMIC BRANCH LOCATION IDS (Binds directly by branch UUID for 100% precision)
  const [pickupBranchId, setPickupBranchId] = useState<string>('');
  const [dropoffBranchId, setDropoffBranchId] = useState<string>('');

  // Dates & Times
  const defaultPickup = useMemo(() => new Date().toISOString().split('T')[0], []);
  const defaultDropoff = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  }, []);

  const [pickupDate, setPickupDate] = useState(defaultPickup);
  const [pickupTime, setPickupTime] = useState('10:00');
  const [dropoffDate, setDropoffDate] = useState(defaultDropoff);
  const [dropoffTime, setDropoffTime] = useState('10:00');
  const [extraOption, setExtraOption] = useState<'NONE' | 'GPS' | 'CHILD_SEAT' | 'FULL_PROTECTION'>('NONE');
  const [remarks, setRemarks] = useState('');

  // Customer State
  const [searchQuery, setSearchQuery] = useState('');
  const [customerSuggestions, setCustomerSuggestions] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);

  const [customer, setCustomer] = useState({
    firstName: '',
    lastName: '',
    birthDate: '',
    phone: '+216 ',
    email: '',
  });

  // Payment State
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Online' | 'Cheque' | 'Credit Card'>('Credit Card');
  const [cardholder, setCardholder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [cvc, setCvc] = useState('');

  // 1. Load Agency Branches ONCE on mount (Never re-triggers on car selection)
  useEffect(() => {
    async function loadBranches() {
      try {
        const data = await apiRequest<{ branches: AgencyBranch[] }>('/admin/fleet/branches', {}, adminToken);
        if (data.branches && data.branches.length > 0) {
          setBranches(data.branches);
        }
      } catch (e) {
        setBranches([
          { id: '1', name: 'Tunis-Carthage Airport Hub', code: 'TUN-AIRPORT', city: 'Tunis' },
          { id: '2', name: 'Sousse Marina Port Hub', code: 'SOUSSE-PORT', city: 'Sousse' },
        ]);
      }
    }
    loadBranches();
  }, [adminToken]);

  // 2. Reactively synchronize pick-up & drop-off locations to vehicle's assigned branch
  useEffect(() => {
    if (selectedVehicle) {
      const assignedId = selectedVehicle.branchId;
      if (assignedId) {
        setPickupBranchId(assignedId);
        setDropoffBranchId(assignedId);
      }
    } else if (branches.length > 0 && !pickupBranchId) {
      setPickupBranchId(branches[0].id);
      setDropoffBranchId(branches[0].id);
    }
  }, [selectedVehicle, branches]);

  // Pricing calculations
  const { rentalDays, baseRate, subtotal, extrasCost, totalAmount, depositAmount } = useMemo(() => {
    if (!selectedVehicle) {
      return { rentalDays: 0, baseRate: 0, subtotal: 0, extrasCost: 0, totalAmount: 0, depositAmount: 0 };
    }

    const start = new Date(`${pickupDate}T${pickupTime}:00`);
    const end = new Date(`${dropoffDate}T${dropoffTime}:00`);
    const diffMs = end.getTime() - start.getTime();
    const days = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

    const rateNum = parseFloat(String(selectedVehicle.ratePerDay || '89.99').split(' ')[0].replace(',', '.')) || 89.99;
    const base = parseFloat((rateNum * days).toFixed(2));

    let extraDaily = 0;
    if (extraOption === 'GPS') extraDaily = 15.00;
    if (extraOption === 'CHILD_SEAT') extraDaily = 10.00;
    if (extraOption === 'FULL_PROTECTION') extraDaily = 35.00;
    const extrasTotal = parseFloat((extraDaily * days).toFixed(2));

    const total = parseFloat((base + extrasTotal).toFixed(2));

    const categoryOrModel = `${selectedVehicle.category || ''} ${selectedVehicle.model || ''}`.toUpperCase();
    const isSuv = ['SUV', 'CROSS', 'ZX', 'XT3', 'ZS'].some((c) => categoryOrModel.includes(c));
    const deposit = isSuv ? 2500 : 1500;

    return {
      rentalDays: days,
      baseRate: rateNum,
      subtotal: base,
      extrasCost: extrasTotal,
      totalAmount: total,
      depositAmount: deposit,
    };
  }, [selectedVehicle, pickupDate, pickupTime, dropoffDate, dropoffTime, extraOption]);

  // Customer Autocomplete Lookup
  useEffect(() => {
    const delayDebounce = setTimeout(async () => {
      if (searchQuery.trim().length >= 2) {
        try {
          const res = await apiRequest<{ customers: any[] }>(
            `/admin/customers/search?q=${encodeURIComponent(searchQuery)}`,
            {},
            adminToken
          );
          setCustomerSuggestions(res.customers || []);
          setShowDropdown(res.customers && res.customers.length > 0);
        } catch (e) {
          setCustomerSuggestions([]);
        }
      } else {
        setCustomerSuggestions([]);
        setShowDropdown(false);
      }
    }, 250);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery, adminToken]);

  const selectCustomer = (c: any) => {
    setCustomer({
      firstName: c.first_name || '',
      lastName: c.last_name || '',
      email: c.email || '',
      phone: c.phone_number || '+216 ',
      birthDate: c.birth_date || '11.10.1992',
    });
    setCardholder(`${c.first_name} ${c.last_name}`);
    setShowDropdown(false);
    setSearchQuery('');
  };

  // Step Validation
  const validateStep = (step: number): boolean => {
    setErrorMessage(null);

    if (step === 1) {
      if (!selectedVehicle) {
        setErrorMessage('Please select a vehicle from the fleet to book.');
        return false;
      }
      const start = new Date(`${pickupDate}T${pickupTime}:00`);
      const end = new Date(`${dropoffDate}T${dropoffTime}:00`);
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        setErrorMessage('Please select valid pick-up and drop-off dates.');
        return false;
      }
      if (end <= start) {
        setErrorMessage('Drop-off date and time must be after the pick-up date.');
        return false;
      }
    }

    if (step === 2) {
      if (!customer.firstName.trim() || !customer.lastName.trim()) {
        setErrorMessage('Customer first and last name are required.');
        return false;
      }
      if (!customer.email.trim() || !customer.email.includes('@')) {
        setErrorMessage('A valid customer email address is required.');
        return false;
      }
      if (!customer.phone.trim() || customer.phone === '+216 ') {
        setErrorMessage('Customer contact telephone number is required.');
        return false;
      }
    }

    if (step === 3 && paymentMethod === 'Credit Card') {
      if (!cardholder.trim()) {
        setErrorMessage('Cardholder name is required.');
        return false;
      }
      if (cardNumber.replace(/[^\d]/g, '').length < 15) {
        setErrorMessage('Please enter a valid card number.');
        return false;
      }
      if (!expiryDate.trim()) {
        setErrorMessage('Card expiration date is required.');
        return false;
      }
    }

    return true;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      if (currentStep === 2 && !cardholder) {
        setCardholder(`${customer.firstName} ${customer.lastName}`);
      }
      setCurrentStep((s) => s + 1);
    }
  };

  // Resolve Branch Names for Display & Submission
  const resolvedPickupBranch = branches.find((b) => b.id === pickupBranchId) || branches[0];
  const resolvedDropoffBranch = branches.find((b) => b.id === dropoffBranchId) || branches[0];

  const handleSubmitBooking = async () => {
    if (!selectedVehicle) return;
    setLoading(true);
    setErrorMessage(null);

    try {
      const response = await apiRequest<{ bookingId: string; booking: any }>(
        '/admin/bookings',
        {
          method: 'POST',
          body: JSON.stringify({
            vehicleId: selectedVehicle.id,
            customer,
            pickupDate: `${pickupDate}T${pickupTime}:00.000Z`,
            dropoffDate: `${dropoffDate}T${dropoffTime}:00.000Z`,
            pickupLocation: resolvedPickupBranch?.name || 'Main Hub',
            dropoffLocation: resolvedDropoffBranch?.name || 'Main Hub',
            pickupBranchId,
            dropoffBranchId,
            paymentMethod,
            paymentDetails: { cardholder, cardNumber, expiryDate },
            totalAmount: totalAmount.toString(),
            remarks,
          }),
        },
        adminToken
      );

      setConfirmedBooking(response.booking || {
        booking_reference: response.bookingId || '934566',
        total_price: `${totalAmount.toFixed(2)} TND`,
        created_at: new Date().toISOString(),
      });
    } catch (err: any) {
      setErrorMessage(`Booking failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    '1. Booking details',
    '2. Customer information',
    '3. Payment information',
    '4. Check-out',
  ];

  const selectableCars = useMemo(() => {
    return availableVehicles.filter((v) => v.status === 'available');
  }, [availableVehicles]);

  return (
    <div className="space-y-6 font-sans">
      {/* Breadcrumb */}
      <div className="flex items-center text-xs font-semibold text-slate-400">
        <span className="hover:text-slate-600 cursor-pointer" onClick={onCancel}>Booking</span>
        <span className="mx-2">&gt;</span>
        <span className="text-slate-900 font-bold">New Booking</span>
      </div>

      {/* CONFIRMATION / PRINTABLE BOOKING CARD */}
      {confirmedBooking && selectedVehicle ? (
        <div className="space-y-6">
          <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 flex items-center justify-between shadow-sm">
            <div>
              <p className="text-xs font-bold text-slate-800">
                Booking <span className="font-extrabold text-slate-950">{confirmedBooking.booking_reference}</span> has been created successfully!
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                A confirmation E-Mail has been sent to <span className="font-semibold text-slate-900">{customer.email}</span>
              </p>
            </div>
            <div className="flex items-center space-x-4 text-xs font-bold">
              <button onClick={onBookingCompleted} className="text-blue-600 hover:text-blue-800 underline">
                Go to booking list
              </button>
              <button onClick={onBookingCompleted} className="text-blue-600 hover:text-blue-800 underline">
                Proceed with delivery
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm space-y-6 relative">
            <div className="flex justify-between items-start border-b border-slate-100 pb-4">
              <h2 className="text-xl font-black text-slate-900">Booking Card</h2>
              <div className="bg-emerald-600 text-white font-black text-sm italic px-4 py-1 rounded">
                Europcar
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start text-xs">
              <div className="md:col-span-3 space-y-2">
                <p className="font-bold text-slate-900 border-b pb-1">Customer</p>
                <p><span className="text-slate-400">Name:</span> <strong className="text-slate-800">{customer.firstName} {customer.lastName}</strong></p>
                <p><span className="text-slate-400">Email:</span> <strong className="text-slate-800">{customer.email}</strong></p>
                <p><span className="text-slate-400">Phone:</span> <strong className="text-slate-800">{customer.phone}</strong></p>
              </div>

              <div className="md:col-span-3 space-y-1.5">
                <p className="font-bold text-slate-900 border-b pb-1">Booking details</p>
                <p><span className="text-slate-400">Booking Ref:</span> <strong className="text-slate-800">{confirmedBooking.booking_reference}</strong></p>
                <p><span className="text-slate-400">Duration:</span> <strong>{rentalDays} Rental Days</strong></p>
                <p><span className="text-slate-400">Vehicle:</span> <strong>{selectedVehicle.brand} {selectedVehicle.model}</strong></p>
                <p><span className="text-slate-400">Car Ref:</span> <strong>{selectedVehicle.ref}</strong></p>
                <p className="pt-1"><span className="text-slate-400">Pick-up:</span> <strong>{pickupDate} ({resolvedPickupBranch?.name})</strong></p>
                <p><span className="text-slate-400">Drop-off:</span> <strong>{dropoffDate} ({resolvedDropoffBranch?.name})</strong></p>
              </div>

              <div className="md:col-span-3 space-y-1.5">
                <p className="font-bold text-slate-900 border-b pb-1">Payment</p>
                <p><span className="text-slate-400">Method:</span> <strong>{paymentMethod}</strong></p>
                {paymentMethod === 'Credit Card' ? (
                  <>
                    <p><span className="text-slate-400">Cardholder:</span> <strong>{cardholder}</strong></p>
                    <p><span className="text-slate-400">Card:</span> <strong className="font-mono">•••• •••• •••• {cardNumber.replace(/\s/g, '').slice(-4) || '4242'}</strong></p>
                  </>
                ) : (
                  <p><span className="text-slate-400">Settlement:</span> <strong>Immediate at counter</strong></p>
                )}
              </div>

              <div className="md:col-span-3 flex flex-col items-center justify-center p-3 border-2 border-slate-900 rounded-xl bg-slate-50">
                <QrCode className="w-24 h-24 text-slate-900" />
                <span className="text-[10px] font-mono mt-1 text-slate-500 font-bold">SCAN AT HANDOVER</span>
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl flex justify-end space-x-8 text-xs font-medium">
              <div><span className="text-slate-400">Base Rental:</span> <strong className="text-slate-800">{subtotal.toFixed(2)} TND</strong></div>
              <div><span className="text-slate-400">Extras:</span> <strong className="text-slate-800">{extrasCost.toFixed(2)} TND</strong></div>
              <div className="border-l pl-6"><span className="text-slate-400">Total Paid:</span> <strong className="text-base font-black text-slate-900">{totalAmount.toFixed(2)} TND</strong></div>
            </div>
          </div>
        </div>
      ) : (
        /* WIZARD CONTAINER */
        <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm space-y-8">
          {/* Stepper Header */}
          <div className="border-b border-slate-200 flex space-x-12 text-xs font-semibold">
            {steps.map((label, idx) => {
              const stepNumber = idx + 1;
              const isActive = currentStep === stepNumber;
              return (
                <div
                  key={label}
                  className={`pb-3 transition-colors select-none ${
                    isActive ? 'border-b-2 border-blue-600 text-slate-950 font-bold' : 'text-slate-400'
                  }`}
                >
                  {label}
                </div>
              );
            })}
          </div>

          {/* Validation Error Banner */}
          {errorMessage && (
            <div className="p-3 bg-red-50 border-l-4 border-red-500 rounded text-red-700 text-xs font-semibold flex items-center">
              <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {currentStep < 4 ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Form Content */}
              <div className="lg:col-span-8 space-y-4 text-xs">
                
                {/* STEP 1: DYNAMIC BOOKING DETAILS & VEHICLE SELECTOR */}
                {currentStep === 1 && (
                  <div className="space-y-3.5 max-w-xl">
                    
                    {/* MANUAL VEHICLE SELECTOR */}
                    <div className="grid grid-cols-3 items-center gap-2 pb-2 border-b border-slate-100">
                      <label className="text-slate-700 font-bold">Vehicle to Rent *</label>
                      <div className="col-span-2">
                        {selectedVehicle ? (
                          <div className="flex items-center justify-between p-2.5 bg-blue-50/50 border border-blue-200 rounded-xl">
                            <div>
                              <span className="font-extrabold text-slate-900 text-sm block">
                                {selectedVehicle.brand} {selectedVehicle.model}
                              </span>
                              <span className="text-[11px] text-blue-700 font-mono font-bold">
                                {selectedVehicle.ref} • {selectedVehicle.licensePlate} • {selectedVehicle.ratePerDay}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedVehicle(null)}
                              className="text-xs text-blue-600 hover:text-blue-800 underline font-bold px-2 py-1"
                            >
                              Change
                            </button>
                          </div>
                        ) : (
                          <select
                            className="w-full border border-blue-400 rounded-xl p-2.5 font-bold text-slate-900 bg-white focus:ring-2 focus:ring-blue-600 outline-none"
                            value=""
                            onChange={(e) => {
                              const found = availableVehicles.find((v) => v.id === e.target.value);
                              if (found) {
                                setSelectedVehicle(found);

                                // Instantly bind to vehicle's home branch
                                const assignedId = found.branchId;
                                if (assignedId) {
                                  setPickupBranchId(assignedId);
                                  setDropoffBranchId(assignedId);
                                }
                                setErrorMessage(null);
                              }
                            }}
                          >
                            <option value="" disabled>-- Select a vehicle from available fleet ({selectableCars.length} ready) --</option>
                            {selectableCars.map((v) => (
                              <option key={v.id} value={v.id}>
                                🚗 {v.brand} {v.model} ({v.ref}) • {v.ratePerDay} • 📍 {v.branchName || 'Main Hub'}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>

                    {/* Pick-Up Date & Time */}
                    <div className="grid grid-cols-3 items-center gap-2">
                      <label className="text-slate-600 font-medium">Pick-up Date & Time *</label>
                      <div className="col-span-2 flex space-x-2">
                        <input
                          type="date"
                          className="w-full border border-slate-200 rounded-lg p-2 font-medium bg-white"
                          value={pickupDate}
                          onChange={(e) => setPickupDate(e.target.value)}
                        />
                        <input
                          type="time"
                          className="w-28 border border-slate-200 rounded-lg p-2 font-medium bg-white"
                          value={pickupTime}
                          onChange={(e) => setPickupTime(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Drop-Off Date & Time */}
                    <div className="grid grid-cols-3 items-center gap-2">
                      <label className="text-slate-600 font-medium">Drop-off Date & Time *</label>
                      <div className="col-span-2 flex space-x-2">
                        <input
                          type="date"
                          className="w-full border border-slate-200 rounded-lg p-2 font-medium bg-white"
                          value={dropoffDate}
                          onChange={(e) => setDropoffDate(e.target.value)}
                        />
                        <input
                          type="time"
                          className="w-28 border border-slate-200 rounded-lg p-2 font-medium bg-white"
                          value={dropoffTime}
                          onChange={(e) => setDropoffTime(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* 100% Deterministic Branch Binding by UUID */}
                    <div className="grid grid-cols-3 items-center gap-2">
                      <label className="text-slate-600 font-medium">Pick-up Location</label>
                      <select 
                        className="col-span-2 border border-slate-200 rounded-lg p-2 bg-white font-bold text-slate-800"
                        value={pickupBranchId}
                        onChange={(e) => setPickupBranchId(e.target.value)}
                      >
                        {branches.map((b) => (
                          <option key={b.id} value={b.id}>
                            📍 {b.name} ({b.city})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-3 items-center gap-2">
                      <label className="text-slate-600 font-medium">Drop-off Location</label>
                      <select 
                        className="col-span-2 border border-slate-200 rounded-lg p-2 bg-white font-bold text-slate-800"
                        value={dropoffBranchId}
                        onChange={(e) => setDropoffBranchId(e.target.value)}
                      >
                        {branches.map((b) => (
                          <option key={b.id} value={b.id}>
                            📍 {b.name} ({b.city})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Extras */}
                    <div className="grid grid-cols-3 items-center gap-2">
                      <label className="text-slate-600 font-medium">Add-on Extras</label>
                      <select 
                        className="col-span-2 border border-slate-200 rounded-lg p-2 bg-white font-medium"
                        value={extraOption}
                        onChange={(e) => setExtraOption(e.target.value as any)}
                      >
                        <option value="NONE">None</option>
                        <option value="GPS">GPS Navigation (+15 TND/day)</option>
                        <option value="CHILD_SEAT">Child Safety Seat (+10 TND/day)</option>
                        <option value="FULL_PROTECTION">Full Damage Waiver (+35 TND/day)</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-3 items-start gap-2 pt-1">
                      <label className="text-slate-600 font-medium pt-2">Remarks</label>
                      <textarea
                        placeholder="Optional delivery instructions or client remarks..."
                        className="col-span-2 border border-slate-200 rounded-lg p-2 h-16 resize-none"
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {/* STEP 2: CUSTOMER INFORMATION */}
                {currentStep === 2 && (
                  <div className="space-y-3.5 max-w-xl relative">
                    <div className="grid grid-cols-3 items-center gap-2">
                      <span className="text-slate-600 font-medium">Lookup Client</span>
                      <div className="col-span-2 relative">
                        <div className="flex items-center border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500">
                          <Search className="w-3.5 h-3.5 text-slate-400 mr-2" />
                          <input
                            type="text"
                            placeholder="Type to search existing customer..."
                            className="bg-transparent w-full focus:outline-none text-xs"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                          />
                        </div>

                        {showDropdown && customerSuggestions.length > 0 && (
                          <div className="absolute top-10 left-0 right-0 bg-white border border-slate-200 rounded-xl shadow-xl z-30 divide-y divide-slate-100 max-h-48 overflow-y-auto">
                            {customerSuggestions.map((c, i) => (
                              <div
                                key={i}
                                onClick={() => selectCustomer(c)}
                                className="p-2.5 hover:bg-blue-50/70 cursor-pointer text-xs flex justify-between items-center"
                              >
                                <div>
                                  <p className="font-bold text-slate-900">{c.first_name} {c.last_name}</p>
                                  <p className="text-slate-400 text-[10px]">{c.email}</p>
                                </div>
                                <span className="text-[10px] font-mono text-slate-500">{c.phone_number}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 items-center gap-2">
                      <label className="text-slate-600 font-medium">First name *</label>
                      <input
                        placeholder="e.g. Mohammed"
                        className="col-span-2 border border-slate-200 rounded-lg p-2 font-medium"
                        value={customer.firstName}
                        onChange={(e) => setCustomer({ ...customer, firstName: e.target.value })}
                      />
                    </div>

                    <div className="grid grid-cols-3 items-center gap-2">
                      <label className="text-slate-600 font-medium">Last name *</label>
                      <input
                        placeholder="e.g. Ben Romdhane"
                        className="col-span-2 border border-slate-200 rounded-lg p-2 font-medium"
                        value={customer.lastName}
                        onChange={(e) => setCustomer({ ...customer, lastName: e.target.value })}
                      />
                    </div>

                    <div className="grid grid-cols-3 items-center gap-2">
                      <label className="text-slate-600 font-medium">Birth date</label>
                      <input
                        placeholder="DD.MM.YYYY"
                        className="col-span-2 border border-slate-200 rounded-lg p-2 font-medium"
                        value={customer.birthDate}
                        onChange={(e) => setCustomer({ ...customer, birthDate: e.target.value })}
                      />
                    </div>

                    <div className="grid grid-cols-3 items-center gap-2">
                      <label className="text-slate-600 font-medium">Contact Phone *</label>
                      <input
                        placeholder="+216 ..."
                        className="col-span-2 border border-slate-200 rounded-lg p-2 font-mono font-medium"
                        value={customer.phone}
                        onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                      />
                    </div>

                    <div className="grid grid-cols-3 items-center gap-2">
                      <label className="text-slate-600 font-medium">Email Address *</label>
                      <input
                        type="email"
                        placeholder="client@gmail.com"
                        className="col-span-2 border border-slate-200 rounded-lg p-2 font-medium"
                        value={customer.email}
                        onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                {/* STEP 3: PAYMENT */}
                {currentStep === 3 && (
                  <div className="space-y-3.5 max-w-xl">
                    <div className="grid grid-cols-3 items-center gap-2">
                      <label className="text-slate-600 font-medium">Payment method *</label>
                      <select 
                        className="col-span-2 border border-slate-200 rounded-lg p-2 bg-white font-medium"
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value as any)}
                      >
                        <option value="Credit Card">Credit Card</option>
                        <option value="Cash">Cash (At Counter)</option>
                        <option value="Cheque">Cheque</option>
                        <option value="Online">Online Gateway</option>
                      </select>
                    </div>

                    {paymentMethod === 'Credit Card' && (
                      <>
                        <div className="grid grid-cols-3 items-center gap-2">
                          <label className="text-slate-600 font-medium">Cardholder *</label>
                          <input
                            placeholder="Name on card"
                            className="col-span-2 border border-slate-200 rounded-lg p-2 font-medium"
                            value={cardholder}
                            onChange={(e) => setCardholder(e.target.value)}
                          />
                        </div>

                        <div className="grid grid-cols-3 items-center gap-2">
                          <label className="text-slate-600 font-medium">Card Number *</label>
                          <div className="col-span-2 flex items-center space-x-2">
                            <input
                              placeholder="4242 •••• •••• ••••"
                              className="w-full border border-slate-200 rounded-lg p-2 font-mono font-medium"
                              value={cardNumber}
                              onChange={(e) => setCardNumber(e.target.value)}
                            />
                            <span className="text-slate-500 font-medium">CVC *</span>
                            <input
                              placeholder="123"
                              maxLength={4}
                              className="w-16 border border-slate-200 rounded-lg p-2 font-mono"
                              value={cvc}
                              onChange={(e) => setCvc(e.target.value)}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-3 items-center gap-2">
                          <label className="text-slate-600 font-medium">Expiry date *</label>
                          <input
                            placeholder="MM/YY"
                            className="col-span-2 border border-slate-200 rounded-lg p-2 font-medium"
                            value={expiryDate}
                            onChange={(e) => setExpiryDate(e.target.value)}
                          />
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* RIGHT STICKY PRICING WIDGET */}
              <div className="lg:col-span-4 border border-slate-200 rounded-2xl p-6 bg-white shadow-sm space-y-4">
                {selectedVehicle ? (
                  <>
                    <img 
                      src={selectedVehicle.image || 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=600&q=80'} 
                      alt={selectedVehicle.model} 
                      className="max-h-36 object-contain mx-auto"
                    />

                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{selectedVehicle.brand} {selectedVehicle.model}</h3>
                      <p className="text-xs text-slate-500 font-medium mt-0.5">
                        {baseRate.toFixed(2)} TND &times; {rentalDays} {rentalDays === 1 ? 'day' : 'days'}
                      </p>
                    </div>

                    <div className="space-y-1 text-xs pt-2 border-t border-slate-100">
                      <div className="flex justify-between text-slate-500">
                        <span>Rental Subtotal:</span>
                        <span className="font-mono">{subtotal.toFixed(2)} TND</span>
                      </div>
                      {extrasCost > 0 && (
                        <div className="flex justify-between text-slate-500">
                          <span>Add-on Extras:</span>
                          <span className="font-mono">+{extrasCost.toFixed(2)} TND</span>
                        </div>
                      )}
                      <div className="flex justify-between items-baseline pt-2 border-t text-slate-900 font-black text-sm">
                        <span>Total Rate:</span>
                        <span className="text-xl text-blue-700 font-mono">TND {totalAmount.toFixed(2)}</span>
                      </div>
                    </div>

                    <div className="space-y-1 text-right text-[11px] pt-1">
                      <p className="text-teal-600 font-semibold underline">Free Cancellation</p>
                      <p className="text-red-500 font-bold">TND {depositAmount} <span className="underline">Security Deposit</span></p>
                    </div>
                  </>
                ) : (
                  <div className="py-12 text-center text-slate-400 space-y-2">
                    <Car className="w-12 h-12 stroke-[1.2] mx-auto text-slate-300" />
                    <p className="text-xs font-semibold">Select a vehicle from the fleet to view live rate calculation</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* STEP 4: REVIEW & SUBMIT */
            selectedVehicle && (
              <div className="space-y-6">
                <div className="border border-slate-200 rounded-2xl p-8 bg-white shadow-sm space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                    <div className="md:col-span-4 space-y-2">
                      <h3 className="text-base font-black text-slate-900">{selectedVehicle.brand} {selectedVehicle.model} - {selectedVehicle.ref}</h3>
                      <img src={selectedVehicle.image} alt={selectedVehicle.model} className="max-h-28 object-contain" />
                    </div>

                    <div className="md:col-span-4 text-xs space-y-1 text-slate-600">
                      <p className="font-bold text-slate-900 mb-1">Customer</p>
                      <p className="font-bold text-slate-800">{customer.firstName} {customer.lastName}</p>
                      <p>{customer.birthDate}</p>
                      <p>{customer.phone}</p>
                      <p>{customer.email}</p>
                    </div>

                    <div className="md:col-span-4 text-xs space-y-2 text-slate-600">
                      <div>
                        <p className="font-bold text-slate-900">Pick-up</p>
                        <p>{pickupDate} ({pickupTime})</p>
                        <p className="font-bold text-blue-700">📍 {resolvedPickupBranch?.name}</p>
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">Drop-off</p>
                        <p>{dropoffDate} ({dropoffTime})</p>
                        <p className="font-bold text-blue-700">📍 {resolvedDropoffBranch?.name}</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-6 border-t text-xs">
                    <div className="md:col-span-6 space-y-1 text-slate-600">
                      <p className="font-bold text-slate-900 mb-2">Payment</p>
                      <p><span className="text-slate-400">Method:</span> <strong className="text-slate-800">{paymentMethod}</strong></p>
                      {paymentMethod === 'Credit Card' && (
                        <>
                          <p><span className="text-slate-400">Cardholder:</span> <strong className="text-slate-800">{cardholder}</strong></p>
                          <p><span className="text-slate-400">Card Number:</span> <strong className="font-mono text-slate-800">•••• •••• •••• {cardNumber.replace(/\s/g, '').slice(-4) || '4242'}</strong></p>
                        </>
                      )}
                    </div>

                    <div className="md:col-span-6 space-y-1.5 text-right">
                      <div className="flex justify-between text-slate-600">
                        <span>Rental ({rentalDays} {rentalDays === 1 ? 'day' : 'days'})</span>
                        <span className="font-semibold">{subtotal.toFixed(2)} TND</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Extras</span>
                        <span className="font-semibold">{extrasCost.toFixed(2)} TND</span>
                      </div>
                      <div className="flex justify-between text-sm font-black text-slate-950 pt-2 border-t">
                        <span>Total Amount</span>
                        <span className="font-mono text-blue-700 text-base">{totalAmount.toFixed(2)} TND</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end space-x-4">
                  <button onClick={onCancel} className="px-6 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900">
                    Cancel
                  </button>
                  <button
                    onClick={handleSubmitBooking}
                    disabled={loading}
                    className="px-8 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md transition disabled:opacity-50"
                  >
                    {loading ? 'Submitting Reservation...' : 'Submit'}
                  </button>
                </div>
              </div>
            )
          )}

          {/* Stepper Navigation */}
          {currentStep < 4 && (
            <div className="flex justify-between items-center pt-6 border-t border-slate-100">
              <button
                onClick={() => (currentStep > 1 ? setCurrentStep(currentStep - 1) : onCancel())}
                className="text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                Back
              </button>
              <button
                onClick={handleNext}
                className="px-8 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md transition"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};