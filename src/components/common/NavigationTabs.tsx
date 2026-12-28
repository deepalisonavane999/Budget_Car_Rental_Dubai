import React, { useState, useEffect, useRef } from 'react';
import {
  Car,
  Calendar,
  CreditCard,
  Settings,
  FolderCheck,
  Search,
  X,
  Loader2,
  SlidersHorizontal,
  ChevronDown,
  ArrowRight,
  Activity,
  GitFork,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { apiService, BookingItem } from '../../services/apiService';
import { Badge } from './Badge';

export const NavigationTabs: React.FC = () => {
  const {
    activeNavTab,
    setActiveNavTab,
    searchCustomer,
    resetCustomer,
    isLoadingCustomer,
    customer,
    customerMode,
    agreementResults,
    searchBookingOrAgreement,
    executeBookingFilter,
    executeAgreementFilter,
    isSearchingBooking,
  } = useWorkspace();

  // General Customer Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFeedback, setSearchFeedback] = useState<string | null>(null);
  const [searchFeedbackIsError, setSearchFeedbackIsError] = useState(false);

  // Keep navbar search box synced with URL / newly registered customer contact
  useEffect(() => {
    if (customerMode === 'idle') {
      setSearchQuery('');
      return;
    }
    const activeContact =
      (customer.mobile && customer.mobile !== '—' ? customer.mobile : '') ||
      (customer.email && customer.email !== '—' ? customer.email : '');
    if (activeContact) {
      setSearchQuery(activeContact);
    }
  }, [customerMode, customer.mobile, customer.email]);

  // Billing Booking Filter & Search State
  const [bookingQuery, setBookingQuery] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('NA');
  const [filterCustomerId, setFilterCustomerId] = useState<string>('');
  const [filterConfirmationNo, setFilterConfirmationNo] = useState<string>('');
  const [filterFromDate, setFilterFromDate] = useState<string>('');
  const [filterToDate, setFilterToDate] = useState<string>('');
  const [filterDateError, setFilterDateError] = useState<string | null>(null);
  const [bookingFeedback, setBookingFeedback] = useState<string | null>(null);

  const filterRef = useRef<HTMLDivElement>(null);

  // Close filter dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setIsFilterOpen(false);
      }
    };
    if (isFilterOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isFilterOpen]);

  const allTabs = [
    { id: 'rentals', label: 'Rentals', icon: Car, iconColor: 'text-sky-500', existingOnly: true },
    { id: 'reservations', label: 'Reservations', icon: Calendar, iconColor: 'text-indigo-500', existingOnly: false },
    { id: 'billing', label: 'Billing', icon: CreditCard, iconColor: 'text-purple-500', existingOnly: true },
    { id: 'operations', label: 'Operations', icon: Settings, iconColor: 'text-teal-500', existingOnly: true },
    // { id: 'cases', label: 'Cases', icon: FolderCheck, iconColor: 'text-amber-500', existingOnly: false },
    { id: 'cx-pulse', label: 'CX Pulse', icon: Activity, iconColor: 'text-rose-500', existingOnly: false },
    { id: 'funnel-flow', label: 'Funnel Flow', icon: GitFork, iconColor: 'text-fuchsia-500', existingOnly: false },
  ];
  const hideExistingOnlyTabs = customerMode === 'new' || customerMode === 'idle';
  const hideRentals =
    hideExistingOnlyTabs ||
    (customerMode === 'existing' && !isLoadingCustomer && agreementResults.length === 0);
  const isPendingRedirect =
    (hideExistingOnlyTabs && !isLoadingCustomer && ['rentals', 'billing', 'operations'].includes(activeNavTab)) ||
    (hideRentals && !isLoadingCustomer && activeNavTab === 'rentals');
  const tabs = isLoadingCustomer || isPendingRedirect
    ? []
    : allTabs.filter((t) => {
        if (hideExistingOnlyTabs && t.existingOnly) return false;
        if (hideRentals && t.id === 'rentals') return false;
        return true;
      });

  // Standard Customer Search
  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    const res = await searchCustomer(searchQuery);
    setSearchFeedbackIsError(!res.success);
    setSearchFeedback(res.message);
    setTimeout(() => setSearchFeedback(null), 4000);
  };

  const handleClear = () => {
    setSearchQuery('');
    setSearchFeedback(null);
    setSearchFeedbackIsError(false);
    resetCustomer();
  };

  // Booking Lookup & Filter (for Billing / Reservations)
  const handleBookingSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = bookingQuery.trim();
    if (!trimmed) {
      handleApplyFilters();
      return;
    }

    setBookingFeedback(null);
    const parsedId = parseInt(filterCustomerId.trim(), 10);
    const validCustomerId = !isNaN(parsedId) && parsedId > 0 ? parsedId : 0;

    window.dispatchEvent(new CustomEvent('billing:show-bookings'));
    const res = await executeBookingFilter({
      customerId: validCustomerId,
      bookingNo: trimmed,
      bookingConfirmationNumber: filterConfirmationNo.trim() || undefined,
    });
    setBookingFeedback(res.message);
    setTimeout(() => setBookingFeedback(null), 4000);
  };

  const handleApplyFilters = async () => {
    if (filterFromDate && filterToDate && filterToDate < filterFromDate) {
      setFilterDateError('To Date must be on or after From Date.');
      setIsFilterOpen(true);
      return;
    }
    setFilterDateError(null);
    setBookingFeedback(null);
    const parsedId = parseInt(filterCustomerId.trim(), 10);
    const activeCustId =
      customer.id && customer.id !== '—'
        ? parseInt(String(customer.id).replace(/\D/g, ''), 10) || 0
        : 0;
    const hasSpecificRef = Boolean(bookingQuery.trim() || filterConfirmationNo.trim());
    // Scope to active customer unless an explicit Customer ID or specific booking/confirmation reference is provided
    const validCustomerId =
      !isNaN(parsedId) && parsedId > 0
        ? parsedId
        : hasSpecificRef
        ? 0
        : activeCustId;

    window.dispatchEvent(new CustomEvent('billing:show-bookings'));
    const res = await executeBookingFilter({
      customerId: validCustomerId,
      bookingNo: bookingQuery.trim() || undefined,
      bookingConfirmationNumber: filterConfirmationNo.trim() || undefined,
      status: filterStatus && filterStatus !== 'all' ? filterStatus : 'NA',
      fromDate: filterFromDate ? `${filterFromDate}T00:00:00` : undefined,
      toDate: filterToDate ? `${filterToDate}T23:59:59` : undefined,
    });

    setBookingFeedback(res.message);
    setIsFilterOpen(false); // Close popover so results render directly in Billing page!
    setTimeout(() => setBookingFeedback(null), 4000);
  };

  return (
    <div className="relative flex items-center justify-between border-b border-indigo-100/80 bg-white/90 backdrop-blur-md h-11 px-4 shrink-0 select-none shadow-[0_2px_12px_rgba(99,102,241,0.05)] z-20">
      {/* Flush Left Spacer */}
      <div className="flex items-center space-x-2" />

      {/* Center: Module Tabs */}
      <div className="flex items-center space-x-1.5 h-full">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeNavTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveNavTab(tab.id)}
              className="relative flex items-center h-full px-1 cursor-pointer group"
            >
              <span
                className={`flex items-center space-x-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-xl transition-all ${
                  isActive
                    ? 'bg-indigo-50/90 text-indigo-700 border border-indigo-200/80 shadow-[0_2px_8px_rgba(99,102,241,0.1)]'
                    : 'text-slate-600 border border-transparent hover:text-slate-900 hover:bg-indigo-50/40'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? tab.iconColor : `${tab.iconColor} opacity-80 group-hover:opacity-100`}`} />
                <span>{tab.label}</span>
              </span>
              {isActive && (
                <span className="absolute bottom-0 left-2 right-2 h-[2.5px] rounded-full bg-gradient-to-r from-indigo-500 via-blue-500 to-cyan-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Flush Right: Top Context-Aware Search & Filter Bar */}
      <div className="flex items-center space-x-1.5" ref={filterRef}>
        {activeNavTab === 'billing' ? (
          /* Billing: Booking Filter & Search Bar */
          <div className="relative flex items-center space-x-1.5">
            <form onSubmit={handleBookingSearchSubmit} className="flex items-center relative">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-indigo-400 absolute left-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={bookingQuery}
                  onChange={(e) => setBookingQuery(e.target.value)}
                  placeholder="Search Booking"
                  className="w-44 sm:w-52 pl-8 pr-6 py-1 text-[11px] bg-white/90 hover:bg-white focus:bg-white border border-indigo-100/90 rounded-xl focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 focus:outline-hidden transition-all font-mono text-slate-800 placeholder:text-slate-400"
                />
                {bookingQuery && (
                  <button
                    type="button"
                    onClick={() => setBookingQuery('')}
                    className="absolute right-2 p-0.5 text-slate-400 hover:text-indigo-600 cursor-pointer"
                    title="Clear"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Filter Button */}
              <button
                type="button"
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className={`ml-1.5 px-2.5 py-1 border rounded-xl text-[11px] font-semibold flex items-center space-x-1 transition-all cursor-pointer ${
                  isFilterOpen
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                    : 'bg-white border-indigo-100/90 text-slate-600 hover:bg-indigo-50/50 hover:text-indigo-700'
                }`}
                title="Filter Bookings"
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>Filter</span>
                <ChevronDown className="w-3 h-3 text-indigo-400" />
              </button>

              {/* Lookup Button */}
              <button
                type="submit"
                disabled={isSearchingBooking}
                className="ml-1.5 px-3 py-1 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/90 disabled:opacity-50 text-indigo-700 rounded-xl text-[11px] font-semibold flex items-center space-x-1 transition-all cursor-pointer shadow-2xs"
              >
                {isSearchingBooking ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <span>Lookup</span>
                )}
              </button>
            </form>

            {bookingFeedback && (
              <span className="text-[10px] font-semibold text-indigo-700 animate-fade-in bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200/80 truncate max-w-[150px]">
                {bookingFeedback}
              </span>
            )}

            {/* Filter Dropdown Popover */}
            {isFilterOpen && (
              <div className="absolute top-9 right-0 w-80 bg-white/95 backdrop-blur-md border border-indigo-100 rounded-2xl shadow-[0_12px_36px_rgba(99,102,241,0.14)] p-3.5 z-50 animate-fade-in space-y-2.5 text-[10px]">
                <div className="flex items-center justify-between pb-2 border-b border-indigo-50">
                  <span className="font-bold text-slate-800 text-xs">Filter Bookings</span>
                  <button
                    type="button"
                    onClick={() => setIsFilterOpen(false)}
                    className="p-0.5 text-slate-400 hover:text-indigo-600 rounded-full cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[9px] text-slate-500 font-semibold block mb-0.5">Status</label>
                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="w-full px-1.5 py-0.5 bg-slate-50 border border-slate-300 rounded text-[10px] text-slate-800"
                    >
                      <option value="NA">All Statuses (NA)</option>
                      <option value="Closed">Closed</option>
                      <option value="Confirmed">Confirmed</option>
                      <option value="New">New</option>
                      <option value="Cancelled">Cancelled</option>
                      <option value="NoShow">No Show</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[9px] text-slate-500 font-semibold block mb-0.5">Customer ID</label>
                    <input
                      type="text"
                      value={filterCustomerId}
                      onChange={(e) => setFilterCustomerId(e.target.value)}
                      placeholder="Customer ID..."
                      className="w-full px-1.5 py-0.5 bg-slate-50 border border-slate-300 rounded text-[10px] font-mono"
                    />
                  </div>

                  <div className="col-span-2">
                    <label className="text-[9px] text-slate-500 font-semibold block mb-0.5">Booking Confirmation Number</label>
                    <input
                      type="text"
                      value={filterConfirmationNo}
                      onChange={(e) => setFilterConfirmationNo(e.target.value)}
                      placeholder="Booking Confirmation Number"
                      className="w-full px-1.5 py-0.5 bg-slate-50 border border-slate-300 rounded text-[10px] font-mono text-slate-800 placeholder:text-slate-400"
                    />
                  </div>

                  <div>
                    <label className="text-[9px] text-slate-500 font-semibold block mb-0.5">
                      From Date
                    </label>
                    <input
                      type="date"
                      value={filterFromDate}
                      onChange={(e) => {
                        setFilterFromDate(e.target.value);
                        if (filterDateError) setFilterDateError(null);
                      }}
                      className="w-full px-1 py-0.5 bg-slate-50 border border-slate-300 rounded text-[10px]"
                    />
                  </div>

                  <div>
                    <label className="text-[9px] text-slate-500 font-semibold block mb-0.5">
                      To Date
                    </label>
                    <input
                      type="date"
                      min={filterFromDate || undefined}
                      value={filterToDate}
                      onChange={(e) => {
                        setFilterToDate(e.target.value);
                        if (filterDateError) setFilterDateError(null);
                      }}
                      className={`w-full px-1 py-0.5 bg-slate-50 border rounded text-[10px] ${
                        filterDateError ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                      }`}
                    />
                  </div>
                </div>

                {filterDateError && (
                  <p className="text-[10px] font-medium text-rose-600">{filterDateError}</p>
                )}

                <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setFilterConfirmationNo('');
                      setFilterCustomerId('');
                      setFilterStatus('NA');
                      setFilterFromDate('');
                      setFilterToDate('');
                      setFilterDateError(null);
                    }}
                    className="text-[10px] text-slate-500 hover:text-slate-700 underline cursor-pointer"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyFilters}
                    disabled={isSearchingBooking}
                    className="px-3 py-1 soft-btn-primary text-white rounded-lg text-[10px] font-semibold flex items-center space-x-1 cursor-pointer transition-all"
                  >
                    {isSearchingBooking && <Loader2 className="w-2.5 h-2.5 animate-spin" />}
                    <span>Apply Filters</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* General Customer Search Bar for Other Pages */
          <form onSubmit={handleSearchSubmit} className="flex items-center relative">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-indigo-400 absolute left-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search email or phone..."
                className="w-44 sm:w-56 pl-8 pr-6 py-1 text-[11px] bg-white/90 hover:bg-white focus:bg-white border border-indigo-100/90 rounded-xl focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 focus:outline-hidden transition-all font-medium text-slate-800 placeholder:text-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="absolute right-2 p-0.5 text-slate-400 hover:text-indigo-600 cursor-pointer"
                  title="Clear Search"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={isLoadingCustomer || !searchQuery.trim()}
              className="ml-1.5 px-3 py-1 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/90 disabled:opacity-50 text-indigo-700 rounded-xl text-[11px] font-semibold flex items-center space-x-1 transition-all cursor-pointer shadow-2xs"
            >
              {isLoadingCustomer ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <span>Lookup</span>
              )}
            </button>
            {searchFeedback && (
              <span
                className={`ml-1.5 text-[10px] font-semibold animate-fade-in px-2 py-0.5 rounded-full border truncate max-w-[200px] ${
                  searchFeedbackIsError
                    ? 'text-amber-800 bg-amber-50 border-amber-200/90'
                    : 'text-indigo-700 bg-indigo-50 border-indigo-200/80'
                }`}
                title={searchFeedback}
              >
                {searchFeedback}
              </span>
            )}
          </form>
        )}
      </div>
    </div>
  );
};
