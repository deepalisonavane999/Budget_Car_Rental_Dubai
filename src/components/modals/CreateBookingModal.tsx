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
  Copy,
  Sparkles,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { DateTimePicker } from '../common/DateTimePicker';
import { CompactSearchDropdown } from '../common/CompactSearchDropdown';
import {
  apiService,
  BookingTransactionPayload,
  LocationItem,
  RATE_TYPES_ENUM,
  RateTypeId,
  VehicleItem,
} from '../../services/apiService';
import { generateTimestampId } from '../../utils/idGenerator';

const getRateTypeMeta = (id: number) =>
  RATE_TYPES_ENUM.find((r) => r.id === id) || RATE_TYPES_ENUM[0];

const normalizeRateTypeId = (id?: number | null): RateTypeId => {
  if (id === 1 || id === 2 || id === 3 || id === 6) return id;
  return 1;
};

const calcUnitsForRateType = (rateTypeId: number, days: number, tariffMonths?: number | null): number => {
  if (rateTypeId === 2) return Math.max(1, Math.ceil(days / 7));
  if (rateTypeId === 3) return tariffMonths && tariffMonths > 0 ? tariffMonths : Math.max(1, Math.ceil(days / 30));
  if (rateTypeId === 6) return 1;
  return Math.max(1, days);
};

// Controlled Branch Dropdown with fixed max-height (Never spills over the modal)
interface BranchDropdownProps {
  label: string;
  required?: boolean;
  value: number;
  locations: LocationItem[];
  isLoading?: boolean;
  badge?: string;
  onChange: (locationId: number, locationItem?: LocationItem) => void;
}

const BranchDropdown: React.FC<BranchDropdownProps> = ({
  label,
  required,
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
        <label className="block text-[11px] font-bold text-slate-700">
          {label}
          {required && <span className="text-rose-500"> *</span>}
        </label>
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
    setSelectedVehicle,
    setHasSelectedVehicle,
    reservationQuote,
    locations,
    vehicleGroups,
    setVehicleGroups,
    chargesSettings,
    fetchLocations,
    fetchChargesSettings,
    createReservationBooking,
    updateReservationBooking,
    confirmReservationBooking,
    cancelReservationBooking,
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

  // Location & Schedule (empty by default for new bookings; populated in useEffect when updating an existing booking)
  const [locationId, setLocationId] = useState<number>(0);
  const [closingLocationId, setClosingLocationId] = useState<number>(0);
  const [pickupAddress, setPickupAddress] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [startTime, setStartTime] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [endTime, setEndTime] = useState<string>('');

  // Optional Flight Information (Matches Postman airline, flightNo, terminal)
  const [flightNo, setFlightNo] = useState<string>('');
  const [airline, setAirline] = useState<string>('');
  const [terminal, setTerminal] = useState<string>('');

  // Booking Type & Background Auto-generated References
  const [bookingType] = useState<number>(3); // 3 = Corporate / Web Portal
  const [bookingRefNo, setBookingRefNo] = useState<string>(() => generateTimestampId('REF'));
  const [bookingConfirmationNumber, setBookingConfirmationNumber] = useState<string>(() =>
    generateTimestampId('CONF')
  );
  const [skipGatewayPayment] = useState<boolean>(true);
  const [notes, setNotes] = useState<string>('');

  // Tariff & Financials (RateTypesEnum + LoadTariff + GetChargesSettings)
  const initialTariffGroupId =
    Number((reservationQuote as any).tariffGroupId) ||
    Number((reservationQuote.vehicle as any)?.tariffGroupId) ||
    Number((customer as any).tariffGroupId) ||
    10239;
  const [tariffGroupId, setTariffGroupId] = useState<number>(initialTariffGroupId);
  const [vehicleGroupId, setVehicleGroupId] = useState<number>(
    Number(selectedVehicle?.vehicleGroupId) || 0
  );
  const [baseRateTypeId, setBaseRateTypeId] = useState<RateTypeId>(1);
  const [loadedTariffCardId, setLoadedTariffCardId] = useState<number | null>(null);
  const [loadedTariffPlanId, setLoadedTariffPlanId] = useState<number | null>(null);
  const [tariffDays, setTariffDays] = useState<number | null>(null);
  const [tariffMonths, setTariffMonths] = useState<number | null>(null);
  const [baseExcessRate, setBaseExcessRate] = useState<number>(0);
  const [baseLimit, setBaseLimit] = useState<number>(0);
  const [isLoadingTariff, setIsLoadingTariff] = useState<boolean>(false);
  const [tariffStatusMsg, setTariffStatusMsg] = useState<string | null>(null);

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
    rateTypeId: RateTypeId;
    name: string;
    rate: string | number;
    units: string | number;
    taxable: boolean;
    isMandatory: boolean;
    applyOnClosing: boolean;
    included: boolean;
    accepted: boolean;
    excessRate: number;
    limit: number;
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

  // Submission & 2-Step Confirmation State ('form' -> 'pending_confirm' -> 'confirmed' | 'cancelled')
  type BookingStage = 'form' | 'pending_confirm' | 'confirmed' | 'cancelled';
  interface CreatedBookingSummary {
    customerName: string;
    vehicleLabel: string;
    pickupBranch: string;
    returnBranch: string;
    startDate: string;
    startTime: string;
    endDate: string;
    endTime: string;
    effectiveDays: number;
    rateTypeLabel: string;
    rateShortLabel: string;
    dailyRate: number;
    baseCharges: number;
    taxPercent: number;
    totalTaxAmount: number;
    totalCharges: number;
  }
  const [bookingStage, setBookingStage] = useState<BookingStage>('form');
  const [createdSummary, setCreatedSummary] = useState<CreatedBookingSummary | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [pendingBookingNo, setPendingBookingNo] = useState<string>('');
  const [pendingConfirmationNo, setPendingConfirmationNo] = useState<string>('');
  const [copiedBookingNo, setCopiedBookingNo] = useState(false);
  const [resultMessage, setResultMessage] = useState<{ success: boolean; message: string; bookingNo?: string } | null>(null);
  const [attachedVehicle, setAttachedVehicle] = useState<VehicleItem | null>(selectedVehicle);
  const wasOpenRef = useRef<boolean>(false);
  const lastAutoFilledLocationIdRef = useRef<number>(0);

  // Synchronize with active customer & selected vehicle ONLY when drawer transitions closed -> open
  useEffect(() => {
    if (!isCreateBookingOpen) {
      wasOpenRef.current = false;
      lastAutoFilledLocationIdRef.current = 0;
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;
    setAttachedVehicle(selectedVehicle);

    // 1. Fetch live Locations and Charge Settings from ERP on drawer open
      if (locations.length === 0) {
        setIsLoadingLocations(true);
        fetchLocations().finally(() => setIsLoadingLocations(false));
      }
      if (chargesSettings.length === 0) {
        fetchChargesSettings();
      }
      apiService.getVehicleGroups(1, 100).then((res) => {
        if (res.success && res.result?.items?.length) {
          setVehicleGroups(res.result.items);
        }
      });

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

      const isUpdateMode = bookingModalMode === 'update';

      // Branch & Schedule initialization:
      // - Create mode: start clean (only use selectedVehicle's branch/group if explicitly picked from availability)
      // - Update mode: prefill from existing reservationQuote
      if (isUpdateMode) {
        if (selectedVehicle?.locationId) {
          setLocationId(selectedVehicle.locationId);
          setClosingLocationId(selectedVehicle.locationId);
        } else if (reservationQuote.pickupLocationId) {
          setLocationId(reservationQuote.pickupLocationId);
          setClosingLocationId(reservationQuote.returnLocationId || reservationQuote.pickupLocationId);
        } else if (customer.locationId) {
          setLocationId(customer.locationId);
          setClosingLocationId(customer.locationId);
        } else {
          setLocationId(0);
          setClosingLocationId(0);
        }
      } else if (selectedVehicle?.locationId) {
        setLocationId(selectedVehicle.locationId);
        setClosingLocationId(0);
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

      if (isUpdateMode && reservationQuote) {
        setPickupAddress(
          reservationQuote.pickupLocation && reservationQuote.pickupLocation !== '—'
            ? reservationQuote.pickupLocation
            : ''
        );
        setStartDate(
          reservationQuote.pickupDate && reservationQuote.pickupDate !== '—'
            ? parseSafeDate(reservationQuote.pickupDate, 0)
            : ''
        );
        setEndDate(
          reservationQuote.returnDate && reservationQuote.returnDate !== '—'
            ? parseSafeDate(reservationQuote.returnDate, 2)
            : ''
        );
        setStartTime(
          reservationQuote.pickupTime && reservationQuote.pickupTime !== '—'
            ? reservationQuote.pickupTime
            : ''
        );
        setEndTime(
          reservationQuote.returnTime && reservationQuote.returnTime !== '—'
            ? reservationQuote.returnTime
            : ''
        );
        if (reservationQuote.quoteBreakdown?.rentalCharges && reservationQuote.rentalDays) {
          const calculatedRate = Math.round(
            reservationQuote.quoteBreakdown.rentalCharges / reservationQuote.rentalDays
          );
          setDailyRate(calculatedRate > 0 ? calculatedRate : 0);
        } else {
          setDailyRate(0);
        }
        const quoteTariffId =
          Number(selectedVehicle?.tariffGroupId) ||
          Number((reservationQuote as any).tariffGroupId) ||
          Number((reservationQuote.vehicle as any)?.tariffGroupId) ||
          Number((customer as any).tariffGroupId) ||
          10239;
        setTariffGroupId(quoteTariffId);
        setNotes((reservationQuote as any).notes || '');
      } else {
        // Fresh Create Booking — do not copy dates, notes, or rate from any previous booking
        if (selectedVehicle?.locationId) {
          const matchedLoc = locations.find((l) => l.id === selectedVehicle.locationId);
          if (matchedLoc) {
            const full = [matchedLoc.name, matchedLoc.area, matchedLoc.city].filter(Boolean).join(', ');
            setPickupAddress(full);
            lastAutoFilledLocationIdRef.current = matchedLoc.id;
          } else {
            setPickupAddress('');
            lastAutoFilledLocationIdRef.current = 0;
          }
        } else {
          setPickupAddress('');
          lastAutoFilledLocationIdRef.current = 0;
        }
        setStartDate('');
        setEndDate('');
        setStartTime('');
        setEndTime('');
        setNotes('');
        setDailyRate(0);
        const freshTariffId =
          Number(selectedVehicle?.tariffGroupId) ||
          Number((customer as any).tariffGroupId) ||
          10239;
        setTariffGroupId(freshTariffId);
      }

      setResultMessage(null);
      setScheduleStepError(null);
      setBookingStage('form');
      setCreatedSummary(null);
      setPendingBookingNo('');
      setPendingConfirmationNo('');
      setBookingRefNo(generateTimestampId('REF'));
      setBookingConfirmationNumber(
        isUpdateMode && (reservationQuote as any).bookingConfirmationNumber
          ? (reservationQuote as any).bookingConfirmationNumber
          : generateTimestampId('CONF')
      );
      setIsConfirming(false);
      setIsCancelling(false);
      setShowCancelConfirm(false);
      setCopiedBookingNo(false);
      setExtraCharges([]);
      setSelectedAddChargeId('');
      setAdvanceAmount(0);
      setAirline('');
      setFlightNo('');
      setTerminal('');
      setBaseRateTypeId(1);
      setVehicleGroupId(
        Number(selectedVehicle?.vehicleGroupId) ||
          (isUpdateMode ? Number((reservationQuote as any).vehicleGroupId) || 0 : 0)
      );
      setLoadedTariffCardId(null);
      setLoadedTariffPlanId(null);
      setTariffDays(null);
      setTariffMonths(null);
      setBaseExcessRate(0);
      setBaseLimit(0);
      setTariffStatusMsg(null);
  }, [
    isCreateBookingOpen,
    bookingModalMode,
    customer,
    customerMode,
    needsCustomerDetails,
    selectedVehicle,
    reservationQuote,
    locations.length,
    vehicleGroups.length,
    chargesSettings.length,
    fetchLocations,
    fetchChargesSettings,
    setVehicleGroups,
  ]);

  // Populate Pickup Address Details once live locations load when Pickup Branch is prefilled (e.g., from Vehicle Availability)
  useEffect(() => {
    if (!isCreateBookingOpen) return;
    if (!locationId) {
      lastAutoFilledLocationIdRef.current = 0;
      return;
    }
    if (locations.length === 0 || lastAutoFilledLocationIdRef.current === locationId) return;
    const matchedLoc = locations.find((l) => l.id === locationId);
    if (matchedLoc) {
      if (!pickupAddress) {
        const full = [matchedLoc.name, matchedLoc.area, matchedLoc.city].filter(Boolean).join(', ');
        setPickupAddress(full);
      }
      lastAutoFilledLocationIdRef.current = locationId;
    }
  }, [isCreateBookingOpen, locationId, locations, pickupAddress]);

  const skipTariffAutoLoadKeyRef = useRef<string | null>(null);

  // Auto-load live tariff whenever branch, vehicle group, rate type, or schedule changes
  useEffect(() => {
    if (!isCreateBookingOpen || bookingStage !== 'form') return;

    const targetLocationId = Number(locationId) || 0;
    const targetVehicleGroupId = Number(vehicleGroupId) || Number(attachedVehicle?.vehicleGroupId) || 0;
    if (!targetLocationId || !targetVehicleGroupId || !startDate || !endDate) {
      setLoadedTariffCardId(null);
      setLoadedTariffPlanId(null);
      setTariffDays(null);
      setTariffMonths(null);
      setDailyRate(0);
      setBaseExcessRate(0);
      setBaseLimit(0);
      setExtraCharges([]);
      setTariffStatusMsg('Select Pickup Branch, Vehicle Group, and dates to load tariff.');
      return;
    }

    const sDateTime = `${startDate}T${startTime || '00:00'}:00`;
    const eDateTime = `${endDate}T${endTime || '00:00'}:00`;
    const sMs = new Date(sDateTime).getTime();
    const eMs = new Date(eDateTime).getTime();
    if (isNaN(sMs) || isNaN(eMs) || eMs <= sMs) {
      setLoadedTariffCardId(null);
      setLoadedTariffPlanId(null);
      setTariffDays(null);
      setTariffMonths(null);
      setDailyRate(0);
      setBaseExcessRate(0);
      setBaseLimit(0);
      setExtraCharges([]);
      setTariffStatusMsg('Return Date & Time must be after Pickup Date & Time.');
      return;
    }

    const requestKey = `${targetLocationId}|${targetVehicleGroupId}|${baseRateTypeId}|${sDateTime}|${eDateTime}`;
    if (skipTariffAutoLoadKeyRef.current === requestKey) {
      skipTariffAutoLoadKeyRef.current = null;
      return;
    }

    let cancelled = false;

    const timer = setTimeout(async () => {
      setIsLoadingTariff(true);
      setTariffStatusMsg(null);
      try {
        const res = await apiService.loadTariff({
          StartDate: sDateTime,
          EndDate: eDateTime,
          LocationId: targetLocationId,
          VehicleGroupId: targetVehicleGroupId,
          RateTypeId: baseRateTypeId,
        });
        if (cancelled) return;

        if (res.success && res.result?.tariffFound) {
          const t = res.result;
          setLoadedTariffCardId(t.tariffCardId ?? null);
          setLoadedTariffPlanId(t.tariffPlanId ?? null);
          setTariffDays(t.days ?? null);
          setTariffMonths(t.months ?? null);

          const apiCharges = Array.isArray(t.charges) ? t.charges : [];
          const baseCharge = apiCharges.find((c) => c.chargesTypeId === 1);
          if (baseCharge) {
            const resolvedRateType = normalizeRateTypeId(baseCharge.rateTypeId || baseRateTypeId);
            if (resolvedRateType !== baseRateTypeId) {
              skipTariffAutoLoadKeyRef.current = `${targetLocationId}|${targetVehicleGroupId}|${resolvedRateType}|${sDateTime}|${eDateTime}`;
              setBaseRateTypeId(resolvedRateType);
            }
            setDailyRate(Number(baseCharge.rate || 0));
            setBaseExcessRate(Number(baseCharge.excessRate || 0));
            setBaseLimit(Number(baseCharge.limit || 0));
          } else {
            setDailyRate(0);
            setBaseExcessRate(0);
            setBaseLimit(0);
          }

          // Optional add-on charges hidden per request; keep base rental charge only
          setExtraCharges([]);
          setTariffStatusMsg(null);
        } else {
          setLoadedTariffCardId(null);
          setLoadedTariffPlanId(null);
          setTariffDays(null);
          setTariffMonths(null);
          setDailyRate(0);
          setBaseExcessRate(0);
          setBaseLimit(0);
          setExtraCharges([]);
          setTariffStatusMsg(
            res.error || 'No tariff found for this branch, vehicle group, and rate type.'
          );
        }
      } catch {
        if (!cancelled) {
          setTariffStatusMsg('Unable to load tariff rates right now.');
        }
      } finally {
        if (!cancelled) {
          setIsLoadingTariff(false);
        }
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    isCreateBookingOpen,
    bookingStage,
    locationId,
    vehicleGroupId,
    attachedVehicle?.vehicleGroupId,
    baseRateTypeId,
    startDate,
    startTime,
    endDate,
    endTime,
  ]);

  if (!isCreateBookingOpen) return null;

  // Calculate billable Total Days (prefers exact days returned by LoadTariff API when available)
  const startDateTime = startDate ? `${startDate}T${startTime || '00:00'}:00` : '';
  const endDateTime = endDate ? `${endDate}T${endTime || '00:00'}:00` : '';
  const startMs = startDateTime ? new Date(startDateTime).getTime() : NaN;
  const endMs = endDateTime ? new Date(endDateTime).getTime() : NaN;
  const hasValidDates = Boolean(startDate && endDate && !isNaN(startMs) && !isNaN(endMs) && endMs > startMs);
  const diffMs = hasValidDates && endMs > startMs ? endMs - startMs : 0;
  const rentalDays = hasValidDates ? Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24))) : 0;

  const baseRateMeta = getRateTypeMeta(baseRateTypeId);
  const effectiveDays = hasValidDates
    ? tariffDays && tariffDays > 0
      ? tariffDays
      : rentalDays
    : 0;
  const baseUnits = hasValidDates ? calcUnitsForRateType(baseRateTypeId, effectiveDays, tariffMonths) : 0;

  // Load live Tariff Card, Plan & Charges from LoadTariff API
  const handleLoadTariff = async (overrideRateTypeId?: RateTypeId) => {
    const targetRateType = overrideRateTypeId ?? baseRateTypeId;
    const targetLocationId = Number(locationId) || 0;
    const targetVehicleGroupId = Number(vehicleGroupId) || Number(attachedVehicle?.vehicleGroupId) || 0;

    if (!targetLocationId || !targetVehicleGroupId || !startDate || !endDate) {
      setTariffStatusMsg('Select Pickup Branch, Vehicle Group, and dates to load tariff rates.');
      return;
    }

    setIsLoadingTariff(true);
    setTariffStatusMsg(null);
    try {
      const res = await apiService.loadTariff({
        StartDate: startDateTime,
        EndDate: endDateTime,
        LocationId: targetLocationId,
        VehicleGroupId: targetVehicleGroupId,
        RateTypeId: targetRateType,
      });

      if (res.success && res.result?.tariffFound) {
        const t = res.result;
        setLoadedTariffCardId(t.tariffCardId ?? null);
        setLoadedTariffPlanId(t.tariffPlanId ?? null);
        setTariffDays(t.days ?? null);
        setTariffMonths(t.months ?? null);

        const apiCharges = Array.isArray(t.charges) ? t.charges : [];
        const baseCharge = apiCharges.find((c) => c.chargesTypeId === 1);

        if (baseCharge) {
          const resolvedBaseRateType = normalizeRateTypeId(baseCharge.rateTypeId || targetRateType);
          setBaseRateTypeId(resolvedBaseRateType);
          setDailyRate(Number(baseCharge.rate || 0));
          setBaseExcessRate(Number(baseCharge.excessRate || 0));
          setBaseLimit(Number(baseCharge.limit || 0));
        }

        // Optional add-on charges from LoadTariff — strictly UNCHECKED (0) by default like Speed Auto
        const otherCharges: ExtraChargeRow[] = apiCharges
          .filter((c) => c.chargesTypeId !== 1)
          .map((c, idx) => {
            const matchedSetting = chargesSettings.find(
              (s) => (s.chargesType?.id || s.chargesTypeId) === c.chargesTypeId
            );
            const rType = normalizeRateTypeId(c.rateTypeId || targetRateType);
            const units =
              c.units && c.units > 0
                ? c.units
                : calcUnitsForRateType(rType, t.days || rentalDays, t.months);
            const mandatory = Boolean(c.isMandatory || matchedSetting?.isMandatory);
            const included = Boolean(c.included);
            return {
              key: `tariff-${c.chargesTypeId}-${idx}`,
              chargesTypeId: c.chargesTypeId,
              rateTypeId: rType,
              name:
                c.chargesType?.name ||
                matchedSetting?.chargesType?.name ||
                `Charge ${c.chargesTypeId}`,
              rate: Number(c.rate || 0),
              units,
              taxable: Boolean(c.taxable || matchedSetting?.taxable),
              isMandatory: mandatory,
              applyOnClosing: Boolean(c.applyOnClosing || matchedSetting?.applyOnClosing),
              included,
              accepted: mandatory || included,
              excessRate: Number(c.excessRate || 0),
              limit: Number(c.limit || 0),
            };
          });

        setExtraCharges(otherCharges);
        setTariffStatusMsg(null);
      } else {
        setExtraCharges([]);
        setTariffStatusMsg(
          res.error || 'No tariff found for this branch, vehicle group, and rate type.'
        );
      }
    } catch {
      setTariffStatusMsg('Unable to load tariff rates right now.');
    } finally {
      setIsLoadingTariff(false);
    }
  };

  // Financial Calculations strictly matching Postman CreateBooking / UpdateBooking API
  const numericDailyRate = Math.max(0, Number(dailyRate) || 0);
  const numericDiscountPercent = Math.max(0, Math.min(100, Number(discountPercent) || 0));
  const numericAdvance = Math.max(0, Number(advanceAmount) || 0);

  const baseCharges = Number((numericDailyRate * baseUnits).toFixed(2));
  const discountAmount = Number(((baseCharges * numericDiscountPercent) / 100).toFixed(2));
  const discountedBase = Math.max(0, baseCharges - discountAmount);
  const baseTaxAmount = Number(((discountedBase * taxPercent) / 100).toFixed(2));

  const computedExtraCharges = extraCharges.map((row, idx) => {
    const r = Math.max(0, Number(row.rate) || 0);
    const u = Math.max(1, Number(row.units) || 1);
    const isBillable = row.accepted && !row.included;
    const lineGross = isBillable ? Number((r * u).toFixed(2)) : 0;
    const lineTax = isBillable && row.taxable ? Number(((lineGross * taxPercent) / 100).toFixed(2)) : 0;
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
    const rId = normalizeRateTypeId(picked.rateType?.id || picked.rateTypeId || baseRateTypeId);
    setExtraCharges((prev) => [
      ...prev,
      {
        key: `${cId}-${Date.now()}`,
        chargesTypeId: cId,
        rateTypeId: rId,
        name: picked.chargesType?.name || `Charge ${cId}`,
        rate: 0,
        units: calcUnitsForRateType(rId, rentalDays, tariffMonths),
        taxable: Boolean(picked.taxable),
        isMandatory: Boolean(picked.isMandatory),
        applyOnClosing: Boolean(picked.applyOnClosing),
        included: false,
        accepted: true,
        excessRate: 0,
        limit: 0,
      },
    ]);
    setSelectedAddChargeId('');
  };

  // Customer ID: real ID for existing customers, 0 for new customers (registered via CreateBooking)
  const resolvedCustomerId =
    customerMode === 'existing' && customer.id && customer.id !== '—'
      ? parseInt(String(customer.id).replace(/\D/g, ''), 10) || 0
      : 0;

  // Exact Postman charges array (Base rental fee + accepted/included tariff/optional charges)
  const erpChargesPayload = [
    {
      order: 1,
      chargesTypeId: 1,
      rateTypeId: baseRateTypeId,
      rate: numericDailyRate,
      units: baseUnits,
      charges: baseCharges,
      applyOnClosing: false,
      isMandatory: true,
      accepted: true,
      included: false,
      excessRate: baseExcessRate,
      limit: baseLimit,
      discountPercent: numericDiscountPercent,
      chargesType: null,
      rateType: null,
      tariff: [],
      notes: 'Base rental charge',
      tax: baseTaxAmount,
      taxable: true,
    },
    ...computedExtraCharges
      .filter((row) => row.accepted || row.isMandatory || row.included)
      .map((row, idx) => ({
        order: idx + 2,
        chargesTypeId: row.chargesTypeId,
        rateTypeId: row.rateTypeId,
        rate: row.numericRate,
        units: row.numericUnits,
        charges: row.lineGross,
        applyOnClosing: row.applyOnClosing,
        isMandatory: row.isMandatory,
        accepted: row.accepted,
        included: row.included,
        excessRate: row.excessRate,
        limit: row.limit,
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
      bookingType:
        baseRateTypeId === 1 || baseRateTypeId === 2 || baseRateTypeId === 3
          ? baseRateTypeId
          : Number(bookingType) || 3,
      bookingRefNo: bookingRefNo,
      airline: airline ? airline.trim() : null,
      flightNo: flightNo ? flightNo.trim() : null,
      pickupLocationId: null,
      pickupLocationAddress: pickupAddress || '',
      bookingConfirmationNumber: bookingConfirmationNumber,
      notes: notes || '',
      startDate: startDateTime,
      endDate: endDateTime,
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
        tariffCardId: loadedTariffCardId || Number((customer as any).tariffCardId) || 10026,
        tariffPlanId: loadedTariffPlanId || Number((customer as any).tariffPlanId) || 10415,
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
    if (needsCustomerDetails || resolvedCustomerId <= 0) {
      setScheduleStepError('Please register the customer profile first using Add New Customer.');
      return false;
    }
    if (!vehicleGroupId && !attachedVehicle?.vehicleGroupId) {
      setScheduleStepError('Please select a Vehicle Group.');
      return false;
    }
    if (!locationId || Number(locationId) <= 0) {
      setScheduleStepError('Please select a Pickup Branch.');
      return false;
    }
    if (!closingLocationId || Number(closingLocationId) <= 0) {
      setScheduleStepError('Please select a Return Branch.');
      return false;
    }
    if (!startDate || !endDate) {
      setScheduleStepError('Please select Pickup Date & Time and Return Date & Time.');
      return false;
    }
    if (startDate < todayDateStr) {
      setScheduleStepError('Pickup Date cannot be in the past.');
      return false;
    }
    if (new Date(endDateTime) <= new Date(startDateTime)) {
      setScheduleStepError('Return Date & Time must be after Pickup Date & Time.');
      return false;
    }
    setScheduleStepError(null);
    return true;
  };

  const resetBookingForm = () => {
    setAttachedVehicle(null);
    setSelectedVehicle(null);
    setHasSelectedVehicle(false);
    setLocationId(0);
    setClosingLocationId(0);
    setPickupAddress('');
    lastAutoFilledLocationIdRef.current = 0;
    setStartDate('');
    setStartTime('');
    setEndDate('');
    setEndTime('');
    setNotes('');
    setVehicleGroupId(0);
    setBaseRateTypeId(1);
    setDailyRate(0);
    setDiscountPercent(0);
    setAdvanceAmount(0);
    setLoadedTariffCardId(null);
    setLoadedTariffPlanId(null);
    setTariffDays(null);
    setTariffMonths(null);
    setBaseExcessRate(0);
    setBaseLimit(0);
    setExtraCharges([]);
    setSelectedAddChargeId('');
    setAirline('');
    setFlightNo('');
    setTerminal('');
    setTariffStatusMsg(null);
    setScheduleStepError(null);
    setBookingRefNo(generateTimestampId('REF'));
    setBookingConfirmationNumber(generateTimestampId('CONF'));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateScheduleStep()) {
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
        if (bookingModalMode === 'update') {
          setResultMessage({
            success: true,
            message: res.message,
            bookingNo: res.bookingNo,
          });
          resetBookingForm();
          setTimeout(() => {
            setIsCreateBookingOpen(false);
            setResultMessage(null);
          }, 1200);
        } else {
          // Snapshot summary for Step 2 review, then immediately clear selected vehicle & form fields
          setCreatedSummary({
            customerName: [firstName, lastName].filter(Boolean).join(' ') || email || mobileNo || '—',
            vehicleLabel: attachedVehicle
              ? `${attachedVehicle.tariffGroupTitle || attachedVehicle.plateNo} (${selectedGroupLabel})`
              : `Group ${selectedGroupLabel}`,
            pickupBranch: pickupBranchName,
            returnBranch: returnBranchName,
            startDate,
            startTime,
            endDate,
            endTime,
            effectiveDays,
            rateTypeLabel: baseRateMeta.label,
            rateShortLabel: baseRateMeta.shortLabel,
            dailyRate: numericDailyRate,
            baseCharges,
            taxPercent,
            totalTaxAmount,
            totalCharges,
          });
          setPendingBookingNo(res.bookingNo || '');
          setPendingConfirmationNo((res as any).confirmationNo || bookingConfirmationNumber);
          resetBookingForm();
          setBookingStage('pending_confirm');
        }
      } else {
        setResultMessage({
          success: false,
          message: res.message || 'Unable to create booking right now.',
        });
      }
    } catch (err: any) {
      setIsSubmitting(false);
      setResultMessage({
        success: false,
        message: err?.message || 'Unable to create booking right now.',
      });
    }
  };

  const handleConfirmPendingBooking = async () => {
    if (!pendingBookingNo) return;
    setIsConfirming(true);
    setResultMessage(null);
    try {
      const res = await confirmReservationBooking(pendingBookingNo);
      if (res.success) {
        setBookingStage('confirmed');
      } else {
        setResultMessage({
          success: false,
          message: res.message || 'Unable to confirm booking right now.',
        });
      }
    } catch (err: any) {
      setResultMessage({
        success: false,
        message: err?.message || 'Unable to confirm booking right now.',
      });
    } finally {
      setIsConfirming(false);
    }
  };

  const handleCancelPendingBooking = async () => {
    if (!pendingBookingNo) return;
    setIsCancelling(true);
    setResultMessage(null);
    try {
      const res = await cancelReservationBooking(pendingBookingNo);
      if (res.success) {
        setShowCancelConfirm(false);
        setBookingStage('cancelled');
      } else {
        setResultMessage({
          success: false,
          message: res.message || 'Unable to cancel booking right now.',
        });
      }
    } catch (err: any) {
      setResultMessage({
        success: false,
        message: err?.message || 'Unable to cancel booking right now.',
      });
    } finally {
      setIsCancelling(false);
    }
  };

  const handleCopyBookingNo = (val: string) => {
    if (!val) return;
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedBookingNo(true);
    setTimeout(() => setCopiedBookingNo(false), 1500);
  };

  const pickupBranchName =
    locations.find((l) => l.id === Number(locationId))?.name || pickupAddress || '—';
  const returnBranchName =
    locations.find((l) => l.id === Number(closingLocationId))?.name || pickupBranchName;
  const selectedGroupLabel =
    vehicleGroups.find((vg) => vg.id === (Number(vehicleGroupId) || Number(attachedVehicle?.vehicleGroupId)))
      ?.name ||
    attachedVehicle?.vehicleGroupName ||
    '—';

  const nowLocal = new Date();
  const todayDateStr = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, '0')}-${String(nowLocal.getDate()).padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-2xs select-text animate-fade-in overflow-hidden">
      {/* Right Slide-Over Drawer (Full Height) */}
      <div className="bg-white w-full max-w-2xl h-full shadow-2xl border-l border-slate-200 overflow-hidden flex flex-col">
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
            {(() => {
              const displayDays =
                bookingStage !== 'form' && createdSummary ? createdSummary.effectiveDays : effectiveDays;
              return (
                <span className="text-[10px] font-mono font-bold text-blue-50 bg-white/15 px-2 py-0.5 rounded border border-white/20">
                  {displayDays} {displayDays === 1 ? 'day' : 'days'}
                </span>
              );
            })()}
            <button
              type="button"
              onClick={() => setIsCreateBookingOpen(false)}
              className="text-white/80 hover:text-white hover:bg-white/15 p-1 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Drawer Content: Either Form Stage OR Pending Confirm / Confirmed / Cancelled Stage */}
        {bookingStage !== 'form' ? (
          <div className="flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4 text-xs">
              {/* Status Banner */}
              {bookingStage === 'pending_confirm' && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center space-x-1.5 px-2 py-0.5 bg-amber-100 text-amber-800 border border-amber-300 rounded-full text-[10px] font-bold">
                      <Clock className="w-3 h-3" />
                      <span>Pending Confirmation</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyBookingNo(pendingConfirmationNo)}
                      className="inline-flex items-center space-x-1 px-2 py-0.5 bg-white hover:bg-amber-100/60 border border-amber-200 text-amber-900 rounded text-[10px] font-semibold cursor-pointer"
                    >
                      {copiedBookingNo ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy Confirmation</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      Booking Reference Created
                    </h4>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Review the summary below and click <strong>Confirm Booking</strong> to finalize this reservation.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <div className="bg-white px-3 py-2 rounded-lg border border-amber-200/80">
                      <span className="block text-[9px] uppercase tracking-wider text-slate-400 font-semibold">
                        Booking No
                      </span>
                      <span className="font-mono font-bold text-xs text-slate-900">
                        {pendingBookingNo || '—'}
                      </span>
                    </div>
                    <div className="bg-white px-3 py-2 rounded-lg border border-amber-200/80">
                      <span className="block text-[9px] uppercase tracking-wider text-slate-400 font-semibold">
                        Confirmation
                      </span>
                      <span className="font-mono font-bold text-xs text-slate-900">
                        {pendingConfirmationNo || '—'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {bookingStage === 'confirmed' && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center space-x-1.5 px-2 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-full text-[10px] font-bold">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Booking Confirmed</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyBookingNo(pendingConfirmationNo)}
                      className="inline-flex items-center space-x-1 px-2 py-0.5 bg-white hover:bg-emerald-100/60 border border-emerald-200 text-emerald-900 rounded text-[10px] font-semibold cursor-pointer"
                    >
                      {copiedBookingNo ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy Confirmation</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-emerald-950">
                      Reservation Finalized
                    </h4>
                   
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <div className="bg-white px-3 py-2 rounded-lg border border-emerald-200/80">
                      <span className="block text-[9px] uppercase tracking-wider text-slate-400 font-semibold">
                        Booking No
                      </span>
                      <span className="font-mono font-bold text-xs text-slate-900">
                        {pendingBookingNo || '—'}
                      </span>
                    </div>
                    <div className="bg-white px-3 py-2 rounded-lg border border-emerald-200/80">
                      <span className="block text-[9px] uppercase tracking-wider text-slate-400 font-semibold">
                        Confirmation
                      </span>
                      <span className="font-mono font-bold text-xs text-slate-900">
                        {pendingConfirmationNo || '—'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {bookingStage === 'cancelled' && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                  <span className="inline-flex items-center space-x-1 px-2 py-0.5 bg-rose-100 text-rose-700 border border-rose-200 rounded-full text-[10px] font-bold">
                    <span>Booking Cancelled</span>
                  </span>
                  <h4 className="text-sm font-bold text-slate-900 pt-1">
                    Booking {pendingBookingNo} has been cancelled
                  </h4>
                </div>
              )}

              {resultMessage && !resultMessage.success && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg flex items-start space-x-2 text-[11px]">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                  <span>{resultMessage.message}</span>
                </div>
              )}

              {/* Booking Summary Card */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                  Reservation Summary
                </div>
                <div className="p-3.5 space-y-2.5 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="block text-[10px] text-slate-400">Customer</span>
                      <span className="font-semibold text-slate-900">
                        {createdSummary?.customerName || [firstName, lastName].filter(Boolean).join(' ') || email || mobileNo || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400">Vehicle / Group</span>
                      <span className="font-semibold text-slate-900">
                        {createdSummary?.vehicleLabel ||
                          (attachedVehicle
                            ? `${attachedVehicle.tariffGroupTitle || attachedVehicle.plateNo} (${selectedGroupLabel})`
                            : `Group ${selectedGroupLabel}`)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400">Pickup</span>
                      <span className="font-semibold text-slate-800 block">
                        {createdSummary?.pickupBranch || pickupBranchName}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        {createdSummary ? `${createdSummary.startDate} ${createdSummary.startTime}` : `${startDate} ${startTime}`}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400">Return</span>
                      <span className="font-semibold text-slate-800 block">
                        {createdSummary?.returnBranch || returnBranchName}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        {createdSummary ? `${createdSummary.endDate} ${createdSummary.endTime}` : `${endDate} ${endTime}`}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400">Duration &amp; Type</span>
                      <span className="font-semibold text-slate-800">
                        {(() => {
                          const d = createdSummary ? createdSummary.effectiveDays : effectiveDays;
                          const lbl = createdSummary ? createdSummary.rateTypeLabel : baseRateMeta.label;
                          return `${d} ${d === 1 ? 'day' : 'days'} (${lbl})`;
                        })()}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400">Rate</span>
                      <span className="font-mono font-semibold text-slate-800">
                        AED {(createdSummary ? createdSummary.dailyRate : numericDailyRate).toFixed(2)}{' '}
                        {createdSummary ? createdSummary.rateShortLabel : baseRateMeta.shortLabel}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 space-y-1">
                    <div className="flex justify-between text-slate-600">
                      <span>Rent</span>
                      <span className="font-mono font-semibold">
                        AED {(createdSummary ? createdSummary.baseCharges : baseCharges).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-rose-600">
                      <span>VAT ({createdSummary ? createdSummary.taxPercent : taxPercent}%)</span>
                      <span className="font-mono font-semibold">
                        AED {(createdSummary ? createdSummary.totalTaxAmount : totalTaxAmount).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-1.5 border-t border-slate-200 text-sm font-bold text-slate-900">
                      <span>Total Charges</span>
                      <span className="font-mono text-blue-700">
                        AED {(createdSummary ? createdSummary.totalCharges : totalCharges).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Pinned Footer for Confirmation Stage */}
            <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50/80 flex items-center justify-between gap-2 shrink-0">
              {bookingStage === 'pending_confirm' ? (
                showCancelConfirm ? (
                  <div className="w-full flex items-center justify-between gap-2 animate-fade-in">
                    <span className="text-xs font-semibold text-rose-700">
                      Are you sure you want to cancel booking <span className="font-mono font-bold">{pendingBookingNo}</span>?
                    </span>
                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setShowCancelConfirm(false)}
                        disabled={isCancelling}
                        className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-50 text-slate-700 font-semibold rounded-lg text-xs cursor-pointer transition-colors"
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelPendingBooking}
                        disabled={isCancelling}
                        className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-bold rounded-lg text-xs cursor-pointer transition-colors"
                      >
                        {isCancelling ? 'Loading...' : 'Yes, Cancel'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowCancelConfirm(true)}
                      disabled={isCancelling || isConfirming}
                      className="px-3 py-1.5 bg-white border border-rose-200 hover:bg-rose-50 disabled:opacity-50 text-rose-700 font-semibold rounded-lg text-xs cursor-pointer transition-colors"
                    >
                      Cancel Booking
                    </button>

                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => setIsCreateBookingOpen(false)}
                        disabled={isConfirming || isCancelling}
                        className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 text-slate-700 font-semibold rounded-lg text-xs cursor-pointer transition-colors"
                      >
                        Confirm Later
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmPendingBooking}
                        disabled={isConfirming || isCancelling}
                        className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold rounded-lg text-xs flex items-center space-x-1.5 shadow-xs cursor-pointer transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isConfirming ? 'Loading...' : 'Confirm Booking'}</span>
                      </button>
                    </div>
                  </>
                )
              ) : (
                <div className="w-full flex justify-end">
                  <button
                    type="button"
                    onClick={() => setIsCreateBookingOpen(false)}
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs cursor-pointer transition-colors"
                  >
                    Done
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
          {resultMessage && (
            <div
              className={`mx-4 mt-2.5 p-2 rounded-lg flex items-center space-x-2 text-xs font-semibold animate-fade-in shrink-0 border ${
                resultMessage.success
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {resultMessage.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{resultMessage.message}</span>
            </div>
          )}

          {/* Scrollable Drawer Body (Schedule + Live Charges in one clean flow) */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 text-xs">
            <div className="space-y-3.5">
              {/* Vehicle & Schedule */}
              <div className="space-y-3">
                {/* Selected Vehicle Banner (Real API Data only — hidden when no vehicle selected or after Vehicle Group changes) */}
                {attachedVehicle && (
                  <div className="p-2.5 bg-gradient-to-r from-blue-50/70 via-slate-50 to-indigo-50/50 rounded-xl border border-blue-200/80 flex items-center justify-between shadow-2xs">
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-blue-600/10 border border-blue-200 flex items-center justify-center text-blue-700 shrink-0">
                        <Car className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center space-x-2 flex-wrap gap-y-0.5">
                          <h4 className="font-bold text-xs text-slate-900 truncate">
                            {attachedVehicle.tariffGroupTitle ||
                              [attachedVehicle.modelYear, attachedVehicle.make, attachedVehicle.model]
                                .filter(Boolean)
                                .join(' ') ||
                              attachedVehicle.plateNo}
                          </h4>
                          {attachedVehicle.vehicleGroupName && (
                            <span className="px-1.5 py-0.5 text-[9px] font-bold bg-blue-100 text-blue-800 rounded shrink-0">
                              {attachedVehicle.vehicleGroupName}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 flex items-center space-x-2">
                          <span className="font-mono">{attachedVehicle.plateNo}</span>
                          {attachedVehicle.locationName && (
                            <>
                              <span>•</span>
                              <span className="truncate">{attachedVehicle.locationName}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 shrink-0 ml-2">
                      <div className="text-right">
                        <span className="block text-[9px] text-slate-400 font-medium uppercase">
                          {baseRateMeta.label} Rate
                        </span>
                        <span className="font-mono font-bold text-xs text-blue-700">
                          AED {numericDailyRate.toFixed(2)} {baseRateMeta.shortLabel}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAttachedVehicle(null);
                          setSelectedVehicle(null);
                          setHasSelectedVehicle(false);
                        }}
                        title="Clear selected vehicle"
                        className="p-1 text-slate-400 hover:text-slate-700 hover:bg-white rounded-md transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {scheduleStepError && (
                  <div className="p-2 bg-amber-50 border border-amber-300 text-amber-800 rounded-lg text-[11px] font-semibold flex items-center space-x-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{scheduleStepError}</span>
                  </div>
                )}

                {/* Booking Type & Vehicle Group Row (Matches Speed Auto Type* & Vehicle Group*) */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Type <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={baseRateTypeId}
                      onChange={(e) => {
                        setBaseRateTypeId(normalizeRateTypeId(Number(e.target.value)));
                        setLoadedTariffCardId(null);
                      }}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    >
                      {RATE_TYPES_ENUM.filter((rt) => rt.id !== 6).map((rt) => (
                        <option key={rt.id} value={rt.id}>
                          {rt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Vehicle Group <span className="text-rose-500">*</span>
                    </label>
                    <CompactSearchDropdown
                      value={String(vehicleGroupId || attachedVehicle?.vehicleGroupId || '')}
                      placeholder="Select vehicle group"
                      searchPlaceholder="Search vehicle group..."
                      options={vehicleGroups.map((vg) => ({
                        value: String(vg.id),
                        label: vg.description ? `${vg.name} — ${vg.description}` : vg.name,
                      }))}
                      triggerClassName="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-800 flex items-center justify-between text-left hover:bg-white hover:border-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-colors cursor-pointer"
                      onChange={(val) => {
                        const nextGroupId = Number(val) || 0;
                        setVehicleGroupId(nextGroupId);
                        setLoadedTariffCardId(null);
                        if (attachedVehicle && Number(attachedVehicle.vehicleGroupId) !== nextGroupId) {
                          setAttachedVehicle(null);
                          setSelectedVehicle(null);
                          setHasSelectedVehicle(false);
                        }
                      }}
                    />
                  </div>
                </div>

                {/* Pickup & Return Locations using controlled BranchDropdown */}
                <div className="grid grid-cols-2 gap-3">
                  <BranchDropdown
                    label="Pickup Branch"
                    required
                    value={locationId}
                    locations={locations}
                    isLoading={isLoadingLocations}
                    onChange={(newId, loc) => {
                      setLocationId(newId);
                      lastAutoFilledLocationIdRef.current = newId;
                      if (scheduleStepError) setScheduleStepError(null);
                      if (loc) {
                        const full = [loc.name, loc.area, loc.city].filter(Boolean).join(', ');
                        setPickupAddress(full);
                      }
                    }}
                  />

                  <BranchDropdown
                    label="Return Branch"
                    required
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

                {/* Date & Time Grid + Total Days / Hours (Matches Speed Auto) */}
                <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(() => {
                      const now = new Date();
                      const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
                      const addOneDay = (ymd: string) => {
                        const dt = new Date(`${ymd}T00:00:00`);
                        if (Number.isNaN(dt.getTime())) return ymd;
                        dt.setDate(dt.getDate() + 1);
                        return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
                      };
                      const effectiveStartTime = startTime || '10:00';
                      const returnMinDate = startDate
                        ? effectiveStartTime >= '23:30'
                          ? addOneDay(startDate)
                          : startDate
                        : todayDateStr;
                      const returnMinTime =
                        startDate && returnMinDate === startDate ? effectiveStartTime : undefined;

                      return (
                        <>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                              Pickup Date &amp; Time <span className="text-rose-500">*</span>
                            </label>
                            <DateTimePicker
                              date={startDate}
                              time={startTime}
                              placeholder="Select pickup date & time"
                              minDate={todayDateStr}
                              minTime={currentHHMM}
                              align="left"
                              onChange={(d, t) => {
                                setStartDate(d);
                                setStartTime(t);
                                if (d && endDate) {
                                  const nextStartMs = new Date(`${d}T${t || '10:00'}:00`).getTime();
                                  const curEndMs = new Date(`${endDate}T${endTime || '10:00'}:00`).getTime();
                                  if (!Number.isNaN(nextStartMs) && !Number.isNaN(curEndMs) && curEndMs <= nextStartMs) {
                                    setEndDate(addOneDay(d));
                                    setEndTime(t || endTime || '10:00');
                                  }
                                }
                                if (scheduleStepError) setScheduleStepError(null);
                              }}
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                              Return Date &amp; Time <span className="text-rose-500">*</span>
                            </label>
                            <DateTimePicker
                              date={endDate}
                              time={endTime}
                              placeholder="Select return date & time"
                              minDate={returnMinDate}
                              minTime={returnMinTime}
                              align="right"
                              onChange={(d, t) => {
                                setEndDate(d);
                                setEndTime(t);
                                if (scheduleStepError) setScheduleStepError(null);
                              }}
                            />
                          </div>
                        </>
                      );
                    })()}
                  </div>
                  <div className="pt-2 border-t border-slate-200/80 text-[11px]">
                    <div className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded border border-slate-200">
                      <span className="text-slate-500 font-medium">Total Days</span>
                      <span className="font-mono font-bold text-slate-900">{effectiveDays}</span>
                    </div>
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

              {/* Live Rental Charges (Read-only from LoadTariff API) */}
              <div className="pt-3 border-t border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                    Rental Charges
                  </h4>
                  {isLoadingTariff ? (
                    <span className="text-[10px] font-medium text-blue-600">Loading...</span>
                  ) : tariffStatusMsg ? (
                    <span
                      className={`text-[10px] font-medium truncate max-w-[220px] ${
                        loadedTariffCardId ? 'text-blue-700' : 'text-amber-700'
                      }`}
                      title={tariffStatusMsg}
                    >
                      {tariffStatusMsg}
                    </span>
                  ) : null}
                </div>

                {/* Speed Auto Style Read-Only Charges Breakdown */}
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                  <div className="grid grid-cols-12 px-3 py-1.5 bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                    <span className="col-span-6">Charges Type</span>
                    <span className="col-span-3 text-right">Rate</span>
                    <span className="col-span-3 text-right">Charges</span>
                  </div>

                  <div className="divide-y divide-slate-100 text-xs">
                    {/* Rent Row */}
                    <div className="grid grid-cols-12 items-center px-3 py-2">
                      <span className="col-span-6 font-bold text-slate-900">Rent</span>
                      <span className="col-span-3 text-right font-mono text-slate-600">
                        {isLoadingTariff ? '—' : `${numericDailyRate.toFixed(2)} ${baseRateMeta.shortLabel}`}
                      </span>
                      <span className="col-span-3 text-right font-mono font-bold text-slate-900">
                        {isLoadingTariff ? '—' : baseCharges.toFixed(2)}
                      </span>
                    </div>

                    {/* Optional Tariff Charges commented out per request */}
                  </div>
                </div>

                {/* Totals Summary Card (VAT 5% + Total Charges) */}
                <div className="p-3 bg-slate-50/90 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                  <div className="flex justify-between text-rose-600 font-semibold">
                    <span>VAT ({taxPercent}%):</span>
                    <span className="font-mono">
                      {isLoadingTariff ? 'Loading...' : `AED ${totalTaxAmount.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="pt-1.5 border-t border-slate-300 flex justify-between items-center text-sm font-bold text-slate-900">
                    <span>Total Charges:</span>
                    <span className="font-mono text-blue-700 text-base">
                      {isLoadingTariff ? 'Loading...' : `AED ${totalCharges.toFixed(2)}`}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Pinned Footer Actions */}
          <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50/80 flex items-center justify-end space-x-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsCreateBookingOpen(false)}
              className="px-3.5 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg text-xs cursor-pointer transition-colors"
            >
              {resultMessage?.success ? 'Close' : 'Cancel'}
            </button>

            <button
              type="submit"
              disabled={isSubmitting || isLoadingTariff || Boolean(resultMessage?.success)}
              className={`px-4 py-1.5 ${
                resultMessage?.success
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white shadow-xs'
              } font-bold rounded-lg text-xs flex items-center space-x-1.5 cursor-pointer transition-all`}
            >
              {isSubmitting ? (
                <span>Loading...</span>
              ) : resultMessage?.success ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{bookingModalMode === 'update' ? 'Updated!' : 'Created!'}</span>
                </>
              ) : (
                <>
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{bookingModalMode === 'update' ? 'Update Reservation' : 'Create Booking'}</span>
                </>
              )}
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
};
