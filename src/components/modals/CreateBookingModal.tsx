import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Calendar,
  Clock,
  MapPin,
  DollarSign,
  User,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  ChevronDown,
  Search,
  Percent,
  ShieldCheck,
  Building,
  Phone,
  Mail,
  Car,
  Plus,
  Trash2,
  Check,
  Sparkles,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { apiService, BookingTransactionPayload, ChargeSettingItem, LocationItem } from '../../services/apiService';

// Controlled Branch Dropdown with fixed max-height (Never spills over the modal)
interface BranchDropdownProps {
  label: string;
  value: number;
  locations: LocationItem[];
  isLoading?: boolean;
  badge?: string;
  onChange: (locationId: number, locationItem?: LocationItem) => void;
}

const BranchDropdown: React.FC<BranchDropdownProps> = ({
  label,
  value,
  locations,
  isLoading,
  badge,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const selectedLoc = locations.find((l) => l.id === value);
  const selectedText = selectedLoc
    ? `${selectedLoc.id} - ${selectedLoc.name} (${selectedLoc.city || selectedLoc.code || 'UAE'})`
    : 'Select branch';

  const filteredLocations = locations.filter((loc) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      loc.name?.toLowerCase().includes(q) ||
      loc.city?.toLowerCase().includes(q) ||
      loc.code?.toLowerCase().includes(q) ||
      loc.area?.toLowerCase().includes(q) ||
      String(loc.id).includes(q)
    );
  });

  return (
    <div className="relative" ref={containerRef}>
      <div className="flex items-center justify-between mb-1">
        <label className="block text-[11px] font-bold text-slate-700">{label}</label>
        {isLoading ? (
          <span className="text-[10px] text-blue-600 flex items-center space-x-1">
            <Loader2 className="w-2.5 h-2.5 animate-spin" />
            <span>Loading...</span>
          </span>
        ) : badge ? (
          <span className="text-[10px] text-slate-500 font-mono">{badge}</span>
        ) : null}
      </div>

      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-800 flex items-center justify-between text-left hover:bg-white hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-colors cursor-pointer"
      >
        <span className={`truncate ${selectedLoc ? 'text-slate-800' : 'text-slate-400 font-normal'}`}>
          {selectedText}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 ml-2 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Fixed Controlled-Height Popover Menu (capped at max-h-48 / 192px) */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden animate-fade-in">
          {/* Quick Search Header */}
          <div className="p-1.5 border-b border-slate-100 bg-slate-50/70 flex items-center space-x-1.5">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
            <input
              type="text"
              autoFocus
              placeholder="Search branch ID, city, or name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-1.5 py-0.5 text-xs bg-transparent focus:outline-none placeholder:text-slate-400"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="text-slate-400 hover:text-slate-600 text-[10px] px-1 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {/* Scrollable List capped strictly at max-h-48 (~192px) */}
          <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 text-xs">
            {filteredLocations.length > 0 ? (
              filteredLocations.map((loc) => {
                const isSelected = loc.id === value;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => {
                      onChange(loc.id, loc);
                      setIsOpen(false);
                      setSearch('');
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-blue-50 text-blue-900 font-bold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="truncate mr-2">
                      <div className="font-semibold text-xs text-slate-800">
                        <span className="font-mono text-blue-600 mr-1.5">{loc.id}</span>
                        <span>{loc.name}</span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {[loc.code, loc.city, loc.area].filter(Boolean).join(' • ')}
                      </div>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                  </button>
                );
              })
            ) : (
              <div className="p-3 text-center text-xs text-slate-400">No branches matching search</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const CreateBookingModal: React.FC = () => {
  const {
    isCreateBookingOpen,
    setIsCreateBookingOpen,
    bookingModalMode,
    customer,
    customerMode,
    selectedVehicle,
    reservationQuote,
    locations,
    chargesSettings,
    fetchLocations,
    fetchChargesSettings,
    createReservationBooking,
    updateReservationBooking,
  } = useWorkspace();

  const needsCustomerDetails =
    bookingModalMode === 'create' &&
    (customerMode !== 'existing' || !customer.id || customer.id === '—');

  // Active step / tab - 2 clean steps (Vehicle & Schedule -> Rental Charges)
  type BookingTab = 'schedule' | 'charges';
  const [activeTab, setActiveTab] = useState<BookingTab>('schedule');
  const [scheduleStepError, setScheduleStepError] = useState<string | null>(null);

  // Loading state for locations API
  const [isLoadingLocations, setIsLoadingLocations] = useState<boolean>(false);

  // Helper to safely format dates to YYYY-MM-DD
  const parseSafeDate = (dateStr?: string, defaultDaysOffset = 0): string => {
    if (!dateStr || dateStr === '—') {
      const d = new Date();
      d.setDate(d.getDate() + defaultDaysOffset);
      return d.toISOString().split('T')[0];
    }
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      return d.toISOString().split('T')[0];
    }
    const fallback = new Date();
    fallback.setDate(fallback.getDate() + defaultDaysOffset);
    return fallback.toISOString().split('T')[0];
  };

  // Location & Schedule initialized from reservationQuote
  const initialBranchId = reservationQuote.pickupLocationId || customer.locationId || locations[0]?.id || 0;
  const [locationId, setLocationId] = useState<number>(initialBranchId);
  const [closingLocationId, setClosingLocationId] = useState<number>(
    reservationQuote.returnLocationId || initialBranchId
  );
  const [pickupAddress, setPickupAddress] = useState<string>(
    reservationQuote.pickupLocation && reservationQuote.pickupLocation !== '—'
      ? reservationQuote.pickupLocation
      : (locations.find((l) => l.id === initialBranchId)?.name || '')
  );
  const [startDate, setStartDate] = useState<string>(() =>
    parseSafeDate(reservationQuote.pickupDate, 0)
  );
  const [startTime, setStartTime] = useState<string>(
    reservationQuote.pickupTime && reservationQuote.pickupTime !== '—'
      ? reservationQuote.pickupTime
      : '10:00'
  );
  const [endDate, setEndDate] = useState<string>(() =>
    parseSafeDate(reservationQuote.returnDate, 2)
  );
  const [endTime, setEndTime] = useState<string>(
    reservationQuote.returnTime && reservationQuote.returnTime !== '—'
      ? reservationQuote.returnTime
      : '10:00'
  );

  // Optional Flight Information (Matches Postman airline, flightNo, terminal)
  const [flightNo, setFlightNo] = useState<string>('');
  const [airline, setAirline] = useState<string>('');
  const [terminal, setTerminal] = useState<string>('');

  // Booking Type & Background Auto-generated References
  const [bookingType] = useState<number>(3); // 3 = Corporate / Web Portal
  const [bookingRefNo] = useState<string>(
    () => `REF-${Math.floor(100000 + Math.random() * 900000)}`
  );
  const [bookingConfirmationNumber] = useState<string>(
    () => `CONF-${Math.floor(100000 + Math.random() * 900000)}`
  );
  const [skipGatewayPayment] = useState<boolean>(true);
  const [notes, setNotes] = useState<string>('');

  // Tariff & Financials (Base Rent + Advance + Optional Add-on Charges from GetChargesSettings)
  const initialTariffGroupId =
    Number((reservationQuote as any).tariffGroupId) ||
    Number((reservationQuote.vehicle as any)?.tariffGroupId) ||
    Number((customer as any).tariffGroupId) ||
    10239;
  const [tariffGroupId, setTariffGroupId] = useState<number>(initialTariffGroupId);
  const initialDailyRate =
    reservationQuote.quoteBreakdown?.rentalCharges && reservationQuote.rentalDays
      ? Math.round(reservationQuote.quoteBreakdown.rentalCharges / reservationQuote.rentalDays)
      : 100.0;
  const [dailyRate, setDailyRate] = useState<string | number>(initialDailyRate);
  const [discountPercent, setDiscountPercent] = useState<string | number>(0);
  const [taxPercent] = useState<number>(5.0);
  const [advanceAmount, setAdvanceAmount] = useState<string | number>(0);

  interface ExtraChargeRow {
    key: string;
    chargesTypeId: number;
    rateTypeId: number;
    name: string;
    rateLabel: string;
    rate: string | number;
    units: string | number;
    taxable: boolean;
    isMandatory: boolean;
    applyOnClosing: boolean;
  }
  const [extraCharges, setExtraCharges] = useState<ExtraChargeRow[]>([]);
  const [selectedAddChargeId, setSelectedAddChargeId] = useState<string>('');

  // Customer Information automatically synchronized from GetCustomerDetailByEmailOrMobileNo
  const rawCustomerName =
    customer.name && customer.name !== '—' && !customer.name.toLowerCase().includes('not found')
      ? customer.name.trim()
      : customer.email && customer.email !== '—'
      ? customer.email.split('@')[0]
      : '';
  const initialNameParts = rawCustomerName ? rawCustomerName.split(/\s+/) : [];

  const [firstName, setFirstName] = useState<string>(
    customer.firstName || initialNameParts[0] || (customer.email && customer.email !== '—' ? customer.email.split('@')[0] : '')
  );
  const [lastName, setLastName] = useState<string>(
    customer.lastName || (initialNameParts.length > 1 ? initialNameParts.slice(1).join(' ') : '')
  );
  const [email, setEmail] = useState<string>(
    customer.email && customer.email !== '—' ? customer.email : ''
  );
  const [mobileNo, setMobileNo] = useState<string>(
    customer.mobile && customer.mobile !== '—' ? customer.mobile : ''
  );
  const [nationality, setNationality] = useState<string>(
    customer.nationality || ''
  );
  const [dateOfBirth, setDateOfBirth] = useState<string>(
    customer.dateOfBirth ? customer.dateOfBirth.split('T')[0] : ''
  );
  const [gender, setGender] = useState<number>(customer.gender || 1); // 1 = Male, 2 = Female
  const [addressLine1, setAddressLine1] = useState<string>(
    customer.address?.addressLine1 || ''
  );
  const [city, setCity] = useState<string>(customer.address?.city || '');
  const [country, setCountry] = useState<string>(
    customer.address?.country || ''
  );
  const [zipCode, setZipCode] = useState<string>(customer.address?.zipCode || '');
  const [state, setState] = useState<string>(
    customer.address?.state || customer.address?.city || ''
  );

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resultMessage, setResultMessage] = useState<{ success: boolean; message: string; bookingNo?: string } | null>(null);

  // Synchronize with active customer directly from GetCustomerDetailByEmailOrMobileNo
  useEffect(() => {
    if (isCreateBookingOpen) {
      // 1. Fetch live Locations and Charge Settings from ERP on modal open
      if (locations.length === 0) {
        setIsLoadingLocations(true);
        fetchLocations().finally(() => setIsLoadingLocations(false));
      }
      if (chargesSettings.length === 0) {
        fetchChargesSettings();
      }

      // 2. Auto-populate Customer & Quote details
      if (needsCustomerDetails) {
        setFirstName(customer.firstName || '');
        setLastName(customer.lastName || '');
      } else {
        const validName =
          customer.name && customer.name !== '—' && !customer.name.toLowerCase().includes('not found')
            ? customer.name.trim()
            : customer.email && customer.email !== '—'
            ? customer.email.split('@')[0]
            : '';
        const parts = validName ? validName.split(/\s+/) : [];

        setFirstName(
          customer.firstName || (parts.length > 0 ? parts[0] : (customer.email && customer.email !== '—' ? customer.email.split('@')[0] : ''))
        );
        setLastName(
          customer.lastName || (parts.length > 1 ? parts.slice(1).join(' ') : '')
        );
      }

      if (customer.email && customer.email !== '—') {
        setEmail(customer.email);
      } else {
        setEmail('');
      }

      if (customer.mobile && customer.mobile !== '—') {
        let m = customer.mobile.trim();
        if (m.startsWith(' ')) m = '+' + m.trim();
        if (/^971\d+$/.test(m)) m = '+' + m;
        setMobileNo(m);
      } else {
        setMobileNo('');
      }

      // Prioritize vehicle pickup branch from quote, fallback to customer location, otherwise 0 (Select branch)
      if (selectedVehicle?.locationId) {
        setLocationId(selectedVehicle.locationId);
        setClosingLocationId(selectedVehicle.locationId);
      } else if (reservationQuote.pickupLocationId && customerMode === 'existing') {
        setLocationId(reservationQuote.pickupLocationId);
        setClosingLocationId(reservationQuote.returnLocationId || reservationQuote.pickupLocationId);
      } else if (customer.locationId) {
        setLocationId(customer.locationId);
        setClosingLocationId(customer.locationId);
      } else {
        setLocationId(0);
        setClosingLocationId(0);
      }

      if (customer.address) {
        setAddressLine1(customer.address.addressLine1 || '');
        setCity(customer.address.city || '');
        setState(customer.address.state || customer.address.city || '');
        setCountry(customer.address.country || '');
        setZipCode(customer.address.zipCode || '');
      } else if (needsCustomerDetails) {
        setAddressLine1('');
        setCity('');
        setState('');
        setCountry('');
        setZipCode('');
      }

      setNationality(customer.nationality || '');
      setDateOfBirth(customer.dateOfBirth ? customer.dateOfBirth.split('T')[0] : '');
      setGender(customer.gender || 1);

      // Synchronize with active reservation quote parameters
      if (reservationQuote) {
        if (reservationQuote.pickupLocation && reservationQuote.pickupLocation !== '—') {
          setPickupAddress(reservationQuote.pickupLocation);
        }
        if (reservationQuote.pickupDate && reservationQuote.pickupDate !== '—') {
          setStartDate(parseSafeDate(reservationQuote.pickupDate, 0));
        }
        if (reservationQuote.returnDate && reservationQuote.returnDate !== '—') {
          setEndDate(parseSafeDate(reservationQuote.returnDate, 2));
        }
        if (reservationQuote.pickupTime && reservationQuote.pickupTime !== '—') {
          setStartTime(reservationQuote.pickupTime);
        }
        if (reservationQuote.returnTime && reservationQuote.returnTime !== '—') {
          setEndTime(reservationQuote.returnTime);
        }
        if (reservationQuote.quoteBreakdown?.rentalCharges && reservationQuote.rentalDays) {
          const calculatedRate = Math.round(
            reservationQuote.quoteBreakdown.rentalCharges / reservationQuote.rentalDays
          );
          if (calculatedRate > 0) setDailyRate(calculatedRate);
        }
        const quoteTariffId =
          Number(selectedVehicle?.tariffGroupId) ||
          Number((reservationQuote as any).tariffGroupId) ||
          Number((reservationQuote.vehicle as any)?.tariffGroupId) ||
          Number((customer as any).tariffGroupId) ||
          10239;
        setTariffGroupId(quoteTariffId);
      }

      setResultMessage(null);
      setScheduleStepError(null);
      setExtraCharges([]);
      setSelectedAddChargeId('');
      setAdvanceAmount(0);
      setAirline('');
      setFlightNo('');
      setTerminal('');
      setActiveTab('schedule');
    }
  }, [
    isCreateBookingOpen,
    customer,
    customerMode,
    needsCustomerDetails,
    selectedVehicle,
    reservationQuote,
    locations.length,
    chargesSettings.length,
    fetchLocations,
    fetchChargesSettings,
  ]);

  if (!isCreateBookingOpen) return null;

  // Calculate Duration
  const startMs = new Date(startDate).getTime();
  const endMs = new Date(endDate).getTime();
  const rentalDays = Math.max(1, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24))) || 2;

  // Financial Calculations strictly matching Postman CreateBooking API
  const numericDailyRate = Math.max(0, Number(dailyRate) || 0);
  const numericDiscountPercent = Math.max(0, Math.min(100, Number(discountPercent) || 0));
  const numericAdvance = Math.max(0, Number(advanceAmount) || 0);

  const baseCharges = Number((numericDailyRate * rentalDays).toFixed(2));
  const discountAmount = Number(((baseCharges * numericDiscountPercent) / 100).toFixed(2));
  const discountedBase = Math.max(0, baseCharges - discountAmount);
  const baseTaxAmount = Number(((discountedBase * taxPercent) / 100).toFixed(2));

  const computedExtraCharges = extraCharges.map((row, idx) => {
    const r = Math.max(0, Number(row.rate) || 0);
    const u = Math.max(1, Number(row.units) || 1);
    const lineGross = Number((r * u).toFixed(2));
    const lineTax = row.taxable ? Number(((lineGross * taxPercent) / 100).toFixed(2)) : 0;
    return {
      ...row,
      order: idx + 2,
      numericRate: r,
      numericUnits: u,
      lineGross,
      lineTax,
      lineTotal: Number((lineGross + lineTax).toFixed(2)),
    };
  });

  const extraGrossTotal = Number(
    computedExtraCharges.reduce((sum, r) => sum + r.lineGross, 0).toFixed(2)
  );
  const extraTaxTotal = Number(
    computedExtraCharges.reduce((sum, r) => sum + r.lineTax, 0).toFixed(2)
  );

  const totalTaxAmount = Number((baseTaxAmount + extraTaxTotal).toFixed(2));
  const totalCharges = Number((discountedBase + extraGrossTotal + totalTaxAmount).toFixed(2));
  const balanceDue = Number(Math.max(0, totalCharges - numericAdvance).toFixed(2));

  // Deduplicated optional charges from GetChargesSettings (excluding Base Rent id=1)
  const availableOptionalCharges = chargesSettings.filter((item, index, arr) => {
    const cId = item.chargesType?.id || item.chargesTypeId;
    if (!cId || cId === 1) return false;
    return arr.findIndex((x) => (x.chargesType?.id || x.chargesTypeId) === cId) === index;
  });

  const handleAddOptionalCharge = () => {
    if (!selectedAddChargeId) return;
    const picked = availableOptionalCharges.find(
      (item) => String(item.chargesType?.id || item.chargesTypeId) === selectedAddChargeId
    );
    if (!picked) return;
    const cId = picked.chargesType?.id || picked.chargesTypeId;
    const rId = picked.rateType?.id || picked.rateTypeId || 1;
    const rateLabel = picked.rateType?.name || '/Day';
    const isPerDay = rateLabel.toLowerCase().includes('day');
    setExtraCharges((prev) => [
      ...prev,
      {
        key: `${cId}-${Date.now()}`,
        chargesTypeId: cId,
        rateTypeId: rId,
        name: picked.chargesType?.name || `Charge #${cId}`,
        rateLabel,
        rate: 0,
        units: isPerDay ? rentalDays : 1,
        taxable: Boolean(picked.taxable),
        isMandatory: Boolean(picked.isMandatory),
        applyOnClosing: Boolean(picked.applyOnClosing),
      },
    ]);
    setSelectedAddChargeId('');
  };

  // Customer ID: real ID for existing customers, 0 for new customers (registered via CreateBooking)
  const resolvedCustomerId =
    customerMode === 'existing' && customer.id && customer.id !== '—'
      ? parseInt(String(customer.id).replace(/\D/g, ''), 10) || 0
      : 0;

  // Exact Postman charges array (Base rental fee + optional add-ons from GetChargesSettings)
  const erpChargesPayload = [
    {
      order: 1,
      chargesTypeId: 1,
      rateTypeId: 1,
      rate: numericDailyRate,
      units: rentalDays,
      charges: baseCharges,
      applyOnClosing: false,
      isMandatory: true,
      accepted: true,
      included: false,
      excessRate: 0.0,
      limit: 0.0,
      discountPercent: numericDiscountPercent,
      chargesType: null,
      rateType: null,
      tariff: [],
      notes: 'Base rental charge',
      tax: baseTaxAmount,
      taxable: true,
    },
    ...computedExtraCharges.map((row) => ({
      order: row.order,
      chargesTypeId: row.chargesTypeId,
      rateTypeId: row.rateTypeId,
      rate: row.numericRate,
      units: row.numericUnits,
      charges: row.lineGross,
      applyOnClosing: row.applyOnClosing,
      isMandatory: row.isMandatory,
      accepted: true,
      included: false,
      excessRate: 0.0,
      limit: 0.0,
      discountPercent: 0.0,
      chargesType: null,
      rateType: null,
      tariff: [],
      notes: row.name,
      tax: row.lineTax,
      taxable: row.taxable,
    })),
  ];

  // Exact Postman Payload
  const bookingPayload: BookingTransactionPayload = {
    amount: totalCharges,
    skipBookingGewayPayment: skipGatewayPayment,
    currency: 'AED',
    booking: {
      locationId: Number(locationId) || 0,
      closingLocationId: Number(closingLocationId) || Number(locationId) || 0,
      bookingType: Number(bookingType) || 3,
      bookingRefNo: bookingRefNo,
      airline: airline ? airline.trim() : null,
      flightNo: flightNo ? flightNo.trim() : null,
      pickupLocationId: null,
      pickupLocationAddress: pickupAddress || '',
      bookingConfirmationNumber: bookingConfirmationNumber,
      notes: notes || '',
      startDate: startDate,
      endDate: endDate,
      tariffGroupId: Number(tariffGroupId) || 10239,
      tax: totalTaxAmount,
      taxPercent: taxPercent,
      terminal: terminal ? terminal.trim() : null,
      totalCharges: totalCharges,
      discount: discountAmount,
      advance: numericAdvance,
      customerId: resolvedCustomerId,
      customer: {
        email: email || '',
        firstName: firstName || '',
        lastName: lastName || '',
        mobileNo: mobileNo || '',
        nationality: nationality || '',
        dateOfBirth: dateOfBirth && dateOfBirth.trim()
          ? (dateOfBirth.includes('T') ? dateOfBirth : `${dateOfBirth}T00:00:00`)
          : null,
        gender: Number(gender) || 1,
        tariffCardId: Number((customer as any).tariffCardId) || 10026,
        tariffPlanId: Number((customer as any).tariffPlanId) || 10415,
        locationId: Number(locationId) || 0,
        address: {
          addressLine1: addressLine1 || '',
          city: city || '',
          country: country || '',
          zipCode: zipCode || '',
          state: state || '',
        },
      },
      charges: erpChargesPayload,
    },
  };

  const validateScheduleStep = (): boolean => {
    if (!locationId || Number(locationId) <= 0) {
      setScheduleStepError('Please select a Pickup Branch.');
      return false;
    }
    if (!closingLocationId || Number(closingLocationId) <= 0) {
      setScheduleStepError('Please select a Return Branch.');
      return false;
    }
    if (!startDate || !endDate || new Date(endDate) < new Date(startDate)) {
      setScheduleStepError('Return Date must be on or after Pickup Date.');
      return false;
    }
    setScheduleStepError(null);
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateScheduleStep()) {
      setActiveTab('schedule');
      return;
    }
    setIsSubmitting(true);
    setResultMessage(null);

    try {
      const res =
        bookingModalMode === 'update'
          ? await updateReservationBooking(bookingPayload)
          : await createReservationBooking(bookingPayload);
      setIsSubmitting(false);
      if (res.success) {
        setResultMessage({
          success: true,
          message: res.message,
          bookingNo: res.bookingNo,
        });
        setTimeout(() => {
          setIsCreateBookingOpen(false);
          setResultMessage(null);
        }, 1200);
      } else {
        console.warn('Booking transaction did not succeed:', res.message);
      }
    } catch (err) {
      setIsSubmitting(false);
      console.error('Failed to submit booking in ERP:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-2xs p-3 select-text animate-fade-in overflow-hidden">
      {/* Modal Card - Sized to comfortably fit all car rental reservation details */}
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200/80 w-full max-w-3xl lg:max-w-4xl h-[560px] max-h-[92vh] overflow-hidden my-auto flex flex-col">
        {/* Header - Fixed Blue theme */}
        <div className="px-5 py-2.5 bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 text-white flex items-center justify-between shadow-xs shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/20 border border-white/30 flex items-center justify-center text-white shadow-2xs">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-sm tracking-tight">
                  {bookingModalMode === 'update'
                    ? `Update Reservation • ${reservationQuote.quoteNo}`
                    : 'Create Reservation'}
                </h3>
              </div>
              <p className="text-[11px] text-blue-100 mt-0.5">
                {needsCustomerDetails ? (
                  <>
                    New Customer:{' '}
                    <span className="font-semibold text-white">
                      {[firstName, lastName].filter(Boolean).join(' ') || mobileNo || email || 'Enter details'}
                    </span>{' '}
                    <span className="text-blue-200">(Will register on booking)</span>
                  </>
                ) : (
                  <>
                    Customer:{' '}
                    <span className="font-semibold text-white">
                      {[firstName, lastName].filter(Boolean).join(' ') || email || 'Customer'}
                    </span>{' '}
                    (ID: <span className="font-mono font-bold text-white">{resolvedCustomerId}</span>)
                  </>
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            {/* <div className="text-right hidden sm:block bg-white/10 px-2.5 py-1 rounded-lg border border-white/15">
              <span className="block text-[9px] text-blue-100 uppercase font-semibold leading-none">Total Payable</span>
              <span className="font-mono font-bold text-emerald-300 text-xs">AED {totalCharges.toFixed(2)}</span>
            </div> */}
            <button
              onClick={() => setIsCreateBookingOpen(false)}
              className="text-white/80 hover:text-white hover:bg-white/15 p-1 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Segmented Step Navigation */}
        <div className="px-4 py-1.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('schedule')}
              className={`px-3 py-1 rounded-md font-semibold text-xs flex items-center space-x-1.5 transition-all cursor-pointer ${
                activeTab === 'schedule'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <span>Vehicle &amp; Schedule</span>
            </button>

            <ChevronRight className="w-3 h-3 text-slate-400" />

            <button
              type="button"
              onClick={() => {
                if (activeTab === 'schedule' && !validateScheduleStep()) return;
                setActiveTab('charges');
              }}
              className={`px-3 py-1 rounded-md font-semibold text-xs flex items-center space-x-1.5 transition-all cursor-pointer ${
                activeTab === 'charges'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <span>Rental Charges</span>
            </button>
          </div>

          <span className="text-[10px] font-mono font-bold text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
            {rentalDays} {rentalDays === 1 ? 'day' : 'days'}
          </span>
        </div>

        {/* Dynamic Content Form with Fixed Outer Height */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
          {/* Small message booking created on modal */}
          {resultMessage && resultMessage.success && (
            <div className="mx-4 mt-2.5 p-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg flex items-center space-x-2 text-xs font-semibold animate-fade-in shrink-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Booking created: <span className="font-mono font-bold text-emerald-950">{resultMessage.bookingNo || 'Confirmed'}</span></span>
            </div>
          )}

          {/* Scrollable Tab Content Container */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5 text-xs">

            {/* TAB 1: Vehicle & Schedule */}
            {activeTab === 'schedule' && (
              <div className="space-y-3 animate-fade-in">
                {/* Selected Vehicle Banner (Real API Data only) */}
                {selectedVehicle ? (
                  <div className="p-2.5 bg-gradient-to-r from-blue-50/70 via-slate-50 to-indigo-50/50 rounded-xl border border-blue-200/80 flex items-center justify-between shadow-2xs">
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-blue-600/10 border border-blue-200 flex items-center justify-center text-blue-700 shrink-0">
                        <Car className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center space-x-2 flex-wrap gap-y-0.5">
                          <h4 className="font-bold text-xs text-slate-900 truncate">
                            {selectedVehicle.tariffGroupTitle ||
                              [selectedVehicle.modelYear, selectedVehicle.make, selectedVehicle.model]
                                .filter(Boolean)
                                .join(' ') ||
                              selectedVehicle.plateNo}
                          </h4>
                          {selectedVehicle.vehicleGroupName && (
                            <span className="px-1.5 py-0.5 text-[9px] font-bold bg-blue-100 text-blue-800 rounded shrink-0">
                              {selectedVehicle.vehicleGroupName}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 flex items-center space-x-2">
                          <span className="font-mono">{selectedVehicle.plateNo}</span>
                          {selectedVehicle.locationName && (
                            <>
                              <span>•</span>
                              <span className="truncate">{selectedVehicle.locationName}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0 ml-2">
                      <span className="block text-[9px] text-slate-400 font-medium uppercase">Daily Rate</span>
                      <span className="font-mono font-bold text-xs text-blue-700">AED {numericDailyRate.toFixed(2)}/day</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between">
                    <div className="flex items-center space-x-2.5 text-slate-600 text-[11px]">
                      <Car className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>Booking by pickup/return branch &amp; schedule (no specific vehicle selected)</span>
                    </div>
                    <div className="text-right shrink-0 ml-2">
                      <span className="block text-[9px] text-slate-400 font-medium uppercase">Daily Rate</span>
                      <span className="font-mono font-bold text-xs text-blue-700">AED {numericDailyRate.toFixed(2)}/day</span>
                    </div>
                  </div>
                )}

                {scheduleStepError && (
                  <div className="p-2 bg-amber-50 border border-amber-300 text-amber-800 rounded-lg text-[11px] font-semibold flex items-center space-x-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{scheduleStepError}</span>
                  </div>
                )}

                {/* Pickup & Return Locations using controlled BranchDropdown */}
                <div className="grid grid-cols-2 gap-3">
                  <BranchDropdown
                    label="Pickup Branch *"
                    value={locationId}
                    locations={locations}
                    isLoading={isLoadingLocations}
                    onChange={(newId, loc) => {
                      setLocationId(newId);
                      if (!closingLocationId) setClosingLocationId(newId);
                      if (scheduleStepError) setScheduleStepError(null);
                      if (loc) {
                        const full = [loc.name, loc.area, loc.city].filter(Boolean).join(', ');
                        setPickupAddress(full);
                      }
                    }}
                  />

                  <BranchDropdown
                    label="Return Branch *"
                    value={closingLocationId}
                    locations={locations}
                    badge={locations.length > 0 ? `${locations.length} live branches` : undefined}
                    onChange={(newId) => {
                      setClosingLocationId(newId);
                      if (scheduleStepError) setScheduleStepError(null);
                    }}
                  />
                </div>

                {/* Pickup Address */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Pickup Address Details
                  </label>
                  <input
                    type="text"
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    placeholder="Pickup address"
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                  />
                </div>

                {/* Date & Time Grid - 4 Columns */}
                <div className="grid grid-cols-4 gap-3 p-3 bg-slate-50/80 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                      Pickup Date
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                      Pickup Time
                    </label>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                      Return Date
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                      Return Time
                    </label>
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800"
                    />
                  </div>
                </div>

             
                {/* Optional Flight Details (Matches Postman airline, flightNo, terminal) */}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Airline</label>
                    <input
                      type="text"
                      value={airline}
                      onChange={(e) => setAirline(e.target.value)}
                      placeholder="Airline"
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Flight No</label>
                    <input
                      type="text"
                      value={flightNo}
                      onChange={(e) => setFlightNo(e.target.value)}
                      placeholder="Flight number"
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Terminal</label>
                    <input
                      type="text"
                      value={terminal}
                      onChange={(e) => setTerminal(e.target.value)}
                      placeholder="Terminal"
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Reservation Notes
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Reservation notes"
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>
            )}

            {/* TAB 2: Rental Charges (Matching Postman CreateBooking Schema) */}
            {activeTab === 'charges' && (
              <div className="space-y-3.5 animate-fade-in pb-2">
                {/* Tariff Inputs - Clean 4 Columns */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Base Rate / Day (AED)</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={dailyRate}
                      onChange={(e) => setDailyRate(e.target.value)}
                      onBlur={() => {
                        if (dailyRate === '' || Number(dailyRate) < 0) setDailyRate(0);
                      }}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-blue-700 focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Rental Duration</label>
                    <div className="w-full px-2.5 py-1.5 bg-slate-100 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-700 flex items-center justify-between">
                      <span>{rentalDays} {rentalDays === 1 ? 'day' : 'days'}</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Discount (%)</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      max="100"
                      placeholder="0"
                      value={discountPercent}
                      onChange={(e) => setDiscountPercent(e.target.value)}
                      onBlur={() => {
                        if (discountPercent === '' || Number(discountPercent) < 0) setDiscountPercent(0);
                      }}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-amber-700 focus:ring-2 focus:ring-amber-100 focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Advance (AED)</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      placeholder="0"
                      value={advanceAmount}
                      onChange={(e) => setAdvanceAmount(e.target.value)}
                      onBlur={() => {
                        if (advanceAmount === '' || Number(advanceAmount) < 0) setAdvanceAmount(0);
                      }}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-emerald-700 focus:ring-2 focus:ring-emerald-100 focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Charge Line Item Table matching Postman payload charges[] */}
                <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                  <div className="bg-slate-100/80 px-3 py-1.5 border-b border-slate-200 font-bold text-[11px] text-slate-700 flex flex-wrap items-center justify-between gap-2">
                    <span>Charge Items ({1 + computedExtraCharges.length})</span>
                    {availableOptionalCharges.length > 0 && (
                      <div className="flex items-center space-x-1.5">
                        <select
                          value={selectedAddChargeId}
                          onChange={(e) => setSelectedAddChargeId(e.target.value)}
                          className="px-2 py-1 bg-white border border-slate-300 rounded text-[11px] font-normal text-slate-700 focus:outline-none focus:border-blue-500"
                        >
                          <option value="">Add optional charge</option>
                          {availableOptionalCharges.map((item) => {
                            const cId = item.chargesType?.id || item.chargesTypeId;
                            const label = item.chargesType?.name || `Charge #${cId}`;
                            const unit = item.rateType?.name ? ` (${item.rateType.name})` : '';
                            return (
                              <option key={cId} value={String(cId)}>
                                {label}{unit}
                              </option>
                            );
                          })}
                        </select>
                        <button
                          type="button"
                          onClick={handleAddOptionalCharge}
                          disabled={!selectedAddChargeId}
                          className="px-2 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white rounded text-[10px] font-semibold flex items-center space-x-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add</span>
                        </button>
                      </div>
                    )}
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[10px] font-bold text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-3">Description</th>
                        <th className="py-2 px-3">Rate (AED)</th>
                        <th className="py-2 px-3">Units</th>
                        <th className="py-2 px-3">Discount / Tax</th>
                        <th className="py-2 px-3 text-right">Line Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      <tr>
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-slate-900 block">Base Rental Fee (Rent)</span>
                          <span className="text-[10px] text-slate-400">Mandatory • Taxable</span>
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-800">AED {numericDailyRate.toFixed(2)}/d</td>
                        <td className="py-2.5 px-3 font-mono text-slate-700">{rentalDays}</td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center space-x-1">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="any"
                              placeholder="0"
                              value={discountPercent}
                              onChange={(e) => setDiscountPercent(e.target.value)}
                              onBlur={() => {
                                if (discountPercent === '' || Number(discountPercent) < 0) setDiscountPercent(0);
                              }}
                              className="w-16 px-1.5 py-0.5 bg-white border border-slate-300 rounded text-xs font-mono font-bold text-amber-700 text-center focus:ring-1 focus:ring-amber-500"
                            />
                            <span className="text-[11px] text-slate-500 font-bold">%</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-blue-700">
                          AED {(discountedBase + baseTaxAmount).toFixed(2)}
                        </td>
                      </tr>

                      {computedExtraCharges.map((row) => (
                        <tr key={row.key}>
                          <td className="py-2 px-3">
                            <span className="font-semibold text-slate-800 block">{row.name}</span>
                            <span className="text-[10px] text-slate-400">
                              {row.rateLabel} • {row.taxable ? 'Taxable' : 'Non-taxable'}
                            </span>
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={row.rate}
                              onChange={(e) =>
                                setExtraCharges((prev) =>
                                  prev.map((item) =>
                                    item.key === row.key ? { ...item, rate: e.target.value } : item
                                  )
                                )
                              }
                              className="w-20 px-1.5 py-0.5 bg-white border border-slate-300 rounded text-xs font-mono font-semibold text-slate-800"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              min="1"
                              step="1"
                              value={row.units}
                              onChange={(e) =>
                                setExtraCharges((prev) =>
                                  prev.map((item) =>
                                    item.key === row.key ? { ...item, units: e.target.value } : item
                                  )
                                )
                              }
                              className="w-14 px-1.5 py-0.5 bg-white border border-slate-300 rounded text-xs font-mono text-slate-700"
                            />
                          </td>
                          <td className="py-2 px-3 text-[11px] font-mono text-slate-500">
                            {row.taxable ? `VAT AED ${row.lineTax.toFixed(2)}` : 'No VAT'}
                          </td>
                          <td className="py-2 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center space-x-2">
                              <span className="font-mono font-bold text-slate-800">
                                AED {row.lineTotal.toFixed(2)}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setExtraCharges((prev) => prev.filter((item) => item.key !== row.key))
                                }
                                className="p-0.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                                title="Remove charge"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Breakdown Summary Card */}
                <div className="p-3 bg-slate-50/90 rounded-xl border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Gross Rental Charge ({rentalDays}d × AED {numericDailyRate.toFixed(2)}):</span>
                    <span className="font-mono font-semibold">AED {baseCharges.toFixed(2)}</span>
                  </div>
                  {extraGrossTotal > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>Additional Charges ({computedExtraCharges.length}):</span>
                      <span className="font-mono font-semibold">AED {extraGrossTotal.toFixed(2)}</span>
                    </div>
                  )}
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-amber-700">
                      <span>Discount Amount ({numericDiscountPercent}%):</span>
                      <span className="font-mono font-semibold">-AED {discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-600">
                    <span>VAT ({taxPercent}%):</span>
                    <span className="font-mono font-semibold">AED {totalTaxAmount.toFixed(2)}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-300 flex justify-between items-center text-sm font-bold text-slate-900">
                    <span>Total Payable:</span>
                    <span className="font-mono text-blue-700 text-lg">AED {totalCharges.toFixed(2)}</span>
                  </div>
                  {numericAdvance > 0 && (
                    <>
                      <div className="flex justify-between text-emerald-700">
                        <span>Advance Paid:</span>
                        <span className="font-mono font-semibold">-AED {numericAdvance.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-slate-800">
                        <span>Balance Due:</span>
                        <span className="font-mono">AED {balanceDue.toFixed(2)}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Pinned Footer Navigation & Actions */}
          <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50/80 flex items-center justify-between shrink-0">
            {/* Step navigation shortcuts */}
            <div className="flex items-center space-x-1.5">
              {activeTab === 'schedule' && (
                <button
                  type="button"
                  onClick={() => {
                    if (validateScheduleStep()) setActiveTab('charges');
                  }}
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-xs flex items-center space-x-1.5 cursor-pointer transition-colors shadow-2xs"
                >
                  <span>Next: Rental Charges</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}

              {activeTab === 'charges' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('schedule')}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-xs flex items-center space-x-1 cursor-pointer transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Schedule</span>
                </button>
              )}
            </div>

            {/* Main Action Buttons: Create Booking ONLY on the LAST step ('charges') */}
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setIsCreateBookingOpen(false)}
                className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg text-xs cursor-pointer transition-colors"
              >
                {resultMessage?.success ? 'Close' : 'Cancel'}
              </button>

              {activeTab === 'charges' && (
                <button
                  type="submit"
                  disabled={isSubmitting || Boolean(resultMessage?.success)}
                  className={`px-4 py-1.5 ${
                    resultMessage?.success
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white shadow-xs'
                  } font-bold rounded-lg text-xs flex items-center space-x-1.5 cursor-pointer transition-all`}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Loading...</span>
                    </>
                  ) : resultMessage?.success ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Booking Created!</span>
                    </>
                  ) : (
                    <>
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{bookingModalMode === 'update' ? 'Update Reservation' : 'Create Booking'}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
