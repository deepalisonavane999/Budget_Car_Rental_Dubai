import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  FileText,
  CreditCard,
  AlertTriangle,
  ExternalLink,
  Download,
  Clock,
  CheckCircle2,
  Link as LinkIcon,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Car,
  Receipt,
  Layers,
  Search,
  Calendar,
  ArrowRight,
  Loader2,
  X,
  Filter,
  RotateCcw,
  Edit3,
  XCircle,
  ShieldAlert,
  FileSpreadsheet,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { apiService, DepositItem } from '../services/apiService';
import { Badge } from '../components/common/Badge';
import { CommunicationDock } from '../components/communication/CommunicationDock';
import { TrafficFinesView } from '../components/operations/TrafficFinesView';
import { TollsLookupView } from '../components/operations/TollsLookupView';
import { StatementOfAccountsView } from '../components/billing/StatementOfAccountsView';
import { useNavigate } from 'react-router-dom';

export const BillingPage: React.FC = () => {
  const {
    customer,
    billingSummary,
    fetchInvoiceDetails,
    fetchStatementOfAccounts,
    setActiveNavTab,
    searchBookingOrAgreement,
    loadBillingForAgreement,
    selectedAgreementVouchers,
    selectedInvoiceLines,
    isLoadingBillingAgreement,
    bookingResults,
    setBookingResults,
    agreementResults,
    isSearchingBooking,
    isSearchingAgreement,
    executeBookingFilter,
    executeAgreementFilter,
    openUpdateBookingModal,
    cancelReservationBooking,
  } = useWorkspace();
  const navigate = useNavigate();
  const [selectedHeaderIdx, setSelectedHeaderIdx] = useState<number>(0);
  const [activeBillingSection, setActiveBillingSection] = useState<
    | 'agreements_billing'
    | 'statement'
    | 'booking_details'
    | 'deposits'
    | 'traffic_fines'
    | 'salik_tolls'
    | 'darb_tolls'
  >('booking_details');
  const [statementCount, setStatementCount] = useState<number | null>(null);
  const [lowerTab, setLowerTab] = useState<'bookings' | 'vouchers' | 'invoice_lines'>('bookings');
  const [selectedAgreementNo, setSelectedAgreementNo] = useState<string | null>(null);
  const [hasUserSelectedAgreement, setHasUserSelectedAgreement] = useState<boolean>(false);
  const [selectedVoucherNo, setSelectedVoucherNo] = useState<string | null>(null);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  // Agreement Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Booking Pagination & Search
  const [bookingSearchQuery, setBookingSearchQuery] = useState('');
  const [bookingCurrentPage, setBookingCurrentPage] = useState(1);
  const [bookingPageSize, setBookingPageSize] = useState(10);
  const [cancellingBookingNo, setCancellingBookingNo] = useState<string | null>(null);
  const [confirmCancelBookingNo, setConfirmCancelBookingNo] = useState<string | null>(null);

  const handleCancelBookingRow = async (bNo: string) => {
    if (!bNo || cancellingBookingNo) return;
    setCancellingBookingNo(bNo);
    try {
      const res = await cancelReservationBooking(bNo);
      if (res.success) {
        setBookingResults((prev) =>
          prev.map((item) =>
            item.agreementNo === bNo || item.bookingNo === bNo
              ? { ...item, bookingStatus: 'Cancelled' }
              : item
          )
        );
      }
      setActionSuccessMsg(res.message);
      setTimeout(() => setActionSuccessMsg(null), 4000);
    } finally {
      setCancellingBookingNo(null);
      setConfirmCancelBookingNo(null);
    }
  };

  // Automatically switch to Booking Details view when top navbar filter is triggered
  useEffect(() => {
    const handleShowBookings = () => {
      setActiveBillingSection('booking_details');
    };
    window.addEventListener('billing:show-bookings', handleShowBookings);
    return () => window.removeEventListener('billing:show-bookings', handleShowBookings);
  }, []);

  // Select initial agreement for billing view from GetAgreementByDifferentFilters (prefer Open agreement = Active)
  const lastInitializedAgrRef = useRef<string | null>(null);
  const isAgreementOpen = (agr?: { agreementStatus?: string | null } | null) =>
    (agr?.agreementStatus || '').trim().toLowerCase() === 'open';

  useEffect(() => {
    const openIdx = agreementResults.findIndex((a) => isAgreementOpen(a));
    const initialIdx = openIdx >= 0 ? openIdx : 0;
    const initialAgr = agreementResults[initialIdx];
    if (initialAgr?.agreementNo && lastInitializedAgrRef.current !== initialAgr.agreementNo) {
      lastInitializedAgrRef.current = initialAgr.agreementNo;
      setSelectedHeaderIdx(initialIdx);
      setSelectedAgreementNo(initialAgr.agreementNo);
      setHasUserSelectedAgreement(true);
      const workspaceCustId =
        customer.id && customer.id !== '—'
          ? parseInt(String(customer.id).replace(/\D/g, ''), 10) || undefined
          : undefined;
      const resolvedCustId = initialAgr.customer?.id || initialAgr.customerId || workspaceCustId;
      loadBillingForAgreement(initialAgr.agreementNo, resolvedCustId);
    } else if (!initialAgr) {
      lastInitializedAgrRef.current = null;
      setSelectedHeaderIdx(0);
      setSelectedAgreementNo(null);
      setHasUserSelectedAgreement(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agreementResults, customer.id]);

  const handleSelectAgreement = async (
    bNo: string,
    custId?: number,
    targetTab: 'vouchers' | 'invoice_lines' = 'vouchers'
  ) => {
    setSelectedAgreementNo(bNo);
    setHasUserSelectedAgreement(true);
    const matchedIdx = agreementResults.findIndex((a) => a.agreementNo === bNo);
    if (matchedIdx >= 0) {
      setSelectedHeaderIdx(matchedIdx);
    }
    setActiveBillingSection('agreements_billing');
    setLowerTab(targetTab);
    const workspaceCustId =
      customer.id && customer.id !== '—'
        ? parseInt(String(customer.id).replace(/\D/g, ''), 10)
        : undefined;
    const resolvedCustId = custId && custId > 0 ? custId : workspaceCustId;
    const res = await loadBillingForAgreement(bNo, resolvedCustId);
    showFeedback(res.message);
  };

  // Agreement Filter Controls (maps directly to GetAgreementByDifferentFilters API)
  const [agreementCustomerId, setAgreementCustomerId] = useState<string>(() => {
    return customer.id && customer.id !== '—' ? customer.id : '';
  });
  const [agreementFromDate, setAgreementFromDate] = useState<string>('');
  const [agreementToDate, setAgreementToDate] = useState<string>('');
  const [agreementStatusFilter, setAgreementStatusFilter] = useState<string>('all');
  const [agreementSearchQuery, setAgreementSearchQuery] = useState<string>('');
  const [agreementFilterNotice, setAgreementFilterNotice] = useState<string | null>(null);

  // Deposits Tab State (maps directly to GetDeposit API)
  const [depositCustomerId, setDepositCustomerId] = useState<string>(() => {
    return customer.id && customer.id !== '—' ? customer.id : '';
  });
  const [depositAgreementNo, setDepositAgreementNo] = useState<string>('');
  const [depositsList, setDepositsList] = useState<DepositItem[]>([]);
  const [isLoadingDeposits, setIsLoadingDeposits] = useState<boolean>(false);
  const [hasLoadedDeposits, setHasLoadedDeposits] = useState<boolean>(false);
  const [depositNotice, setDepositNotice] = useState<string | null>(null);
  const [depositCurrentPage, setDepositCurrentPage] = useState<number>(1);
  const [depositPageSize, setDepositPageSize] = useState<number>(10);

  const fetchDeposits = async (custIdStr: string, agrNoStr: string) => {
    const cleanCust = custIdStr.trim();
    const parsedCustId = cleanCust ? parseInt(cleanCust.replace(/\D/g, ''), 10) || undefined : undefined;
    const cleanAgr = agrNoStr.trim() || undefined;

    if (!parsedCustId && !cleanAgr) {
      setDepositNotice('Enter a Customer ID or Agreement No. to search deposits.');
      return;
    }

    setIsLoadingDeposits(true);
    setDepositNotice(null);
    setHasLoadedDeposits(true);
    setDepositCurrentPage(1);
    try {
      const res = await apiService.getDeposit({
        customerId: parsedCustId,
        agreementNo: cleanAgr,
      });
      if (res.success && res.result?.items) {
        setDepositsList(res.result.items);
        if (res.result.items.length === 0) {
          setDepositNotice('No deposits found for the selected criteria.');
        }
      } else {
        setDepositsList([]);
        setDepositNotice(res.error || 'No deposits found.');
      }
    } catch {
      setDepositsList([]);
      setDepositNotice('Unable to load deposits right now.');
    } finally {
      setIsLoadingDeposits(false);
    }
  };

  const handleOpenDepositsTab = () => {
    setActiveBillingSection('deposits');
    if (!hasLoadedDeposits && !isLoadingDeposits) {
      const defaultCust = depositCustomerId || (customer.id && customer.id !== '—' ? customer.id : '');
      if (defaultCust || depositAgreementNo.trim()) {
        fetchDeposits(defaultCust, depositAgreementNo);
      }
    }
  };

  const handleSearchDeposits = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetchDeposits(depositCustomerId, depositAgreementNo);
  };

  const handleResetDeposits = async () => {
    const defaultCust = customer.id && customer.id !== '—' ? customer.id : '';
    setDepositCustomerId(defaultCust);
    setDepositAgreementNo('');
    setDepositNotice(null);
    if (defaultCust) {
      await fetchDeposits(defaultCust, '');
    } else {
      setDepositsList([]);
      setHasLoadedDeposits(false);
    }
  };

  // Sync Customer ID whenever the active workspace customer changes
  const prevCustomerIdRef = useRef<string>(customer.id);
  useEffect(() => {
    const nextId = customer.id && customer.id !== '—' ? customer.id : '';
    if (prevCustomerIdRef.current !== customer.id) {
      prevCustomerIdRef.current = customer.id;
      setAgreementCustomerId(nextId);
      setAgreementFromDate('');
      setAgreementToDate('');
      setAgreementStatusFilter('all');
      setAgreementSearchQuery('');
      setAgreementFilterNotice(null);
      setDepositCustomerId(nextId);
      setDepositAgreementNo('');
      setDepositsList([]);
      setHasLoadedDeposits(false);
      setDepositNotice(null);
      setDepositCurrentPage(1);
      if (activeBillingSection === 'deposits' && nextId) {
        fetchDeposits(nextId, '');
      }
    } else {
      if (nextId && !agreementCustomerId) {
        setAgreementCustomerId(nextId);
      }
      if (nextId && !depositCustomerId) {
        setDepositCustomerId(nextId);
      }
    }
  }, [customer.id]);

  // Display agreements returned directly from GetAgreementByDifferentFilters API
  const filteredAgreements = agreementResults;

  // Filter Bookings from top navbar search
  const filteredBookings = useMemo(() => {
    return bookingResults.filter((b) => {
      if (!bookingSearchQuery.trim()) return true;
      const q = bookingSearchQuery.trim().toLowerCase();
      const bNo = (b.bookingNo || b.agreementNo || `BKG-${b.id}`).toLowerCase();
      const plate = ((b as any).vehicle?.plateNo || (b as any).plateNo || '').toLowerCase();
      const confNo = ((b as any).bookingConfirmationNumber || (b as any).confirmationNo || '').toLowerCase();
      return bNo.includes(q) || plate.includes(q) || confNo.includes(q);
    });
  }, [bookingResults, bookingSearchQuery]);

  const totalBookingPages = Math.ceil(filteredBookings.length / bookingPageSize) || 1;
  const paginatedBookingsList = filteredBookings.slice(
    (bookingCurrentPage - 1) * bookingPageSize,
    bookingCurrentPage * bookingPageSize
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [filteredAgreements]);

  const totalPages = Math.ceil(filteredAgreements.length / pageSize) || 1;
  const paginatedBookings = filteredAgreements.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const getPageNumbers = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | string)[] = [];
    if (currentPage <= 4) {
      pages.push(1, 2, 3, 4, 5, '...', totalPages);
    } else if (currentPage >= totalPages - 3) {
      pages.push(1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
    } else {
      pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
    }
    return pages;
  };

  const selectedHeaderAgreement = agreementResults[selectedHeaderIdx] || agreementResults[0] || null;
  const isHeaderActive = isAgreementOpen(selectedHeaderAgreement);

  const formatAgrDateTime = (iso?: string | null) => {
    if (!iso) return '—';
    const [d, t] = iso.split(/T| /);
    if (!d) return '—';
    return t ? `${d} ${t.slice(0, 5)}` : d;
  };

  const getAgrStatusVariant = (status?: string | null): 'green' | 'amber' | 'red' | 'gray' => {
    const s = (status || '').toLowerCase();
    if (s === 'open' || s === 'active' || s === 'confirmed') return 'green';
    if (s === 'preclosed' || s === 'pending' || s === 'new') return 'amber';
    if (s === 'cancelled' || s === 'voided') return 'red';
    return 'gray';
  };

  const displayedRental = useMemo(() => {
    if (!selectedHeaderAgreement) {
      return {
        agreementNo: '—',
        status: '—',
        pickupLocation: '—',
        pickupDateTime: '—',
        returnDateTime: '—',
        vehicle: {
          model: '—',
          category: '',
          plateNo: '',
        },
      };
    }
    const agr = selectedHeaderAgreement as any;
    const makeModel = [agr.vehicle?.make, agr.vehicle?.model].filter(Boolean).join(' ').trim();
    const groupName = agr.vehicleGroup?.name || agr.vehicleGroup?.description || '';
    const model = makeModel || groupName || agr.vehicleType || 'Rental Vehicle';
    const category = groupName && groupName.toLowerCase() !== model.toLowerCase() ? groupName : '';
    return {
      agreementNo: agr.agreementNo || `AGR-${agr.id}`,
      status: agr.agreementStatus || agr.bookingStatus || '—',
      pickupLocation: agr.pickupLocation || agr.location || '—',
      pickupDateTime: formatAgrDateTime(agr.startDate),
      returnDateTime: formatAgrDateTime(agr.endDate),
      vehicle: {
        model,
        category,
        plateNo: agr.vehicle?.plateNo || agr.plateNo || '',
      },
    };
  }, [selectedHeaderAgreement]);

  const showFeedback = (msg: string) => {
    setActionSuccessMsg(msg);
    setTimeout(() => setActionSuccessMsg(null), 4000);
  };

  const handleSendInvoice = async () => {
    const res = await fetchInvoiceDetails(billingSummary.invoiceNo);
    showFeedback(res.message);
  };

  const handleSendStatement = async () => {
    const res = await fetchStatementOfAccounts();
    showFeedback(res.message);
  };

  const handleApplyApiDateFilter = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAgreementFilterNotice(null);

    const cleanIdStr = agreementCustomerId.trim();
    const custId = cleanIdStr ? parseInt(cleanIdStr.replace(/\D/g, ''), 10) || undefined : undefined;
    const cleanAgrNo = agreementSearchQuery.trim() || undefined;

    if (agreementFromDate && agreementToDate && agreementFromDate > agreementToDate) {
      setAgreementFilterNotice('From date cannot be after To date.');
      return;
    }

    if (!custId && !cleanAgrNo && !agreementFromDate && !agreementToDate) {
      setAgreementFilterNotice('Enter a Customer ID, Agreement, or Date Range to search.');
      return;
    }

    const res = await executeAgreementFilter({
      customerId: custId,
      fromDate: agreementFromDate ? `${agreementFromDate}T00:00:00` : undefined,
      toDate: agreementToDate ? `${agreementToDate}T23:59:59` : undefined,
      status: agreementStatusFilter !== 'all' ? agreementStatusFilter : undefined,
      agreementNo: cleanAgrNo,
      forceRefresh: true,
    });
    if (!res.success && res.message) {
      setAgreementFilterNotice(res.message);
    }
    showFeedback(res.message);
  };

  const handleResetAgreementFilters = async () => {
    const defaultCustIdStr = customer.id && customer.id !== '—' ? customer.id : '';
    setAgreementCustomerId(defaultCustIdStr);
    setAgreementFromDate('');
    setAgreementToDate('');
    setAgreementStatusFilter('all');
    setAgreementSearchQuery('');
    setAgreementFilterNotice(null);

    const parsedCustId = defaultCustIdStr
      ? parseInt(defaultCustIdStr.replace(/\D/g, ''), 10) || undefined
      : undefined;
    if (parsedCustId) {
      const res = await executeAgreementFilter({
        customerId: parsedCustId,
        forceRefresh: true,
      });
      showFeedback(res.message);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-start overflow-y-auto p-2 space-y-2 animate-fade-in">
      {/* Upper Area: Billing Details */}
      <div className="space-y-2 shrink-0">
        {/* 1. Header Card with Rental Agreement Selector (GetAgreementByDifferentFilters: Open = Active, else = Previous) */}
        {selectedHeaderAgreement && (
        <div className="soft-glass-card rounded-2xl p-2.5 space-y-2">
              <div className="flex items-center justify-between pb-1.5 border-b border-indigo-50">
                <div className="flex items-center space-x-2">
                  <h2 className="text-xs font-bold text-slate-900 tracking-tight">
                    Billing — {isHeaderActive ? 'Active' : 'Previous'} Rental Agreement{' '}
                    <span className="font-mono text-indigo-600">{displayedRental.agreementNo}</span>
                  </h2>
                  <Badge variant={getAgrStatusVariant(displayedRental.status)} dot className="text-[10px] py-0.5 px-2.5">
                    {displayedRental.status}
                  </Badge>
                  {actionSuccessMsg && (
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full font-semibold animate-fade-in">
                      {actionSuccessMsg}
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <div className="relative">
                    <select
                      value={selectedHeaderIdx}
                      onChange={(e) => {
                        const idx = Number(e.target.value);
                        setSelectedHeaderIdx(idx);
                        const agr = agreementResults[idx];
                        if (agr?.agreementNo) {
                          setSelectedAgreementNo(agr.agreementNo);
                          setHasUserSelectedAgreement(true);
                          const custId = agr.customer?.id || agr.customerId;
                          loadBillingForAgreement(agr.agreementNo, custId);
                        }
                      }}
                      className="pl-2.5 pr-7 py-1 bg-indigo-50/50 border border-indigo-200/80 rounded-xl text-[10px] font-semibold text-slate-800 appearance-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 focus:outline-hidden cursor-pointer"
                    >
                      {agreementResults.map((agr, idx) => {
                        const agrStatus = agr.agreementStatus || agr.bookingStatus || '';
                        const endDt = agr.endDate ? agr.endDate.split('T')[0] : '';
                        return (
                          <option key={agr.id ?? idx} value={idx}>
                            {isAgreementOpen(agr)
                              ? `Active Rental: ${agr.agreementNo}${agrStatus ? ` (${agrStatus})` : ''}`
                              : `Previous Rental: ${agr.agreementNo}${agrStatus ? ` (${agrStatus}${endDt ? ` • ${endDt}` : ''})` : endDt ? ` (${endDt})` : ''}`}
                          </option>
                        );
                      })}
                    </select>
                    <ChevronDown className="w-3 h-3 text-slate-500 absolute right-1.5 top-1.5 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Quick Info Row */}
              <div className="grid grid-cols-12 gap-2 items-center pt-1.5 text-[11px]">
                <div className="col-span-3 flex items-center space-x-2">
                  <div className="w-10 h-9 bg-blue-50 text-blue-600 rounded flex items-center justify-center border border-blue-100 shrink-0">
                    <Car className="w-4 h-4" />
                  </div>
                  <div className="leading-tight truncate">
                    <h3 className="font-bold text-slate-900 text-xs truncate">{displayedRental.vehicle.model}</h3>
                    {displayedRental.vehicle.category && (
                      <p className="text-slate-500 text-[9px] truncate">{displayedRental.vehicle.category}</p>
                    )}
                  </div>
                </div>

                <div className="col-span-2 border-l border-slate-100 pl-2">
                  <span className="text-[9px] text-slate-400 block">Agreement No.</span>
                  <span className="font-bold text-slate-900 font-mono text-[11px]">
                    {displayedRental.agreementNo}
                  </span>
                </div>

                <div className="col-span-2 border-l border-slate-100 pl-2">
                  <span className="text-[9px] text-slate-400 block">Assigned Plate</span>
                  <div className="flex items-center space-x-1 mt-0.5">
                    <span className="font-bold text-slate-900 font-mono text-[10px]">
                      {displayedRental.vehicle.plateNo || '—'}
                    </span>
                    {displayedRental.vehicle.plateNo && (
                      <button
                        type="button"
                        onClick={() => {
                          const params = new URLSearchParams(window.location.search);
                          params.set('op', 'accidents');
                          params.set('plate', displayedRental.vehicle.plateNo);
                          params.delete('searchBy');
                          params.delete('policeReportNo');
                          navigate(`/operations?${params.toString()}`);
                        }}
                        title={`Check Accident & Police Reports for plate ${displayedRental.vehicle.plateNo}`}
                        className="px-1.5 py-0.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded text-[9px] font-semibold flex items-center space-x-0.5 transition-colors cursor-pointer"
                      >
                        <AlertTriangle className="w-2.5 h-2.5 text-amber-600 shrink-0" />
                        <span>Accidents</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="col-span-2 border-l border-slate-100 pl-2">
                  <span className="text-[9px] text-slate-400 block">Pickup Location</span>
                  <span className="font-medium text-slate-800 text-[10px] truncate block">
                    {displayedRental.pickupLocation}
                  </span>
                </div>

                <div className="col-span-3 border-l border-slate-100 pl-2 flex space-x-3">
                  <div>
                    <span className="text-[9px] text-slate-400 block">Pickup</span>
                    <div className="font-bold text-slate-800 text-[10px]">
                      {displayedRental.pickupDateTime}
                    </div>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-400 block">Return</span>
                    <div className="font-bold text-slate-800 text-[10px]">
                      {displayedRental.returnDateTime}
                    </div>
                  </div>
                </div>
              </div>
        </div>
        )}

        {/* 2. Prominent Security Deposit & Traffic Fines Summary Cards (direct API data only) */}
        {hasUserSelectedAgreement && (isLoadingBillingAgreement ? (
          <div className="soft-glass-card rounded-2xl px-4 py-3 flex items-center justify-center space-x-2 text-slate-500 text-xs font-medium">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" />
            <span>Loading...</span>
          </div>
        ) : (() => {
          const hasDeposit = Number(billingSummary.securityDeposit || 0) > 0;
          const hasTrafficFines =
            Number(billingSummary.fines?.amount || 0) !== 0 ||
            Boolean(billingSummary.fines?.evidenceFile && billingSummary.fines.evidenceFile !== '—');

          if (!hasDeposit && !hasTrafficFines) return null;

          return (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {hasDeposit && (
                <button
                  type="button"
                  onClick={handleOpenDepositsTab}
                  title="View deposit details"
                  className="text-left bg-gradient-to-r from-white via-white to-indigo-50/50 border border-indigo-100/90 border-l-4 border-l-indigo-500 rounded-2xl px-4 py-3 shadow-[0_4px_16px_rgba(99,102,241,0.06)] hover:shadow-[0_6px_20px_rgba(99,102,241,0.12)] hover:border-indigo-200 transition-all flex items-center justify-between gap-4 cursor-pointer group"
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 group-hover:bg-indigo-100/70 transition-colors">
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-slate-800 block leading-tight">
                        Security Deposit
                      </span>
                      {billingSummary.refundStatusSubtext && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-indigo-50/80 border border-indigo-100 text-[10px] font-mono font-semibold text-indigo-700">
                          {billingSummary.refundStatusSubtext}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-3 shrink-0">
                    <div className="text-right">
                      <span className="font-mono font-extrabold text-base text-indigo-700 block leading-tight">
                        AED {billingSummary.securityDeposit.toLocaleString()}
                      </span>
                      {billingSummary.refundStatus && billingSummary.refundStatus !== '—' && (
                        <div className="mt-1 flex justify-end">
                          <Badge
                            variant={
                              ['settled', 'closed', 'refunded'].includes(
                                billingSummary.refundStatus.toLowerCase()
                              )
                                ? 'green'
                                : 'amber'
                            }
                            dot
                            className="text-[10px] py-0.5 px-2"
                          >
                            {billingSummary.refundStatus}
                          </Badge>
                        </div>
                      )}
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                </button>
              )}

              {hasTrafficFines && (
                <button
                  type="button"
                  onClick={() => setActiveBillingSection('traffic_fines')}
                  title="View traffic fines"
                  className="text-left bg-gradient-to-r from-white via-white to-rose-50/50 border border-rose-100/90 border-l-4 border-l-rose-500 rounded-2xl px-4 py-3 shadow-[0_4px_16px_rgba(244,63,94,0.06)] hover:shadow-[0_6px_20px_rgba(244,63,94,0.12)] hover:border-rose-200 transition-all flex items-center justify-between gap-4 cursor-pointer group"
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0 group-hover:bg-rose-100/70 transition-colors">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-slate-800 block leading-tight">
                        Traffic Fines
                      </span>
                      {billingSummary.fines.evidenceFile && billingSummary.fines.evidenceFile !== '—' && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-rose-50/80 border border-rose-100 text-[10px] font-mono font-semibold text-rose-700">
                          {billingSummary.fines.evidenceFile}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-3 shrink-0">
                    <div className="text-right">
                      <span className="font-mono font-extrabold text-base text-rose-700 block leading-tight">
                        AED {billingSummary.fines.amount.toLocaleString()}
                      </span>
                      {billingSummary.fines.status && (
                        <div className="mt-1 flex justify-end">
                          <Badge
                            variant={billingSummary.fines.status === 'Paid' ? 'green' : 'amber'}
                            dot
                            className="text-[10px] py-0.5 px-2"
                          >
                            {billingSummary.fines.status}
                          </Badge>
                        </div>
                      )}
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-rose-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                </button>
              )}
            </div>
          );
        })())}

            {/* 3. Available Actions Bar (Hidden for now) */}
            {/*
            <div className="bg-white border border-slate-200 rounded p-1.5 shadow-2xs flex flex-wrap items-center gap-1.5 text-[10px]">
              <span className="font-bold text-slate-800 mr-1">Actions:</span>
              <button
                onClick={handleSendInvoice}
                className="px-2 py-0.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded font-semibold flex items-center space-x-1"
              >
                <FileText className="w-2.5 h-2.5 text-slate-500" />
                <span>Send Invoice</span>
              </button>
              <button
                onClick={handleSendStatement}
                className="px-2 py-0.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded font-semibold flex items-center space-x-1"
              >
                <FileText className="w-2.5 h-2.5 text-slate-500" />
                <span>Send Statement</span>
              </button>
              <button
                type="button"
                disabled={!selectedAgreementNo}
                onClick={async () => {
                  if (billingSummary.invoiceNo && selectedInvoiceLines.length === 0) {
                    await fetchInvoiceDetails(billingSummary.invoiceNo);
                  }
                  setLowerTab('invoice_lines');
                }}
                className={`px-2 py-0.5 rounded font-semibold flex items-center space-x-1 transition-all ${
                  !selectedAgreementNo
                    ? 'bg-slate-50 border border-slate-200 text-slate-400 opacity-60 cursor-not-allowed'
                    : 'bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 cursor-pointer shadow-2xs'
                }`}
                title="View itemized invoice lines & charges"
              >
                <FileText className="w-2.5 h-2.5 text-slate-500" />
                <span>View Invoice</span>
              </button>
              <button
                type="button"
                disabled={lowerTab === 'bookings'}
                onClick={() => lowerTab !== 'bookings' && setLowerTab('vouchers')}
                className={`px-2 py-0.5 rounded font-semibold flex items-center space-x-1 transition-all ${
                  lowerTab === 'bookings'
                    ? 'bg-slate-50 border border-slate-200 text-slate-400 opacity-60 cursor-default'
                    : 'bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 cursor-pointer'
                }`}
                title={lowerTab === 'bookings' ? 'Select an agreement first to explore vouchers' : 'Explore vouchers for selected agreement'}
              >
                <Receipt className="w-2.5 h-2.5 text-slate-500" />
                <span>Explore Vouchers</span>
              </button>
              <button
                onClick={() => showFeedback('Payment link dispatched!')}
                className="px-2 py-0.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded font-semibold flex items-center space-x-1"
              >
                <LinkIcon className="w-2.5 h-2.5 text-slate-500" />
                <span>Payment Link</span>
              </button>
              <button
                onClick={() => setActiveNavTab('cases')}
                className="px-2 py-0.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded font-semibold flex items-center space-x-1"
              >
                <AlertTriangle className="w-2.5 h-2.5 text-slate-500" />
                <span>Raise Dispute</span>
              </button>
              <button
                onClick={() => showFeedback('Refund approval submitted to Finance!')}
                className="px-2 py-0.5 bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 text-emerald-700 rounded font-semibold flex items-center space-x-1"
              >
                <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                <span>Request Refund Approval</span>
              </button>

              {actionSuccessMsg && (
                <span className="text-emerald-700 font-bold ml-2 animate-fade-in">{actionSuccessMsg}</span>
              )}
            </div>
            */}

            {/* 4. Single Clean Tabbed Container for Connected Billing Flow */}
            {isSearchingBooking || isSearchingAgreement ? (
              <div className="soft-glass-card rounded-2xl p-8 text-center text-slate-400">
                <Loader2 className="w-5 h-5 animate-spin mx-auto text-indigo-600" />
                <span className="text-xs text-slate-500 mt-2 block font-medium">
                  Loading...
                </span>
              </div>
            ) : (
              <div className="soft-glass-card rounded-2xl p-2.5 space-y-2 animate-fade-in">
                {/* View Switcher: Bookings, Agreements, Deposits, Traffic Fines, Salik & Darb Tolls */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-indigo-50">
                  <div className="flex flex-wrap items-center gap-1 bg-indigo-50/60 border border-indigo-100/90 p-1 rounded-xl text-xs font-semibold text-slate-600">
                    <button
                      type="button"
                      onClick={() => setActiveBillingSection('booking_details')}
                      className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                        activeBillingSection === 'booking_details'
                          ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_3px_10px_rgba(79,70,229,0.28)] font-bold'
                          : 'hover:text-slate-900 hover:bg-white/70 text-slate-600'
                      }`}
                    >
                      <Search className={`w-3.5 h-3.5 ${activeBillingSection === 'booking_details' ? 'text-white' : 'text-indigo-500'}`} />
                      <span>Booking Details</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold border ${
                          activeBillingSection === 'booking_details'
                            ? 'bg-white/20 text-white border-white/25'
                            : 'bg-indigo-50 text-indigo-600 border-indigo-100'
                        }`}
                      >
                        {filteredBookings.length}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveBillingSection('agreements_billing')}
                      className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                        activeBillingSection === 'agreements_billing'
                          ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_3px_10px_rgba(79,70,229,0.28)] font-bold'
                          : 'hover:text-slate-900 hover:bg-white/70 text-slate-600'
                      }`}
                    >
                      <FileText className={`w-3.5 h-3.5 ${activeBillingSection === 'agreements_billing' ? 'text-white' : 'text-purple-500'}`} />
                      <span>Rental Agreements & Billing</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold border ${
                          activeBillingSection === 'agreements_billing'
                            ? 'bg-white/20 text-white border-white/25'
                            : 'bg-purple-50 text-purple-700 border-purple-100'
                        }`}
                      >
                        {filteredAgreements.length}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveBillingSection('statement')}
                      className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                        activeBillingSection === 'statement'
                          ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_3px_10px_rgba(79,70,229,0.28)] font-bold'
                          : 'hover:text-slate-900 hover:bg-white/70 text-slate-600'
                      }`}
                    >
                      <FileSpreadsheet className={`w-3.5 h-3.5 ${activeBillingSection === 'statement' ? 'text-white' : 'text-emerald-500'}`} />
                      <span>Statement</span>
                      {statementCount !== null && (
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold border ${
                            activeBillingSection === 'statement'
                              ? 'bg-white/20 text-white border-white/25'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-100'
                          }`}
                        >
                          {statementCount}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenDepositsTab}
                      className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                        activeBillingSection === 'deposits'
                          ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_3px_10px_rgba(79,70,229,0.28)] font-bold'
                          : 'hover:text-slate-900 hover:bg-white/70 text-slate-600'
                      }`}
                    >
                      <CreditCard className={`w-3.5 h-3.5 ${activeBillingSection === 'deposits' ? 'text-white' : 'text-teal-500'}`} />
                      <span>Deposits</span>
                      {hasLoadedDeposits && (
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold border ${
                            activeBillingSection === 'deposits'
                              ? 'bg-white/20 text-white border-white/25'
                              : 'bg-teal-50 text-teal-700 border-teal-100'
                          }`}
                        >
                          {depositsList.length}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveBillingSection('traffic_fines')}
                      className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                        activeBillingSection === 'traffic_fines'
                          ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_3px_10px_rgba(79,70,229,0.28)] font-bold'
                          : 'hover:text-slate-900 hover:bg-white/70 text-slate-600'
                      }`}
                    >
                      <ShieldAlert className={`w-3.5 h-3.5 ${activeBillingSection === 'traffic_fines' ? 'text-white' : 'text-rose-500'}`} />
                      <span>Traffic Fines</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveBillingSection('salik_tolls')}
                      className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                        activeBillingSection === 'salik_tolls'
                          ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_3px_10px_rgba(79,70,229,0.28)] font-bold'
                          : 'hover:text-slate-900 hover:bg-white/70 text-slate-600'
                      }`}
                    >
                      <Receipt className={`w-3.5 h-3.5 ${activeBillingSection === 'salik_tolls' ? 'text-white' : 'text-amber-500'}`} />
                      <span>Salik Tolls</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveBillingSection('darb_tolls')}
                      className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                        activeBillingSection === 'darb_tolls'
                          ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_3px_10px_rgba(79,70,229,0.28)] font-bold'
                          : 'hover:text-slate-900 hover:bg-white/70 text-slate-600'
                      }`}
                    >
                      <Receipt className={`w-3.5 h-3.5 ${activeBillingSection === 'darb_tolls' ? 'text-white' : 'text-sky-500'}`} />
                      <span>Darb Tolls</span>
                    </button>
                  </div>

                  <span className="text-[10px] text-slate-400">
                    {activeBillingSection === 'agreements_billing'
                      ? 'Agreements → Vouchers (Receipts) → Invoices (Charges)'
                      : activeBillingSection === 'statement'
                      ? 'Customer Statement of Accounts (Ledger & Balances)'
                      : activeBillingSection === 'deposits'
                      ? 'Customer & Agreement Security Deposits'
                      : activeBillingSection === 'traffic_fines'
                      ? 'Traffic Fines by Agreement or Date Range'
                      : activeBillingSection === 'salik_tolls'
                      ? 'Salik Toll Charges by Plate No.'
                      : activeBillingSection === 'darb_tolls'
                      ? 'Darb Toll Charges by Plate No.'
                      : 'Filtered via Top Navbar Booking Search'}
                  </span>
                </div>

                {/* Keep Statement, Traffic Fines, Salik & Darb mounted per customer so lookup results persist across Billing tabs */}
                <div
                  key={customer.id && customer.id !== '—' ? customer.id : customer.mobile || 'none'}
                  className={
                    ['statement', 'traffic_fines', 'salik_tolls', 'darb_tolls'].includes(activeBillingSection)
                      ? ''
                      : 'hidden'
                  }
                >
                  <div className={activeBillingSection === 'statement' ? '' : 'hidden'}>
                    <StatementOfAccountsView
                      isActive={activeBillingSection === 'statement'}
                      onCountChange={setStatementCount}
                    />
                  </div>
                  <div className={activeBillingSection === 'traffic_fines' ? '' : 'hidden'}>
                    <TrafficFinesView />
                  </div>
                  <div className={activeBillingSection === 'salik_tolls' ? '' : 'hidden'}>
                    <TollsLookupView mode="salik" />
                  </div>
                  <div className={activeBillingSection === 'darb_tolls' ? '' : 'hidden'}>
                    <TollsLookupView mode="darb" />
                  </div>
                </div>

                {['statement', 'traffic_fines', 'salik_tolls', 'darb_tolls'].includes(activeBillingSection) ? null : activeBillingSection === 'booking_details' ? (
                  /* Booking Details Table (Populated by Top Navbar Filter) */
                  <div className="space-y-2 animate-fade-in">
                    <div className="bg-slate-50 p-2 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[10px]">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-700 flex items-center space-x-1">
                          <Calendar className="w-3 h-3 text-blue-600" />
                          <span>Bookings:</span>
                        </span>
                        <div className="relative">
                          <Search className="w-2.5 h-2.5 text-slate-400 absolute left-1.5 top-1.5 pointer-events-none" />
                          <input
                            type="text"
                            value={bookingSearchQuery}
                            onChange={(e) => setBookingSearchQuery(e.target.value)}
                            placeholder="Search booking"
                            className="pl-5 pr-2 py-0.5 bg-white border border-slate-300 rounded text-[10px] text-slate-700 focus:ring-1 focus:ring-blue-500 w-44"
                          />
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 text-[10px] text-slate-500">
                        <span>Rows:</span>
                        <select
                          value={bookingPageSize}
                          onChange={(e) => {
                            setBookingPageSize(Number(e.target.value));
                            setBookingCurrentPage(1);
                          }}
                          className="bg-white border border-slate-300 rounded px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 cursor-pointer"
                        >
                          <option value={10}>10 / page</option>
                          <option value={15}>15 / page</option>
                          <option value={25}>25 / page</option>
                        </select>
                        <span className="text-slate-400">|</span>
                        <span className="font-semibold text-slate-700">{filteredBookings.length} booking records</span>
                      </div>
                    </div>

                    <div className="border border-slate-200 rounded overflow-hidden">
                      <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
                        <table className="w-full text-left text-[11px] select-text">
                          <thead className="bg-slate-50 text-[10px] text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider sticky top-0 z-10 shadow-2xs">
                            <tr>
                              <th className="py-1.5 px-3 bg-slate-50">Booking No.</th>
                              <th className="py-1.5 px-3 bg-slate-50">Booking Status</th>
                              <th className="py-1.5 px-3 bg-slate-50">Vehicle / Group</th>
                              <th className="py-1.5 px-3 bg-slate-50">Booking Dates</th>
                              <th className="py-1.5 px-3 bg-slate-50">Location</th>
                              <th className="py-1.5 px-3 bg-slate-50">Total Charges</th>
                              <th className="py-1.5 px-3 bg-slate-50 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {paginatedBookingsList.length > 0 ? (
                              paginatedBookingsList.map((b) => {
                                const bNo = b.agreementNo || b.bookingNo || `BKG-${b.id}`;
                                const status = b.bookingStatus || 'New';
                                const isClosed = status === 'Closed';
                                const prefix = ((b as any).agreementNoPrefix || bNo.replace(/\d.*$/, '')).toUpperCase();
                                const isActualBooking =
                                  (b as any).isBooking === true ||
                                  (prefix.length >= 7 && prefix[3] === 'B') ||
                                  Boolean((b as any).bookingConfirmationNumber);
                                const agrStatusLower = (b.agreementStatus || '').toLowerCase();
                                const statusLower = status.toLowerCase();
                                const canCancelBooking =
                                  isActualBooking &&
                                  (statusLower === 'new' || statusLower === 'confirmed' || statusLower === 'pending') &&
                                  !['closed', 'preclosed', 'cancelled', 'voided'].includes(agrStatusLower);

                                return (
                                  <tr key={b.id || bNo} className="hover:bg-slate-50/70 transition-colors">
                                    <td className="py-1.5 px-3">
                                      <span className="font-mono font-bold text-slate-900 text-xs block">{bNo}</span>
                                      {(b as any).bookingRefNo && (
                                        <span className="text-[9px] text-slate-400 font-mono">Ref: {(b as any).bookingRefNo}</span>
                                      )}
                                    </td>
                                    <td className="py-1.5 px-3">
                                      <Badge
                                        variant={
                                          status === 'Confirmed'
                                            ? 'blue'
                                            : isClosed
                                            ? 'gray'
                                            : status === 'Cancelled'
                                            ? 'red'
                                            : 'green'
                                        }
                                        className="text-[9px] py-0 px-1.5"
                                      >
                                        {status}
                                      </Badge>
                                    </td>
                                    <td className="py-1.5 px-3 text-slate-700 text-[10px]">
                                      {b.vehicleGroup?.name ? `Group ${b.vehicleGroup.name}` : 'Rental Vehicle'}
                                    </td>
                                    <td className="py-1.5 px-3 text-slate-600 text-[10px]">
                                      <span>{b.startDate?.split('T')[0] || '—'} → {b.endDate?.split('T')[0] || '—'}</span>
                                    </td>
                                    <td className="py-1.5 px-3 text-slate-600 text-[10px]">
                                      {b.location || (b as any).pickupLocation || 'Dubai'}
                                    </td>
                                    <td className="py-1.5 px-3 font-mono font-bold text-slate-900">
                                      AED {Number(b.totalCharges || 0).toLocaleString()}
                                    </td>
                                    <td className="py-1.5 px-3 text-right">
                                      <div className="flex items-center justify-end space-x-1.5">
                                        {canCancelBooking && (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              openUpdateBookingModal(b);
                                            }}
                                            className="px-2 py-0.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded text-[9px] font-semibold flex items-center space-x-0.5 transition-colors cursor-pointer"
                                            title="Update Booking"
                                          >
                                            <Edit3 className="w-2.5 h-2.5 text-blue-600" />
                                            <span>Update</span>
                                          </button>
                                        )}
                                        {canCancelBooking && (
                                          <button
                                            type="button"
                                            disabled={cancellingBookingNo === bNo}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setConfirmCancelBookingNo(bNo);
                                            }}
                                            className="px-2 py-0.5 bg-rose-50 hover:bg-rose-100 disabled:opacity-45 disabled:cursor-not-allowed text-rose-700 border border-rose-200 rounded text-[9px] font-semibold flex items-center space-x-0.5 transition-colors cursor-pointer"
                                            title="Cancel Booking"
                                          >
                                            <XCircle className="w-2.5 h-2.5 text-rose-600" />
                                            <span>{cancellingBookingNo === bNo ? 'Loading...' : 'Cancel'}</span>
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            const params = new URLSearchParams(window.location.search);
                                            params.set('op', 'accidents');
                                            params.set('searchBy', 'policeReportNo');
                                            params.delete('plate');
                                            const reportNo = (b as any).policeReportNo;
                                            if (reportNo) params.set('policeReportNo', String(reportNo));
                                            else params.delete('policeReportNo');
                                            navigate(`/operations?${params.toString()}`);
                                          }}
                                          className="px-2 py-0.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded text-[9px] font-semibold flex items-center space-x-0.5 transition-colors cursor-pointer"
                                          title="Check Accident & Police Reports"
                                        >
                                          <AlertTriangle className="w-2.5 h-2.5 text-amber-600" />
                                          <span>Accidents</span>
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })
                            ) : (
                              <tr>
                                <td colSpan={7} className="py-8 text-center text-slate-400 text-xs">
                                  No booking records found. Use the <strong>Filter Bookings</strong> button in the top navbar to filter by date range or booking status.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                ) : activeBillingSection === 'deposits' ? (
                  /* Deposits Table (Populated by GetDeposit API) */
                  (() => {
                    const depTotalAmount = depositsList.reduce((s, d) => s + Math.abs(Number(d.amount || 0)), 0);
                    const depTotalUsed = depositsList.reduce((s, d) => s + Math.abs(Number(d.amountUsed || 0)), 0);
                    const depTotalRefunded = depositsList.reduce((s, d) => s + Math.abs(Number(d.amountRefunded || 0)), 0);
                    const depTotalRemaining = depositsList.reduce((s, d) => s + Math.abs(Number(d.amountRemaining || 0)), 0);
                    const hasDepNotes = depositsList.some((d) => Boolean(d.notes?.trim()));
                    const hasDepUrl = depositsList.some((d) => Boolean(d.url));
                    const totalDepPages = Math.max(1, Math.ceil(depositsList.length / depositPageSize));
                    const paginatedDeposits = depositsList.slice(
                      (depositCurrentPage - 1) * depositPageSize,
                      depositCurrentPage * depositPageSize
                    );
                    const defaultCust = customer.id && customer.id !== '—' ? customer.id : '';

                    return (
                      <div className="space-y-2 animate-fade-in">
                        <form
                          onSubmit={handleSearchDeposits}
                          className="bg-slate-50 p-2 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[10px]"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-slate-700 flex items-center space-x-1">
                              <Filter className="w-3 h-3 text-blue-600" />
                              <span>Filter Deposits:</span>
                            </span>

                            <div className="flex items-center space-x-1">
                              <span className="text-slate-500 font-medium">Customer ID:</span>
                              <input
                                type="text"
                                value={depositCustomerId}
                                onChange={(e) => {
                                  setDepositCustomerId(e.target.value);
                                  if (depositNotice) setDepositNotice(null);
                                }}
                                placeholder="Customer ID"
                                className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[10px] text-slate-700 font-mono focus:ring-1 focus:ring-blue-500 w-24"
                              />
                            </div>

                            <div className="relative">
                              <Search className="w-2.5 h-2.5 text-slate-400 absolute left-1.5 top-1.5 pointer-events-none" />
                              <input
                                type="text"
                                value={depositAgreementNo}
                                onChange={(e) => {
                                  setDepositAgreementNo(e.target.value);
                                  if (depositNotice) setDepositNotice(null);
                                }}
                                placeholder="Agreement No."
                                className="pl-5 pr-2 py-0.5 bg-white border border-slate-300 rounded text-[10px] text-slate-700 font-mono focus:ring-1 focus:ring-blue-500 w-36"
                              />
                            </div>
                          </div>

                          <div className="flex items-center space-x-1.5">
                            <div className="flex items-center space-x-1 text-[10px] text-slate-600 mr-1">
                              <span className="font-medium">Rows:</span>
                              <select
                                value={depositPageSize}
                                onChange={(e) => {
                                  setDepositPageSize(Number(e.target.value));
                                  setDepositCurrentPage(1);
                                }}
                                className="bg-white border border-slate-300 rounded px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 cursor-pointer"
                              >
                                <option value={10}>10 / page</option>
                                <option value={15}>15 / page</option>
                                <option value={25}>25 / page</option>
                              </select>
                            </div>
                            {(depositCustomerId !== defaultCust || depositAgreementNo) && (
                              <button
                                type="button"
                                onClick={handleResetDeposits}
                                disabled={isLoadingDeposits}
                                className="px-2 py-0.5 bg-white hover:bg-slate-100 disabled:opacity-50 text-slate-600 border border-slate-300 rounded text-[10px] font-medium flex items-center space-x-0.5 cursor-pointer"
                              >
                                <RotateCcw className="w-2.5 h-2.5 text-slate-500" />
                                <span>Reset</span>
                              </button>
                            )}
                            <button
                              type="submit"
                              disabled={isLoadingDeposits}
                              className="px-2.5 py-0.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded text-[10px] font-semibold flex items-center space-x-1 transition-colors cursor-pointer shadow-2xs"
                            >
                              <Search className="w-2.5 h-2.5" />
                              <span>{isLoadingDeposits ? 'Loading...' : 'Search'}</span>
                            </button>
                          </div>
                        </form>

                        {depositNotice && (
                          <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 flex items-center justify-between">
                            <span>{depositNotice}</span>
                            <button
                              type="button"
                              onClick={() => setDepositNotice(null)}
                              className="text-amber-600 hover:text-amber-900 ml-2 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        )}

                        {depositsList.length > 0 && (
                          <div className="grid grid-cols-5 gap-2 p-2 bg-slate-50 border border-slate-200 rounded text-[10px]">
                            <div>
                              <span className="text-[9px] text-slate-400 uppercase block">Deposits</span>
                              <strong className="font-mono text-slate-900">{depositsList.length}</strong>
                            </div>
                            <div>
                              <span className="text-[9px] text-slate-400 uppercase block">Total Amount</span>
                              <strong className="font-mono text-slate-900">AED {depTotalAmount.toFixed(2)}</strong>
                            </div>
                            <div>
                              <span className="text-[9px] text-slate-400 uppercase block">Used</span>
                              <strong className="font-mono text-slate-700">AED {depTotalUsed.toFixed(2)}</strong>
                            </div>
                            <div>
                              <span className="text-[9px] text-slate-400 uppercase block">Refunded</span>
                              <strong className="font-mono text-emerald-700">AED {depTotalRefunded.toFixed(2)}</strong>
                            </div>
                            <div>
                              <span className="text-[9px] text-slate-400 uppercase block">Remaining</span>
                              <strong className="font-mono text-blue-700">AED {depTotalRemaining.toFixed(2)}</strong>
                            </div>
                          </div>
                        )}

                        <div className="border border-slate-200 rounded overflow-hidden">
                          <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
                            <table className="w-full text-left text-[11px] select-text">
                              <thead className="bg-slate-50 text-[10px] text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider sticky top-0 z-10 shadow-2xs">
                                <tr>
                                  <th className="py-1.5 px-3 bg-slate-50">Voucher No.</th>
                                  <th className="py-1.5 px-3 bg-slate-50">Date</th>
                                  <th className="py-1.5 px-3 bg-slate-50 text-right">Amount</th>
                                  <th className="py-1.5 px-3 bg-slate-50 text-right">Used</th>
                                  <th className="py-1.5 px-3 bg-slate-50 text-right">Refunded</th>
                                  <th className="py-1.5 px-3 bg-slate-50 text-right">Remaining</th>
                                  <th className="py-1.5 px-3 bg-slate-50 text-center">Status</th>
                                  {hasDepNotes && <th className="py-1.5 px-3 bg-slate-50">Notes</th>}
                                  {hasDepUrl && <th className="py-1.5 px-3 bg-slate-50 text-right">Receipt</th>}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {isLoadingDeposits ? (
                                  <tr>
                                    <td
                                      colSpan={7 + (hasDepNotes ? 1 : 0) + (hasDepUrl ? 1 : 0)}
                                      className="py-8 text-center text-slate-500 text-xs font-medium"
                                    >
                                      Loading...
                                    </td>
                                  </tr>
                                ) : paginatedDeposits.length > 0 ? (
                                  paginatedDeposits.map((dep, idx) => {
                                    const depStatus =
                                      (dep.statusName && dep.statusName !== 'NA' ? dep.statusName : '') ||
                                      dep.statusText ||
                                      (dep.isClosed ? 'Settled' : 'Open');
                                    const statusLower = depStatus.toLowerCase();
                                    return (
                                      <tr key={dep.id ?? idx} className="hover:bg-slate-50/70 transition-colors">
                                        <td className="py-1.5 px-3 font-mono font-bold text-slate-900">
                                          {dep.voucherNo || `DEP-${dep.id}`}
                                        </td>
                                        <td className="py-1.5 px-3 font-mono text-slate-600 text-[10px] whitespace-nowrap">
                                          {formatAgrDateTime(dep.date)}
                                        </td>
                                        <td className="py-1.5 px-3 font-mono font-bold text-slate-900 text-right whitespace-nowrap">
                                          AED {Number(dep.amount || 0).toFixed(2)}
                                        </td>
                                        <td className="py-1.5 px-3 font-mono text-slate-700 text-right whitespace-nowrap">
                                          AED {Number(dep.amountUsed || 0).toFixed(2)}
                                        </td>
                                        <td className="py-1.5 px-3 font-mono text-emerald-700 text-right whitespace-nowrap">
                                          AED {Number(dep.amountRefunded || 0).toFixed(2)}
                                        </td>
                                        <td className="py-1.5 px-3 font-mono font-bold text-blue-700 text-right whitespace-nowrap">
                                          AED {Number(dep.amountRemaining || 0).toFixed(2)}
                                        </td>
                                        <td className="py-1.5 px-3 text-center">
                                          <Badge
                                            variant={
                                              ['settled', 'closed', 'refunded'].includes(statusLower)
                                                ? 'green'
                                                : ['cancelled', 'voided'].includes(statusLower)
                                                ? 'red'
                                                : 'amber'
                                            }
                                            className="text-[9px] py-0 px-1.5"
                                          >
                                            {depStatus}
                                          </Badge>
                                        </td>
                                        {hasDepNotes && (
                                          <td className="py-1.5 px-3 text-slate-600 text-[10px] max-w-[180px] truncate" title={dep.notes || ''}>
                                            {dep.notes || '—'}
                                          </td>
                                        )}
                                        {hasDepUrl && (
                                          <td className="py-1.5 px-3 text-right">
                                            {dep.url ? (
                                              <a
                                                href={dep.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center space-x-1 px-2 py-0.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-[9px] font-semibold"
                                              >
                                                <span>Report</span>
                                                <Download className="w-2.5 h-2.5" />
                                              </a>
                                            ) : (
                                              '—'
                                            )}
                                          </td>
                                        )}
                                      </tr>
                                    );
                                  })
                                ) : (
                                  <tr>
                                    <td
                                      colSpan={7 + (hasDepNotes ? 1 : 0) + (hasDepUrl ? 1 : 0)}
                                      className="py-8 text-center text-slate-400 text-xs"
                                    >
                                      {hasLoadedDeposits
                                        ? 'No deposit records found for the selected criteria.'
                                        : 'Enter a Customer ID or Agreement No. and click Search to view deposits.'}
                                    </td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>

                          {totalDepPages > 1 && (
                            <div className="flex items-center justify-between px-3 py-1.5 bg-slate-50 border-t border-slate-200 text-[10px] text-slate-600">
                              <span>
                                Showing {(depositCurrentPage - 1) * depositPageSize + 1}–
                                {Math.min(depositCurrentPage * depositPageSize, depositsList.length)} of{' '}
                                {depositsList.length} deposits
                              </span>
                              <div className="flex items-center space-x-1.5">
                                <button
                                  type="button"
                                  disabled={depositCurrentPage === 1}
                                  onClick={() => setDepositCurrentPage((p) => Math.max(1, p - 1))}
                                  className="px-2 py-0.5 bg-white hover:bg-slate-100 disabled:opacity-40 border border-slate-300 rounded flex items-center space-x-0.5 cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <ChevronLeft className="w-3 h-3" />
                                  <span>Prev</span>
                                </button>
                                <span className="font-mono font-semibold text-slate-700">
                                  {depositCurrentPage} / {totalDepPages}
                                </span>
                                <button
                                  type="button"
                                  disabled={depositCurrentPage === totalDepPages}
                                  onClick={() => setDepositCurrentPage((p) => Math.min(totalDepPages, p + 1))}
                                  className="px-2 py-0.5 bg-white hover:bg-slate-100 disabled:opacity-40 border border-slate-300 rounded flex items-center space-x-0.5 cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <span>Next</span>
                                  <ChevronRight className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  /* Rental Agreements & Billing Stepper Flow */
                  <div className="space-y-2 animate-fade-in">
                    {/* Drill-Down Breadcrumb Bar (Agreements → Vouchers → Invoice Charges) */}
                    <div className="border-b border-slate-200 pb-2 pt-0.5 px-1 flex items-center justify-between flex-wrap gap-2">
                      {lowerTab === 'bookings' ? (
                        <div className="flex items-center space-x-2">
                          <span className="text-xs font-bold text-blue-600">Rental Agreements</span>
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded-full font-mono font-medium">
                            {filteredAgreements.length}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            • Select an agreement to view vouchers
                          </span>
                        </div>
                      ) : lowerTab === 'vouchers' ? (
                        <>
                          <div className="flex items-center space-x-1.5 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedVoucherNo(null);
                                setLowerTab('bookings');
                              }}
                              className="text-blue-600 hover:text-blue-800 font-semibold flex items-center space-x-0.5 transition-colors cursor-pointer"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                              <span>Rental Agreements</span>
                            </button>
                            <ChevronRight className="w-3 h-3 text-slate-400" />
                            <span className="font-mono font-bold text-slate-800">
                              {selectedAgreementNo || billingSummary.agreementNo || displayedRental.agreementNo}
                            </span>
                            <ChevronRight className="w-3 h-3 text-slate-400" />
                            <span className="font-bold text-blue-600">Vouchers</span>
                            <span className="text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.2 rounded-full font-mono font-medium">
                              {selectedAgreementVouchers.length}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400">
                            Select a voucher to view invoice charges
                          </span>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center space-x-1.5 text-xs flex-wrap">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedVoucherNo(null);
                                setLowerTab('bookings');
                              }}
                              className="text-blue-600 hover:text-blue-800 font-semibold flex items-center space-x-0.5 transition-colors cursor-pointer"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                              <span>Rental Agreements</span>
                            </button>
                            <ChevronRight className="w-3 h-3 text-slate-400" />
                            <button
                              type="button"
                              onClick={() => setLowerTab('vouchers')}
                              className="text-blue-600 hover:text-blue-800 font-semibold transition-colors cursor-pointer"
                            >
                              <span className="font-mono">{selectedAgreementNo || billingSummary.agreementNo || displayedRental.agreementNo}</span>{' '}
                              (Vouchers)
                            </button>
                            <ChevronRight className="w-3 h-3 text-slate-400" />
                            <span className="font-bold text-blue-600">
                              Invoice{' '}
                              <span className="font-mono">
                                {selectedVoucherNo || billingSummary.invoiceNo || ''}
                              </span>
                            </span>
                            <span className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.2 rounded-full font-mono font-medium">
                              {selectedInvoiceLines.length}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setLowerTab('vouchers')}
                            className="text-[11px] text-slate-600 hover:text-blue-600 font-semibold flex items-center space-x-0.5 transition-colors cursor-pointer"
                          >
                            <ChevronLeft className="w-3 h-3" />
                            <span>Back to Vouchers</span>
                          </button>
                        </>
                      )}
                    </div>

                {/* Tab 1: Bookings & Agreements */}
                {lowerTab === 'bookings' && (
                  <div className="space-y-2">
                    {/* Date-Based and Status Filter Toolbar */}
                    <form
                      onSubmit={handleApplyApiDateFilter}
                      className="bg-slate-50 p-2 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[10px]"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-700 flex items-center space-x-1">
                          <Filter className="w-3 h-3 text-blue-600" />
                          <span>Filter Agreements:</span>
                        </span>

                        <div className="flex items-center space-x-1">
                          <span className="text-slate-500 font-medium">Customer ID:</span>
                          <input
                            type="text"
                            value={agreementCustomerId}
                            onChange={(e) => {
                              setAgreementCustomerId(e.target.value);
                              if (agreementFilterNotice) setAgreementFilterNotice(null);
                            }}
                            placeholder="Customer ID"
                            className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[10px] text-slate-700 font-mono focus:ring-1 focus:ring-blue-500 w-20"
                            title="Filter by Customer ID"
                          />
                        </div>

                        <div className="flex items-center space-x-1">
                          <span className="text-slate-500 font-medium">From:</span>
                          <input
                            type="date"
                            value={agreementFromDate}
                            onChange={(e) => {
                              setAgreementFromDate(e.target.value);
                              if (agreementFilterNotice) setAgreementFilterNotice(null);
                            }}
                            className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[10px] text-slate-700 focus:ring-1 focus:ring-blue-500"
                          />
                        </div>

                        <div className="flex items-center space-x-1">
                          <span className="text-slate-500 font-medium">To:</span>
                          <input
                            type="date"
                            value={agreementToDate}
                            onChange={(e) => {
                              setAgreementToDate(e.target.value);
                              if (agreementFilterNotice) setAgreementFilterNotice(null);
                            }}
                            className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[10px] text-slate-700 focus:ring-1 focus:ring-blue-500"
                          />
                        </div>

                        <div className="flex items-center space-x-1">
                          <span className="text-slate-500 font-medium">Status:</span>
                          <select
                            value={agreementStatusFilter}
                            onChange={(e) => setAgreementStatusFilter(e.target.value)}
                            className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[10px] text-slate-700 focus:ring-1 focus:ring-blue-500 cursor-pointer"
                          >
                            <option value="all">All Statuses</option>
                            <option value="Open">Open</option>
                            <option value="Closed">Closed</option>
                            <option value="PreClosed">PreClosed</option>
                            <option value="Cancelled">Cancelled</option>
                            <option value="Voided">Voided</option>
                            <option value="DeliveryPending">Delivery Pending</option>
                            <option value="Approval1Pending">Approval 1 Pending</option>
                            <option value="Approval2Pending">Approval 2 Pending</option>
                          </select>
                        </div>

                        <div className="relative">
                          <Search className="w-2.5 h-2.5 text-slate-400 absolute left-1.5 top-1.5 pointer-events-none" />
                          <input
                            type="text"
                            value={agreementSearchQuery}
                            onChange={(e) => {
                              setAgreementSearchQuery(e.target.value);
                              if (agreementFilterNotice) setAgreementFilterNotice(null);
                            }}
                            placeholder="Agreement"
                            className="pl-5 pr-2 py-0.5 bg-white border border-slate-300 rounded text-[10px] text-slate-700 font-mono focus:ring-1 focus:ring-blue-500 w-32"
                            title="Exact Agreement Number"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={isSearchingAgreement}
                          className="px-2.5 py-0.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded text-[10px] font-semibold flex items-center space-x-1 transition-colors cursor-pointer shadow-2xs"
                        >
                          <Search className="w-2.5 h-2.5" />
                          <span>Search</span>
                        </button>

                        {(agreementCustomerId !== (customer.id && customer.id !== '—' ? customer.id : '') ||
                          agreementFromDate ||
                          agreementToDate ||
                          agreementStatusFilter !== 'all' ||
                          agreementSearchQuery) && (
                          <button
                            type="button"
                            onClick={handleResetAgreementFilters}
                            disabled={isSearchingAgreement}
                            className="px-2 py-0.5 bg-white hover:bg-slate-100 disabled:opacity-50 text-slate-600 border border-slate-300 rounded text-[10px] font-medium flex items-center space-x-0.5 cursor-pointer"
                            title="Reset filters and reload agreements"
                          >
                            <RotateCcw className="w-2.5 h-2.5 text-slate-500" />
                            <span>Reset</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center space-x-1 text-[10px] text-slate-600 ml-auto">
                        <span className="font-medium">Rows:</span>
                        <select
                          value={pageSize}
                          onChange={(e) => {
                            setPageSize(Number(e.target.value));
                            setCurrentPage(1);
                          }}
                          className="bg-white border border-slate-300 rounded px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                        >
                          <option value={10}>10 / page</option>
                          <option value={15}>15 / page</option>
                          <option value={25}>25 / page</option>
                          <option value={50}>50 / page</option>
                        </select>
                      </div>
                    </form>

                    {agreementFilterNotice && (
                      <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 flex items-center justify-between">
                        <span>{agreementFilterNotice}</span>
                        <button
                          type="button"
                          onClick={() => setAgreementFilterNotice(null)}
                          className="text-amber-600 hover:text-amber-900 ml-2 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    <div className="border border-slate-200 rounded overflow-hidden">
                      <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
                        <table className="w-full text-left text-[11px] select-text">
                          <thead className="bg-slate-50 text-[10px] text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider sticky top-0 z-10 shadow-2xs">
                            <tr>
                              <th className="py-1.5 px-3 bg-slate-50">Rental Agreement</th>
                              <th className="py-1.5 px-3 bg-slate-50">Status</th>
                              <th className="py-1.5 px-3 bg-slate-50">Assigned Plate</th>
                              <th className="py-1.5 px-3 bg-slate-50">Rental Dates</th>
                              <th className="py-1.5 px-3 bg-slate-50">Total Charges</th>
                              <th className="py-1.5 px-3 bg-slate-50 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {paginatedBookings.length > 0 ? (
                              paginatedBookings.map((b) => {
                                const bNo = b.agreementNo || (b as any).bookingNo || `AGR-${b.id}`;
                                const plate = (b as any).vehicle?.plateNo || (b as any).plateNo || '';
                                const rowStatus = b.agreementStatus || b.bookingStatus || '—';
                                const isSelected = selectedAgreementNo === bNo;
                                const itemCustId = b.customer?.id || (b as any).customerId;

                                return (
                                  <tr
                                    key={b.id || bNo}
                                    onClick={() => handleSelectAgreement(bNo, itemCustId, 'vouchers')}
                                    className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                                  >
                                    <td className="py-1 px-3">
                                      <div className="flex items-center space-x-1.5 leading-none">
                                        <span className="font-mono font-bold text-slate-900 text-xs leading-none">{bNo}</span>
                                        {isSelected && (
                                          <span className="text-[8px] bg-blue-600 text-white font-bold px-1.5 py-0.5 rounded uppercase tracking-wider leading-none">
                                            Selected
                                          </span>
                                        )}
                                      </div>
                                      <span className="text-[9px] text-slate-400 block mt-0.5">
                                        {b.vehicleGroup?.name ? `Group ${b.vehicleGroup.name}` : 'Rental Vehicle'}
                                      </span>
                                    </td>
                                    <td className="py-1 px-3">
                                      <Badge variant={getAgrStatusVariant(rowStatus)} className="text-[9px] py-0 px-1.5">
                                        {rowStatus}
                                      </Badge>
                                    </td>
                                    <td className="py-1 px-3">
                                      <span className="font-mono font-bold text-slate-800 text-[10px] px-1.5 py-0.5 bg-slate-100 rounded border border-slate-200">
                                        {plate || '—'}
                                      </span>
                                    </td>
                                    <td className="py-1 px-3 text-slate-600 text-[10px]">
                                      <span>{b.startDate?.split('T')[0] || '—'} → {b.endDate?.split('T')[0] || '—'}</span>
                                      {b.location && (
                                        <span className="text-slate-400 block text-[9px]">{b.location}</span>
                                      )}
                                    </td>
                                    <td className="py-1 px-3 font-mono font-bold text-slate-900">
                                      AED {Number(b.totalCharges || 0).toLocaleString()}
                                    </td>
                                    <td className="py-1 px-3 text-right">
                                      <div className="flex items-center justify-end space-x-1.5">
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            const params = new URLSearchParams(window.location.search);
                                            params.set('op', 'accidents');
                                            params.set('searchBy', 'policeReportNo');
                                            params.delete('plate');
                                            params.delete('customerId');
                                            const reportNo = (b as any).policeReportNo;
                                            if (reportNo) params.set('policeReportNo', String(reportNo));
                                            else params.delete('policeReportNo');
                                            navigate(`/operations?${params.toString()}`);
                                          }}
                                          className="px-2 py-0.5 rounded text-[9px] font-semibold flex items-center space-x-0.5 transition-colors bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 cursor-pointer"
                                          title="Check Accident & Police Reports by Police Report No"
                                        >
                                          <AlertTriangle className="w-2.5 h-2.5 text-amber-600" />
                                          <span>Accidents</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleSelectAgreement(bNo, itemCustId, 'vouchers');
                                          }}
                                          className="px-2.5 py-0.5 rounded text-[10px] font-semibold flex items-center space-x-1 transition-colors cursor-pointer bg-blue-600 hover:bg-blue-700 text-white shadow-2xs"
                                        >
                                          <span>View Vouchers</span>
                                          <ArrowRight className="w-2.5 h-2.5" />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })
                            ) : (
                              <tr>
                                <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                                  No agreements matched the selected date and search filters.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Pagination Controls */}
                      {filteredAgreements.length > 0 && (
                        <div className="flex items-center justify-between px-3 py-2 bg-slate-50 border-t border-slate-200 text-[10px]">
                          <div className="flex items-center space-x-3 text-slate-500">
                            <span>
                              Showing{' '}
                              <span className="font-semibold text-slate-800">
                                {(currentPage - 1) * pageSize + 1}
                              </span>{' '}
                              to{' '}
                              <span className="font-semibold text-slate-800">
                                {Math.min(currentPage * pageSize, filteredAgreements.length)}
                              </span>{' '}
                              of{' '}
                              <span className="font-semibold text-slate-800">
                                {filteredAgreements.length}
                              </span>{' '}
                              agreements
                            </span>
                            <span className="text-slate-300">|</span>
                            <span>
                              Page <span className="font-semibold text-slate-800">{currentPage}</span> of{' '}
                              <span className="font-semibold text-slate-800">{totalPages}</span>
                            </span>
                          </div>

                        <div className="flex items-center space-x-1">
                          <button
                            type="button"
                            onClick={() => setCurrentPage(1)}
                            disabled={currentPage === 1}
                            className="px-1.5 py-0.5 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-white border border-slate-300 rounded text-slate-700 flex items-center transition-colors cursor-pointer disabled:cursor-not-allowed"
                            title="First Page"
                          >
                            <ChevronsLeft className="w-3 h-3" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                            disabled={currentPage === 1}
                            className="px-2 py-0.5 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-white border border-slate-300 rounded text-slate-700 flex items-center space-x-0.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ChevronLeft className="w-3 h-3" />
                            <span>Prev</span>
                          </button>

                          <div className="flex items-center space-x-1 px-1">
                            {getPageNumbers().map((item, idx) => {
                              if (item === '...') {
                                return (
                                  <span key={`ellipsis-${idx}`} className="px-1 text-slate-400 select-none">
                                    ...
                                  </span>
                                );
                              }
                              const pageNum = Number(item);
                              return (
                                <button
                                  key={pageNum}
                                  type="button"
                                  onClick={() => setCurrentPage(pageNum)}
                                  className={`w-5 h-5 rounded text-[10px] font-semibold transition-colors cursor-pointer ${
                                    currentPage === pageNum
                                      ? 'bg-blue-600 text-white shadow-2xs'
                                      : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
                                  }`}
                                >
                                  {pageNum}
                                </button>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                            disabled={currentPage === totalPages}
                            className="px-2 py-0.5 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-white border border-slate-300 rounded text-slate-700 flex items-center space-x-0.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
                          >
                            <span>Next</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setCurrentPage(totalPages)}
                            disabled={currentPage === totalPages}
                            className="px-1.5 py-0.5 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-white border border-slate-300 rounded text-slate-700 flex items-center transition-colors cursor-pointer disabled:cursor-not-allowed"
                            title="Last Page"
                          >
                            <ChevronsRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

                {/* Tab 2: Vouchers for Selected Agreement */}
                {lowerTab === 'vouchers' && (
                  <div className="space-y-1.5 animate-fade-in">
                    <div className="border border-slate-200 rounded overflow-hidden">
                      <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
                        <table className="w-full text-left text-[11px] select-text">
                          <thead className="bg-slate-50 text-[10px] text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider sticky top-0 z-10 shadow-2xs">
                            <tr>
                              <th className="py-1.5 px-3 bg-slate-50">Voucher No.</th>
                              <th className="py-1.5 px-3 bg-slate-50">Type</th>
                              <th className="py-1.5 px-3 bg-slate-50">Date</th>
                              <th className="py-1.5 px-3 bg-slate-50">Amount</th>
                              <th className="py-1.5 px-3 bg-slate-50">Allocated</th>
                              <th className="py-1.5 px-3 bg-slate-50">Status</th>
                              <th className="py-1.5 px-3 bg-slate-50 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {isLoadingBillingAgreement ? (
                              <tr>
                                <td colSpan={7} className="py-8 text-center text-slate-500 text-xs font-medium">
                                  Loading...
                                </td>
                              </tr>
                            ) : selectedAgreementVouchers.length > 0 ? (
                              selectedAgreementVouchers.map((v) => {
                                const type = (v.voucherTypesName || v.voucherSubTypeName || '').toLowerCase();
                                const isInvoice = type.includes('invoice') || v.type === 1;

                                return (
                                  <tr key={v.id || v.voucherNo} className="hover:bg-blue-50/40 transition-colors">
                                    <td className="py-1.5 px-3">
                                      <span className="font-mono font-bold text-slate-900 text-xs block">{v.voucherNo}</span>
                                      <span className="text-[9px] text-slate-400">ID: {v.id}</span>
                                    </td>
                                    <td className="py-1.5 px-3">
                                      <Badge
                                        variant={
                                          isInvoice
                                            ? 'blue'
                                            : type.includes('credit')
                                            ? 'purple'
                                            : type.includes('refund')
                                            ? 'green'
                                            : 'amber'
                                        }
                                        className="text-[9px] py-0 px-1.5"
                                      >
                                        {v.voucherTypesName || v.voucherSubTypeName || 'Voucher'}
                                      </Badge>
                                    </td>
                                    <td className="py-1.5 px-3 text-slate-600 text-[10px]">
                                      {v.date?.split('T')[0] || '—'}
                                    </td>
                                    <td className="py-1.5 px-3 font-mono font-bold text-slate-900">
                                      AED {Number(v.amount || 0).toLocaleString()}
                                    </td>
                                    <td className="py-1.5 px-3 font-mono text-slate-700">
                                      AED {Number(v.allocatedAmount ?? v.amount ?? 0).toLocaleString()}
                                    </td>
                                    <td className="py-1.5 px-3">
                                      <Badge variant={v.isClosed ? 'gray' : 'green'} className="text-[9px] py-0 px-1.5">
                                        {v.statusText || (v.isClosed ? 'Closed' : 'Open')}
                                      </Badge>
                                    </td>
                                    <td className="py-1.5 px-3 text-right">
                                      <div className="flex items-center justify-end space-x-1.5">
                                        {v.url && (
                                          <a
                                            href={v.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            download
                                            className="px-2 py-0.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-[9px] font-semibold flex items-center space-x-1 transition-colors cursor-pointer shadow-2xs"
                                            title="Download Report"
                                          >
                                            <span>Report</span>
                                            <Download className="w-2.5 h-2.5" />
                                          </a>
                                        )}
                                        {isInvoice && (
                                          <button
                                            type="button"
                                            onClick={async () => {
                                              setSelectedVoucherNo(v.voucherNo);
                                              await fetchInvoiceDetails(v.voucherNo);
                                              setLowerTab('invoice_lines');
                                            }}
                                            className="px-2 py-0.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-[9px] font-semibold flex items-center space-x-1 transition-colors cursor-pointer shadow-2xs"
                                            title={`View invoice breakdown for voucher ${v.voucherNo}`}
                                          >
                                            <span>View Invoice Charges</span>
                                            <ArrowRight className="w-2.5 h-2.5" />
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })
                            ) : (
                              <tr>
                                  <td colSpan={7} className="py-8 text-center text-slate-400 text-xs">
                                    No payment vouchers recorded for agreement {selectedAgreementNo || billingSummary.agreementNo || displayedRental.agreementNo}. Click &quot;View Vouchers&quot; on any agreement in All Agreements.
                                  </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab 3: Invoice Lines Breakdown */}
                {lowerTab === 'invoice_lines' && (
                  <div className="space-y-1.5 animate-fade-in">
                    <div className="border border-slate-200 rounded overflow-hidden">
                      <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
                        <table className="w-full text-left text-[11px] select-text">
                          <thead className="bg-slate-50 text-[10px] text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider sticky top-0 z-10 shadow-2xs">
                            <tr>
                              <th className="py-1.5 px-3 bg-slate-50">Line No.</th>
                              <th className="py-1.5 px-3 bg-slate-50">Charge Type</th>
                              <th className="py-1.5 px-3 bg-slate-50">Description</th>
                              <th className="py-1.5 px-3 bg-slate-50">Assigned Plate</th>
                              <th className="py-1.5 px-3 bg-slate-50">Qty</th>
                              <th className="py-1.5 px-3 bg-slate-50">Credit / Rate</th>
                              <th className="py-1.5 px-3 bg-slate-50">Tax (5%)</th>
                              <th className="py-1.5 px-3 bg-slate-50 text-right">Line Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {isLoadingBillingAgreement ? (
                              <tr>
                                <td colSpan={8} className="py-8 text-center text-slate-500 text-xs font-medium">
                                  Loading...
                                </td>
                              </tr>
                            ) : selectedInvoiceLines.length > 0 ? (
                              selectedInvoiceLines.map((line, idx) => {
                                const total = Number((line.credit || 0) + (line.tax || 0)).toFixed(2);
                                return (
                                  <tr key={line.id || idx} className="hover:bg-blue-50/40 transition-colors">
                                    <td className="py-1.5 px-3 font-mono text-slate-500">{line.srNo || idx + 1}</td>
                                    <td className="py-1.5 px-3 font-medium text-slate-800">
                                      {line.chargesType?.name || 'Rental Fee'}
                                    </td>
                                    <td className="py-1.5 px-3 text-slate-600">{line.description || 'Basic Rental'}</td>
                                    <td className="py-1.5 px-3">
                                      <span className="font-mono text-[10px] px-1.5 py-0.5 bg-slate-100 rounded border border-slate-200 text-slate-800">
                                        {line.vehicle?.plateNo || displayedRental.vehicle.plateNo}
                                      </span>
                                    </td>
                                    <td className="py-1.5 px-3 font-mono">{line.quantity || 1}</td>
                                    <td className="py-1.5 px-3 font-mono">
                                      AED {Number(line.credit || line.debit || 0).toLocaleString()}
                                    </td>
                                    <td className="py-1.5 px-3 font-mono text-slate-600">
                                      AED {Number(line.tax || 0).toFixed(2)}
                                    </td>
                                    <td className="py-1.5 px-3 font-mono font-bold text-slate-900 text-right">
                                      AED {total}
                                    </td>
                                  </tr>
                                );
                              })
                            ) : (
                              <tr>
                                <td colSpan={8} className="py-8 text-center text-slate-400 text-xs">
                                  {billingSummary.chargeBreakdown.length > 0
                                    ? 'Detailed itemized invoice lines loaded into overview cards above.'
                                    : 'No line items available for this invoice.'}
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Summary Footer for Invoice Lines (scoped to clicked invoice voucher) */}
                      {(() => {
                        const activeVoucher = selectedVoucherNo
                          ? selectedAgreementVouchers.find((v) => v.voucherNo === selectedVoucherNo)
                          : undefined;
                        const linesSubtotal = selectedInvoiceLines.reduce(
                          (sum, l) => sum + Number(l.credit || l.debit || 0),
                          0
                        );
                        const linesTax = selectedInvoiceLines.reduce(
                          (sum, l) => sum + Number(l.tax || 0),
                          0
                        );
                        const linesTotal = linesSubtotal + linesTax;

                        const displayVoucherNo = selectedVoucherNo || billingSummary.invoiceNo;
                        const displaySubtotal =
                          selectedInvoiceLines.length > 0
                            ? Number(linesSubtotal.toFixed(2))
                            : Number(
                                Math.max(
                                  0,
                                  (activeVoucher?.amount ?? billingSummary.totalInclVat) -
                                    (activeVoucher?.tax ?? billingSummary.vatAmount)
                                ).toFixed(2)
                              );
                        const displayVat =
                          selectedInvoiceLines.length > 0
                            ? Number(linesTax.toFixed(2))
                            : Number((activeVoucher?.tax ?? billingSummary.vatAmount ?? 0).toFixed(2));
                        const displayTotal =
                          selectedInvoiceLines.length > 0
                            ? Number(linesTotal.toFixed(2))
                            : Number((activeVoucher?.amount ?? billingSummary.totalInclVat ?? 0).toFixed(2));
                        const displayAllocated = activeVoucher
                          ? Number(Math.abs(activeVoucher.allocatedAmount ?? 0).toFixed(2))
                          : null;
                        const displayDue = activeVoucher
                          ? Number(
                              Math.abs(
                                activeVoucher.dueAmount ??
                                  Math.max(0, displayTotal - (activeVoucher.allocatedAmount ?? 0))
                              ).toFixed(2)
                            )
                          : null;
                        const displayIsPaid = activeVoucher
                          ? Boolean(activeVoucher.isClosed || (displayDue !== null && displayDue === 0))
                          : billingSummary.isPaid;

                        return (
                          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-indigo-50/40 border-t border-indigo-100/90 text-[10px]">
                            <span className="text-slate-500">
                              Invoice:{' '}
                              <span className="font-mono font-bold text-indigo-700">
                                {displayVoucherNo}
                              </span>
                              <span
                                className={`ml-1.5 font-semibold ${
                                  displayIsPaid ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                ({displayIsPaid ? 'Paid' : 'Due'})
                              </span>
                            </span>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                              <span className="text-slate-600">
                                Subtotal:{' '}
                                <span className="font-mono font-semibold text-slate-800">
                                  AED {displaySubtotal.toFixed(2)}
                                </span>
                              </span>
                              <span className="text-slate-600">
                                VAT (5%):{' '}
                                <span className="font-mono font-bold text-slate-900">
                                  AED {displayVat.toFixed(2)}
                                </span>
                              </span>
                              <span className="text-slate-600">
                                Total (Incl. VAT):{' '}
                                <span className="font-mono font-bold text-indigo-600 text-xs">
                                  AED {displayTotal.toFixed(2)}
                                </span>
                              </span>
                              {displayAllocated !== null && displayDue !== null && (
                                <>
                                  <span className="text-slate-500">
                                    Allocated:{' '}
                                    <span className="font-mono font-semibold text-slate-700">
                                      AED {displayAllocated.toFixed(2)}
                                    </span>
                                  </span>
                                  <span className="text-slate-500">
                                    Due:{' '}
                                    <span
                                      className={`font-mono font-bold ${
                                        displayDue > 0 ? 'text-amber-700' : 'text-emerald-700'
                                      }`}
                                    >
                                      AED {displayDue.toFixed(2)}
                                    </span>
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                )}
                </div>
              )}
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
            <div className="p-4 text-xs text-slate-600 space-y-1">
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
                onClick={() => handleCancelBookingRow(confirmCancelBookingNo)}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-bold rounded-lg text-xs cursor-pointer transition-colors"
              >
                {cancellingBookingNo ? 'Loading...' : 'Yes, Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lower Area: Customer Communication Dock */}
      {/*
      <div className="flex-1 min-h-0 overflow-hidden">
        <CommunicationDock emailWrapUp={true} linkedTicket="FIN-10482" />
      </div>
      */}
    </div>
  );
};
