import React, { useState, useEffect } from 'react';
import {
  Search,
  Send,
  CalendarPlus,
  Car,
  Edit3,
  CheckCircle2,
  XCircle,
  MapPin,
  X,
  UserPlus,
  Lock,
  ArrowRight,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { apiService } from '../services/apiService';
import { Badge } from '../components/common/Badge';
import { CommunicationDock } from '../components/communication/CommunicationDock';

export const ReservationsPage: React.FC = () => {
  const {
    customer,
    customerMode,
    reservationQuote,
    bookingResults,
    hasSelectedVehicle,
    selectedVehicle,
    confirmReservationBooking,
    cancelReservationBooking,
    setIsFleetPickerOpen,
    setIsCustomerEditOpen,
    openCreateBookingModal,
    openUpdateBookingModal,
    setVehicleGroups,
  } = useWorkspace();
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [cancellingBookingNo, setCancellingBookingNo] = useState<string | null>(null);
  const [confirmCancelBookingNo, setConfirmCancelBookingNo] = useState<string | null>(null);
  const hasExistingBooking = bookingResults.length > 0;
  const hasRegisteredCustomer =
    customerMode === 'existing' && Boolean(customer.id && customer.id !== '—');
  const isNewCaller = customerMode === 'new';
  const isIdleMode = customerMode === 'idle';
  const callerContact =
    (customer.mobile && customer.mobile !== '—' ? customer.mobile : '') ||
    (customer.email && customer.email !== '—' ? customer.email : '');

  useEffect(() => {
    const onRegistered = (e: Event) => {
      const msg = (e as CustomEvent<{ message?: string }>).detail?.message;
      if (msg) {
        setActionNotice(msg);
        setTimeout(() => setActionNotice(null), 5000);
      }
    };
    window.addEventListener('customer:registered', onRegistered);
    return () => window.removeEventListener('customer:registered', onRegistered);
  }, []);

  const renderVehicleGroup = (vg: any): string => {
    if (!vg) return '—';
    if (typeof vg === 'string') return vg;
    if (typeof vg === 'object') return vg.name || vg.description || vg.groupNo || '—';
    return String(vg);
  };

  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const parseDateParts = (dateStr?: string) => {
    if (!dateStr) return null;
    const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return { day: dateStr, month: '', year: '' };
    const [, year, monthStr, day] = match;
    const monthIdx = parseInt(monthStr, 10) - 1;
    return {
      day,
      month: MONTHS_SHORT[monthIdx] || monthStr,
      year,
    };
  };

  const calcBookingDays = (start?: string, end?: string): number | null => {
    if (!start || !end) return null;
    const s = new Date(start).getTime();
    const e = new Date(end).getTime();
    if (Number.isNaN(s) || Number.isNaN(e) || e < s) return null;
    return Math.max(1, Math.round((e - s) / 86400000));
  };

  const getHistoryStatusVariant = (status?: string): 'green' | 'amber' | 'blue' | 'red' | 'gray' => {
    const s = (status || '').toLowerCase();
    if (s === 'confirmed' || s === 'open' || s === 'active') return 'green';
    if (s === 'preclosed' || s === 'new' || s === 'pending') return 'amber';
    if (s === 'quoted') return 'blue';
    if (s === 'cancelled' || s === 'voided' || s === 'noshow') return 'red';
    return 'gray';
  };

  const triggerNotice = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 4000);
  };

  // Silently pre-warm vehicle groups cache in background when Reservations tab opens
  useEffect(() => {
    let active = true;
    apiService
      .getVehicleGroups(1, 100)
      .then((vgRes) => {
        if (active && vgRes.success && vgRes.result?.items?.length) {
          setVehicleGroups(vgRes.result.items);
        }
      })
      .catch(() => {
        // ignore background prefetch errors
      });
    return () => {
      active = false;
    };
  }, [setVehicleGroups]);

  const handleCheckAvailability = () => {
    setIsFleetPickerOpen(true);
  };

  const handleCreateBooking = () => {
    if (!hasRegisteredCustomer) {
      if (isNewCaller) {
        triggerNotice('Please register the customer profile first to create a booking.');
        setIsCustomerEditOpen(true);
      } else {
        triggerNotice('Search and load a customer profile first to create a booking.');
      }
      return;
    }
    openCreateBookingModal();
  };

  const handleConfirmBooking = async () => {
    setIsBusy(true);
    const res = await confirmReservationBooking();
    setIsBusy(false);
    triggerNotice(res.message);
  };

  const handleUpdateBooking = () => {
    openUpdateBookingModal();
  };

  const handleCancelBookingCard = async (bookingNo: string) => {
    if (!bookingNo || cancellingBookingNo) return;
    setCancellingBookingNo(bookingNo);
    try {
      const res = await cancelReservationBooking(bookingNo);
      triggerNotice(res.message);
    } finally {
      setCancellingBookingNo(null);
      setConfirmCancelBookingNo(null);
    }
  };

  const handleCancelBooking = async () => {
    setIsBusy(true);
    const res = await cancelReservationBooking();
    setIsBusy(false);
    triggerNotice(res.message);
  };

  return (
    <div className="flex-1 flex flex-col justify-start overflow-y-auto p-2 space-y-2 animate-fade-in select-text">
      {/* Upper Area: Availability & Quote Engine (hidden for unregistered new callers; shown once registered) */}
      <div className="space-y-2 shrink-0">
        {!isNewCaller && (
        <div className="soft-glass-card rounded-2xl px-3.5 py-2.5 space-y-2.5">
          {/* Header + Action Bar in one clean modern row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100/90 flex items-center justify-center shrink-0">
                <Car className="w-4 h-4" />
              </div>
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                Availability &amp; Quote
              </h2>
              {actionNotice && (
                <span className="text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200/90 px-2.5 py-0.5 rounded-full font-semibold animate-fade-in truncate max-w-sm">
                  {actionNotice}
                </span>
              )}
            </div>

            <div className="flex items-center flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCheckAvailability}
                disabled={isBusy}
                className="h-8 px-4 soft-btn-primary disabled:opacity-60 text-white rounded-xl text-[11px] font-semibold flex items-center space-x-1.5 transition-all cursor-pointer"
                title="Check vehicle availability"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Check Vehicle Availability</span>
              </button>

              <div className="h-5 w-px bg-indigo-100 mx-0.5 hidden sm:block" />

              <button
                type="button"
                onClick={handleCreateBooking}
                disabled={!hasRegisteredCustomer && !isNewCaller}
                className={`h-8 px-4 rounded-xl text-[11px] font-semibold flex items-center space-x-1.5 transition-all ${
                  hasRegisteredCustomer
                    ? 'soft-btn-violet text-white cursor-pointer'
                    : isNewCaller
                    ? 'bg-slate-100 hover:bg-indigo-50 text-slate-500 hover:text-indigo-700 border border-slate-200/90 hover:border-indigo-200 cursor-pointer'
                    : 'bg-slate-100 text-slate-400 border border-slate-200/80 cursor-not-allowed'
                }`}
                title={
                  hasRegisteredCustomer
                    ? 'Open Create Booking drawer'
                    : isNewCaller
                    ? 'Register customer profile first to create a booking'
                    : 'Search a customer first to create a booking'
                }
              >
                {hasRegisteredCustomer ? (
                  <CalendarPlus className="w-3.5 h-3.5 text-white" />
                ) : (
                  <Lock className="w-3.5 h-3.5" />
                )}
                <span>Create Booking</span>
              </button>
            </div>
          </div>

          {/* Selected Vehicle Details (100% Real API Data from GetVehicles — shown only after selecting a vehicle) */}
          {hasSelectedVehicle && selectedVehicle && (
            <div className="bg-indigo-50/35 border border-indigo-100/90 rounded-xl px-3 py-2.5 space-y-2 animate-fade-in">
              {/* Row 1: Branch, Group, Fleet ID, Chassis & Availability */}
              <div className="grid grid-cols-2 sm:grid-cols-12 gap-2 pb-1.5 border-b border-slate-200/70 text-[10px] leading-tight items-center">
                <div className="sm:col-span-3 min-w-0">
                  <span className="text-[9px] text-slate-400 font-medium flex items-center space-x-1">
                    <MapPin className="w-2.5 h-2.5 text-blue-500 shrink-0" />
                    <span>Branch</span>
                  </span>
                  <div
                    className="font-semibold text-slate-700 truncate mt-0.5"
                    title={selectedVehicle.locationName || '—'}
                  >
                    {selectedVehicle.locationName || '—'}
                  </div>
                </div>

                <div className="sm:col-span-2 sm:border-l sm:border-slate-200/70 sm:pl-2 min-w-0">
                  <span className="text-[9px] text-slate-400 font-medium block">Vehicle Group</span>
                  <div className="font-semibold text-slate-700 mt-0.5 truncate">
                    {selectedVehicle.vehicleGroupName
                      ? `Group ${selectedVehicle.vehicleGroupName}`
                      : renderVehicleGroup(reservationQuote?.vehicleGroup)}
                  </div>
                </div>

                <div className="sm:col-span-2 sm:border-l sm:border-slate-200/70 sm:pl-2 min-w-0">
                  <span className="text-[9px] text-slate-400 font-medium block">Fleet ID</span>
                  <div className="font-mono font-semibold text-slate-700 mt-0.5 truncate">
                    {selectedVehicle.fleetCode || '—'}
                  </div>
                </div>

                <div className="sm:col-span-3 sm:border-l sm:border-slate-200/70 sm:pl-2 min-w-0">
                  <span className="text-[9px] text-slate-400 font-medium block">Chassis (VIN)</span>
                  <div
                    className="font-mono font-medium text-slate-700 mt-0.5 truncate"
                    title={selectedVehicle.chassisNo || '—'}
                  >
                    {selectedVehicle.chassisNo || '—'}
                  </div>
                </div>

                <div className="sm:col-span-2 sm:border-l sm:border-slate-200/70 sm:pl-2 flex items-center justify-between sm:block">
                  <span className="text-[9px] text-slate-400 font-medium block">Availability</span>
                  <Badge
                    variant={
                      !selectedVehicle.isBooked &&
                      ((selectedVehicle.status || '').toLowerCase() === 'available' ||
                        selectedVehicle.statusId === 'IDL')
                        ? 'green'
                        : 'amber'
                    }
                    className="text-[9px] py-0 px-1.5 mt-0.5"
                  >
                    {selectedVehicle.isBooked ? 'Booked' : selectedVehicle.status || 'Available'}
                  </Badge>
                </div>
              </div>

              {/* Row 2: Selected Vehicle */}
              <div className="grid grid-cols-12 gap-2 items-center">
                {/* Selected Vehicle Card */}
                <div className="col-span-12">
                  <div
                    onClick={handleCheckAvailability}
                    className="flex items-center space-x-2.5 bg-white border border-slate-200/80 hover:border-blue-300 rounded-md px-2 py-1.5 cursor-pointer group transition-all"
                    title="Click to change selected vehicle"
                  >
                    <div className="w-8 h-8 bg-blue-50 group-hover:bg-blue-100 text-blue-600 rounded flex items-center justify-center border border-blue-100 transition-colors shrink-0">
                      <Car className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1 leading-tight">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-medium text-slate-800 text-[11px] group-hover:text-blue-600 transition-colors truncate">
                          {selectedVehicle.tariffGroupTitle ||
                            [selectedVehicle.make, selectedVehicle.model].filter(Boolean).join(' ') ||
                            '—'}
                        </h3>
                        {selectedVehicle.plateNo && (
                          <span className="font-mono font-medium text-blue-700 bg-blue-50 px-1 py-0 rounded border border-blue-200 text-[9px] shrink-0">
                            {selectedVehicle.plateNo}
                          </span>
                        )}
                      </div>
                      {(selectedVehicle.modelYear || selectedVehicle.exteriorColor) && (
                        <div className="flex items-center space-x-1.5 text-slate-500 text-[9px] mt-0.5">
                          {selectedVehicle.modelYear && <span>Year {selectedVehicle.modelYear}</span>}
                          {selectedVehicle.modelYear && selectedVehicle.exteriorColor && <span>•</span>}
                          {selectedVehicle.exteriorColor && <span>{selectedVehicle.exteriorColor}</span>}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        )}

        {/* Guided 3-Step Onboarding Card for New Customers */}
        {isNewCaller && bookingResults.length === 0 && (
          <div className="soft-glass-card rounded-2xl overflow-hidden animate-fade-in">
            {/* Top pastel gradient accent bar */}
            <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-purple-400 to-sky-400" />

            {/* Card Header */}
            <div className="px-4 py-3 bg-gradient-to-r from-indigo-50/85 via-purple-50/30 to-sky-50/65 border-b border-indigo-100/80 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-[0_4px_12px_rgba(79,70,229,0.28)] shrink-0">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900 tracking-tight">
                    New Customer Registration
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {callerContact ? (
                      <>
                        No CRM profile found for{' '}
                        <span className="font-mono font-semibold text-indigo-700">{callerContact}</span>
                        {' — '}register the customer first to unlock bookings.
                      </>
                    ) : (
                      'No CRM profile found yet — complete Step 1 to unlock bookings.'
                    )}
                  </p>
                </div>
              </div>

              <Badge variant="amber" dot className="text-[10px] py-0.5 px-2.5 shrink-0">
                Profile Required
              </Badge>
            </div>

            {/* 3-Step Horizontal Grid */}
            <div className="p-4 bg-slate-50/40 grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* STEP 1: Register Customer Profile (Active) */}
              <div className="bg-white border border-indigo-300/90 ring-2 ring-indigo-100/70 rounded-2xl p-4 shadow-[0_6px_20px_rgba(99,102,241,0.08)] flex flex-col justify-between space-y-3.5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-2 py-0.5 rounded-full">
                      <span>Step 1</span>
                    </span>
                    <span className="text-[10px] font-semibold text-indigo-600">Required First</span>
                  </div>

                  <div className="flex items-start space-x-2.5">
                    <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                      <UserPlus className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Register Customer Profile</h4>
                      <p className="text-[11px] text-slate-500 leading-relaxed mt-1">
                        Save the caller&apos;s profile details to generate a Customer ID and unlock bookings.
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsCustomerEditOpen(true)}
                  className="w-full py-2 px-3 soft-btn-primary text-white rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Add New Customer</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* STEP 2: Check Vehicle Availability (Available Anytime) */}
              <div className="bg-white border border-sky-200/80 hover:border-sky-300/90 rounded-2xl p-4 shadow-[0_2px_12px_rgba(14,165,233,0.05)] flex flex-col justify-between space-y-3.5 transition-colors">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-700 bg-sky-50 border border-sky-200/80 px-2 py-0.5 rounded-full">
                      <span>Step 2</span>
                    </span>
                    {hasSelectedVehicle && selectedVehicle ? (
                      <Badge variant="green" dot className="text-[10px] py-0 px-2">
                        Vehicle Selected
                      </Badge>
                    ) : (
                      <span className="text-[10px] font-semibold text-sky-600">Available Now</span>
                    )}
                  </div>

                  <div className="flex items-start space-x-2.5">
                    <div className="w-8 h-8 rounded-xl bg-sky-50 border border-sky-100 text-sky-600 flex items-center justify-center shrink-0 mt-0.5">
                      <Car className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-900">Check Vehicle Availability</h4>
                      {hasSelectedVehicle && selectedVehicle ? (
                        <p className="text-[11px] text-slate-600 leading-relaxed mt-1">
                          Selected:{' '}
                          <span className="font-semibold text-slate-800">
                            {selectedVehicle.tariffGroupTitle ||
                              [selectedVehicle.make, selectedVehicle.model].filter(Boolean).join(' ')}
                          </span>
                          {selectedVehicle.plateNo && (
                            <span className="ml-1 font-mono text-[10px] text-indigo-600">
                              ({selectedVehicle.plateNo})
                            </span>
                          )}
                        </p>
                      ) : (
                        <p className="text-[11px] text-slate-500 leading-relaxed mt-1">
                          Search live fleet across branches, groups, and models to quote the caller while on the call.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCheckAvailability}
                  disabled={isBusy}
                  className="w-full py-2 px-3 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200/90 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all cursor-pointer disabled:opacity-60"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{hasSelectedVehicle ? 'Change Vehicle' : 'Check Vehicle Availability'}</span>
                </button>
              </div>

              {/* STEP 3: Create Booking (Locked until Step 1 done) */}
              <div className="bg-white/75 border border-dashed border-slate-200/95 rounded-2xl p-4 flex flex-col justify-between space-y-3.5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded-full">
                      <span>Step 3</span>
                    </span>
                    <span className="inline-flex items-center space-x-1 text-[10px] font-semibold text-slate-400">
                      <Lock className="w-3 h-3" />
                      <span>Locked</span>
                    </span>
                  </div>

                  <div className="flex items-start space-x-2.5">
                    <div className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200/80 text-slate-400 flex items-center justify-center shrink-0 mt-0.5">
                      <CalendarPlus className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-600">Create Booking</h4>
                      <p className="text-[11px] text-slate-400 leading-relaxed mt-1">
                        Unlocks automatically as soon as the customer profile is saved in Step 1. Any selected vehicle carries over.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="w-full py-2 px-3 bg-slate-100/80 text-slate-400 border border-slate-200/80 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 select-none">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Complete Step 1 First</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Idle State Card (No customer searched yet) */}
        {isIdleMode && bookingResults.length === 0 && (
          <div className="soft-glass-card rounded-2xl p-6 text-center space-y-2.5 animate-fade-in">
            <div className="w-10 h-10 mx-auto rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-500 flex items-center justify-center">
              <Search className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">Search a Customer to Get Started</h3>
              <p className="text-[11px] text-slate-500 mt-1 max-w-md mx-auto">
                Enter a customer&apos;s phone number or email in the top bar to load their profile, bookings, and rentals — or check live vehicle availability above anytime.
              </p>
            </div>
          </div>
        )}

        {/* Zero Bookings Empty State (Registered existing customer with no reservations yet) */}
        {hasRegisteredCustomer && bookingResults.length === 0 && (
          <div className="soft-glass-card rounded-2xl p-6 text-center space-y-3 animate-fade-in">
            <div className="w-10 h-10 mx-auto rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center">
              <CalendarPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">No Bookings Yet</h3>
              <p className="text-[11px] text-slate-500 mt-1 max-w-md mx-auto">
                {customer.name && customer.name !== '—'
                  ? `No reservations on file for ${customer.name} yet. Select a vehicle or create their first booking below.`
                  : 'No reservations on file for this customer yet. Create their first booking below.'}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={handleCreateBooking}
                className="h-8 px-4 soft-btn-violet text-white rounded-xl text-[11px] font-semibold inline-flex items-center space-x-1.5 transition-all cursor-pointer"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                <span>Create First Booking</span>
              </button>
            </div>
          </div>
        )}

        {/* Booking History Card (Real API data from GetBookingByDifferentFilters — shown only when bookings exist) */}
        {bookingResults.length > 0 && (
          <div className="soft-glass-card rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center justify-between pb-2 border-b border-indigo-50">
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-slate-900 text-xs tracking-tight">
                  Booking History
                </h3>
                <span className="text-[10px] bg-indigo-50 text-indigo-600 border border-indigo-100/90 px-2 py-0.2 rounded-full font-mono font-bold">
                  {bookingResults.length}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-2.5">
              {bookingResults.map((item, idx) => {
                const refNo = item.agreementNo || item.bookingNo || `BKG-${item.id}`;
                const status = item.bookingStatus || item.agreementStatus || '';
                const branch = item.location || item.pickupLocation || item.vehicleGroup?.name || '';
                const startDate = item.startDate ? item.startDate.split('T')[0] : '';
                const endDate = item.endDate ? item.endDate.split('T')[0] : '';
                const startParts = parseDateParts(startDate);
                const endParts = parseDateParts(endDate);
                const bookingDays = calcBookingDays(item.startDate, item.endDate);
                const prefix = ((item as any).agreementNoPrefix || refNo.replace(/\d.*$/, '')).toUpperCase();
                const isActualBooking =
                  (item as any).isBooking === true ||
                  (prefix.length >= 7 && prefix[3] === 'B') ||
                  Boolean((item as any).bookingConfirmationNumber);
                const statusLower = status.toLowerCase();
                const agrStatusLower = (item.agreementStatus || '').toLowerCase();
                const canModifyBooking =
                  isActualBooking &&
                  (statusLower === 'new' || statusLower === 'confirmed' || statusLower === 'pending') &&
                  !['closed', 'preclosed', 'cancelled', 'voided'].includes(agrStatusLower);
                const statusVariant = getHistoryStatusVariant(status);
                const isCancelledCard = statusVariant === 'red';
                const topAccentClass =
                  statusVariant === 'green'
                    ? 'from-emerald-400 via-teal-400 to-sky-400'
                    : isCancelledCard
                    ? 'from-rose-400 via-pink-400 to-fuchsia-400'
                    : statusVariant === 'amber'
                    ? 'from-amber-400 via-orange-400 to-yellow-400'
                    : 'from-indigo-400 via-blue-400 to-slate-300';
                const hoverBorderClass =
                  statusVariant === 'green'
                    ? 'hover:border-emerald-300/90'
                    : isCancelledCard
                    ? 'hover:border-rose-300/90'
                    : statusVariant === 'amber'
                    ? 'hover:border-amber-300/90'
                    : 'hover:border-indigo-300/90';
                const dateBoxClass = isCancelledCard
                  ? 'bg-gradient-to-br from-rose-50/55 to-pink-50/40 border-rose-100/90'
                  : 'bg-gradient-to-br from-[#F8FAFF] to-[#F3F6FF] border-indigo-100/90';

                return (
                  <div
                    key={item.id ?? idx}
                    className={`relative overflow-hidden bg-white border border-indigo-100/80 ${hoverBorderClass} rounded-2xl p-3.5 pt-4 shadow-[0_4px_18px_rgba(99,102,241,0.06)] hover:shadow-[0_10px_28px_rgba(99,102,241,0.12)] hover:-translate-y-0.5 transition-all flex flex-col justify-between space-y-2.5`}
                  >
                    {/* Top pastel gradient accent bar */}
                    <div className={`absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r ${topAccentClass}`} />

                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider block leading-none mb-1">
                            Booking No.
                          </span>
                          <span className="font-mono font-bold text-indigo-600 text-xs truncate block">
                            {refNo}
                          </span>
                        </div>
                        {status && (
                          <Badge
                            variant={statusVariant}
                            dot
                            className="text-[10px] py-0.5 px-2.5 shrink-0"
                          >
                            {status}
                          </Badge>
                        )}
                      </div>

                      {branch && (
                        <div className="min-w-0">
                          <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider block leading-none mb-0.5">
                            Pickup Branch
                          </span>
                          <span className="text-[11px] font-bold text-slate-800 truncate block" title={branch}>
                            {branch}
                          </span>
                        </div>
                      )}

                      {(startParts || endParts) && (
                        <div className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 ${dateBoxClass}`}>
                          {startParts && (
                            <div className="flex items-center gap-2 shrink-0">
                              <div
                                className={`w-10 h-10 rounded-xl bg-white flex flex-col items-center justify-center leading-none border ${
                                  isCancelledCard
                                    ? 'border-rose-200/80 shadow-[0_2px_8px_rgba(244,63,94,0.09)]'
                                    : 'border-indigo-200/80 shadow-[0_2px_8px_rgba(99,102,241,0.09)]'
                                }`}
                              >
                                <span
                                  className={`text-sm font-extrabold font-mono ${
                                    isCancelledCard ? 'text-rose-600' : 'text-indigo-600'
                                  }`}
                                >
                                  {startParts.day}
                                </span>
                                {startParts.month && (
                                  <span
                                    className={`text-[9px] font-bold uppercase tracking-wider mt-0.5 ${
                                      isCancelledCard ? 'text-rose-400' : 'text-indigo-400'
                                    }`}
                                  >
                                    {startParts.month}
                                  </span>
                                )}
                              </div>
                              <div className="leading-tight">
                                <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider block">
                                  Pick-up
                                </span>
                                <span className="font-mono text-[11px] font-bold text-slate-700 block mt-0.5">
                                  {startParts.year}
                                </span>
                              </div>
                            </div>
                          )}

                          {startParts && endParts && (
                            <div className="relative flex-1 flex items-center justify-center min-w-[78px] h-8 px-1">
                              <svg
                                className="absolute inset-0 w-full h-full"
                                viewBox="0 0 110 28"
                                preserveAspectRatio="none"
                                fill="none"
                              >
                                <path
                                  d="M2 18 C 28 28, 34 4, 55 14 C 76 24, 82 2, 108 11"
                                  stroke={isCancelledCard ? '#FDA4AF' : '#A5B4FC'}
                                  strokeWidth="1.4"
                                  strokeLinecap="round"
                                />
                              </svg>
                              {bookingDays !== null && (
                                <span
                                  className={`relative z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono bg-white border ${
                                    isCancelledCard
                                      ? 'text-rose-600 border-rose-200/90 shadow-[0_2px_8px_rgba(244,63,94,0.12)]'
                                      : 'text-indigo-600 border-indigo-200/90 shadow-[0_2px_8px_rgba(99,102,241,0.12)]'
                                  }`}
                                >
                                  <svg className="w-2.5 h-2.5 shrink-0" viewBox="0 0 16 16" fill="none">
                                    <path
                                      d="M4.5 2.5H11.5M4.5 13.5H11.5M5.5 2.5C5.5 5.5 8 7 8 8C8 9 5.5 10.5 5.5 13.5M10.5 2.5C10.5 5.5 8 7 8 8C8 9 10.5 10.5 10.5 13.5"
                                      stroke={isCancelledCard ? '#E11D48' : '#6366F1'}
                                      strokeWidth="1.35"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    />
                                  </svg>
                                  <span>{bookingDays}d</span>
                                </span>
                              )}
                            </div>
                          )}

                          {endParts && (
                            <div className="flex items-center gap-2 shrink-0">
                              <div className="leading-tight text-right">
                                <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider block">
                                  Return
                                </span>
                                <span className="font-mono text-[11px] font-bold text-slate-700 block mt-0.5">
                                  {endParts.year}
                                </span>
                              </div>
                              <div
                                className={`w-10 h-10 rounded-xl bg-white flex flex-col items-center justify-center leading-none border ${
                                  isCancelledCard
                                    ? 'border-rose-200/80 shadow-[0_2px_8px_rgba(244,63,94,0.09)]'
                                    : 'border-teal-200/80 shadow-[0_2px_8px_rgba(20,184,166,0.09)]'
                                }`}
                              >
                                <span
                                  className={`text-sm font-extrabold font-mono ${
                                    isCancelledCard ? 'text-rose-600' : 'text-teal-600'
                                  }`}
                                >
                                  {endParts.day}
                                </span>
                                {endParts.month && (
                                  <span
                                    className={`text-[9px] font-bold uppercase tracking-wider mt-0.5 ${
                                      isCancelledCard ? 'text-rose-400' : 'text-teal-400'
                                    }`}
                                  >
                                    {endParts.month}
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {canModifyBooking && (
                      <div className="pt-2 border-t border-indigo-50 flex items-center justify-end space-x-1.5">
                        <button
                          type="button"
                          onClick={() => openUpdateBookingModal(item)}
                          className="px-2.5 py-1 bg-sky-50/90 hover:bg-sky-100 text-sky-700 border border-sky-200/90 rounded-lg text-[10px] font-semibold flex items-center space-x-1 transition-colors cursor-pointer"
                          title="Update Booking"
                        >
                          <Edit3 className="w-2.5 h-2.5 text-sky-600" />
                          <span>Update</span>
                        </button>
                        <button
                          type="button"
                          disabled={cancellingBookingNo === refNo}
                          onClick={() => setConfirmCancelBookingNo(refNo)}
                          className="px-2.5 py-1 bg-rose-50/90 hover:bg-rose-100 disabled:opacity-45 disabled:cursor-not-allowed text-rose-600 border border-rose-200/90 rounded-lg text-[10px] font-semibold flex items-center space-x-1 transition-colors cursor-pointer"
                          title="Cancel Booking"
                        >
                          <XCircle className="w-2.5 h-2.5 text-rose-500" />
                          <span>{cancellingBookingNo === refNo ? 'Loading...' : 'Cancel'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Cancel Booking Confirmation Dialog */}
      {confirmCancelBookingNo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-2xs p-4 animate-fade-in">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-sm overflow-hidden">
            <div className="px-4 py-3 bg-rose-50/70 border-b border-rose-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <XCircle className="w-4 h-4 text-rose-600" />
                <h4 className="text-xs font-bold text-slate-900">Cancel Booking</h4>
              </div>
              <button
                type="button"
                disabled={Boolean(cancellingBookingNo)}
                onClick={() => setConfirmCancelBookingNo(null)}
                className="text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-4 text-xs text-slate-600">
              <p>
                Are you sure you want to cancel booking{' '}
                <span className="font-mono font-bold text-slate-900">{confirmCancelBookingNo}</span>?
              </p>
            </div>
            <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end space-x-2">
              <button
                type="button"
                disabled={Boolean(cancellingBookingNo)}
                onClick={() => setConfirmCancelBookingNo(null)}
                className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-50 text-slate-700 font-semibold rounded-lg text-xs cursor-pointer transition-colors"
              >
                No
              </button>
              <button
                type="button"
                disabled={Boolean(cancellingBookingNo)}
                onClick={() => handleCancelBookingCard(confirmCancelBookingNo)}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-bold rounded-lg text-xs cursor-pointer transition-colors"
              >
                {cancellingBookingNo ? 'Loading...' : 'Yes, Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lower Area: Customer Communication Dock with Chat Active */}
      {/*
      <div className="flex-1 min-h-0 overflow-hidden">
        <CommunicationDock linkedTicket="FIN-10482" />
      </div>
      */}
    </div>
  );
};
