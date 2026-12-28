import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { generateTimestampId } from '../utils/idGenerator';
import {
  CustomerProfile,
  RentalAgreement,
  BillingSummary,
  ReservationQuote,
  CaseDetails,
  RoadsideAssistanceRequest,
} from '../types/crm.types';
// import {
//   mockCustomer,
//   mockActiveRental,
//   mockPreviousRental,
//   mockBillingSummary,
//   mockReservationQuote,
//   mockCaseDetails,
//   mockRoadsideAssistance,
// } from '../services/mockData';
import {
  mockCustomer,
  mockActiveRental,
  mockPreviousRental,
  mockReservationQuote,
  mockCaseDetails,
  mockRoadsideAssistance,
  collectionAgreementsResponse,
  collectionBookingsResponse,
} from '../services/mockDataAccCollection';
import {
  apiService,
  CustomerDetailResult,
  AgreementItem,
  BookingItem,
  ContactCardItem,
  LocationItem,
  VehicleGroupItem,
  VehicleItem,
  ChargeSettingItem,
  BookingTransactionPayload,
  CreateContactPayload,
  UpdateCustomerPayload,
  VoucherItem,
  InvoiceLineItem,
} from '../services/apiService';

export type CommMode = 'phone' | 'chat' | 'email';
export type ActivityTab = 'all' | 'calls' | 'chats' | 'emails' | 'tickets';
export type OperationsSubTab = 'roadside' | 'accidents' | 'traffic_fines' | 'salik_tolls' | 'darb_tolls' | 'maintenance' | 'replacement' | 'delivery' | 'lost_found';
export type CustomerMode = 'idle' | 'existing' | 'new';

interface WorkspaceContextType {
  // Agent
  agentName: string;
  agentInitials: string;

  // Telephony info
  queueName: string;
  ivrPath: string;

  // Customer & Entities
  customerMode: CustomerMode;
  customer: CustomerProfile;
  customerCards: ContactCardItem[];
  updateCustomer: (updated: Partial<CustomerProfile>) => void;
  createCustomerContact: (
    payload: CreateContactPayload
  ) => Promise<{ success: boolean; message: string; customerId?: number }>;
  updateCustomerContact: (
    payload: UpdateCustomerPayload
  ) => Promise<{ success: boolean; message: string }>;
  activeRental: RentalAgreement;
  setActiveRental: React.Dispatch<React.SetStateAction<RentalAgreement>>;
  previousRental: RentalAgreement;
  setPreviousRental: React.Dispatch<React.SetStateAction<RentalAgreement>>;
  updateActiveRental: (updated: Partial<RentalAgreement>) => void;
  updatePreviousRental: (updated: Partial<RentalAgreement>) => void;
  billingSummary: BillingSummary;
  reservationQuote: ReservationQuote;
  caseDetails: CaseDetails;
  roadsideAssistance: RoadsideAssistanceRequest;

  // Reference Data
  locations: LocationItem[];
  vehicleGroups: VehicleGroupItem[];
  setVehicleGroups: React.Dispatch<React.SetStateAction<VehicleGroupItem[]>>;
  chargesSettings: ChargeSettingItem[];
  fetchLocations: () => Promise<LocationItem[]>;
  fetchChargesSettings: () => Promise<ChargeSettingItem[]>;
  isLoadingCustomer: boolean;
  refreshCustomerData: () => Promise<void>;

  // Domain Actions
  checkVehicleAvailability: (vehicleGroupId?: number) => Promise<{ count: number; success: boolean; message: string }>;
  createReservationBooking: (customPayload?: BookingTransactionPayload) => Promise<{ success: boolean; bookingNo: string; confirmationNo?: string; message: string }>;
  updateReservationBooking: (customPayload?: BookingTransactionPayload | string) => Promise<{ success: boolean; message: string; bookingNo?: string }>;
  confirmReservationBooking: (bookingNo?: string) => Promise<{ success: boolean; message: string }>;
  cancelReservationBooking: (bookingNo?: string, reason?: string) => Promise<{ success: boolean; message: string }>;
  saveCustomerContactCards: (cards: ContactCardItem[]) => Promise<{ success: boolean; message: string }>;
  fetchInvoiceDetails: (voucherNo: string) => Promise<{ success: boolean; message: string }>;
  fetchStatementOfAccounts: () => Promise<{ success: boolean; message: string }>;
  fetchVehicleAccident: (plateNo: string) => Promise<{ success: boolean; message: string; data?: any }>;
  searchBookingOrAgreement: (query: string) => Promise<{ success: boolean; message: string; plateNo?: string }>;
  loadBillingForAgreement: (
    agreementNo: string,
    customerId?: number,
    options?: { fromDate?: string; toDate?: string; status?: string }
  ) => Promise<{ success: boolean; message: string }>;
  selectedAgreementVouchers: VoucherItem[];
  setSelectedAgreementVouchers: React.Dispatch<React.SetStateAction<VoucherItem[]>>;
  selectedInvoiceLines: InvoiceLineItem[];
  setSelectedInvoiceLines: React.Dispatch<React.SetStateAction<InvoiceLineItem[]>>;
  isLoadingBillingAgreement: boolean;

  // Booking Filter & Query Results
  bookingResults: BookingItem[];
  setBookingResults: React.Dispatch<React.SetStateAction<BookingItem[]>>;
  agreementResults: AgreementItem[];
  setAgreementResults: React.Dispatch<React.SetStateAction<AgreementItem[]>>;
  executeBookingFilter: (params?: {
    customerId?: number;
    bookingNo?: string;
    bookingConfirmationNumber?: string;
    status?: string;
    fromDate?: string;
    toDate?: string;
  }) => Promise<{ success: boolean; count: number; message: string }>;
  executeAgreementFilter: (params?: {
    customerId?: number;
    agreementNo?: string;
    status?: string;
    fromDate?: string;
    toDate?: string;
    forceRefresh?: boolean;
  }) => Promise<{ success: boolean; count: number; message: string }>;
  isSearchingBooking: boolean;
  isSearchingAgreement: boolean;

  // Navigation & Communication State
  activeNavTab: string;
  setActiveNavTab: (tab: string) => void;
  commMode: CommMode;
  setCommMode: (mode: CommMode) => void;
  activityFilter: ActivityTab;
  setActivityFilter: (filter: ActivityTab) => void;
  operationsSubTab: OperationsSubTab;
  setOperationsSubTab: (sub: OperationsSubTab) => void;

  // Sidebar Toggles
  isLeftSidebarOpen: boolean;
  toggleLeftSidebar: () => void;
  isRightSidebarOpen: boolean;
  toggleRightSidebar: () => void;

  // Modals & UI Controls
  isTransferOpen: boolean;
  setIsTransferOpen: (open: boolean) => void;
  isCustomerEditOpen: boolean;
  setIsCustomerEditOpen: (open: boolean) => void;
  isAddCardOpen: boolean;
  setIsAddCardOpen: (open: boolean) => void;
  editingCard: ContactCardItem | null;
  openEditCardModal: (card: ContactCardItem) => void;
  isDocDrawerOpen: boolean;
  setIsDocDrawerOpen: (open: boolean) => void;
  isFleetPickerOpen: boolean;
  setIsFleetPickerOpen: (open: boolean) => void;
  isExtensionOpen: boolean;
  setIsExtensionOpen: (open: boolean) => void;
  isReturnOpen: boolean;
  setIsReturnOpen: (open: boolean) => void;
  isCreateBookingOpen: boolean;
  setIsCreateBookingOpen: (open: boolean) => void;
  bookingModalMode: 'create' | 'update';
  setBookingModalMode: React.Dispatch<React.SetStateAction<'create' | 'update'>>;
  openCreateBookingModal: () => void;
  openUpdateBookingModal: (booking?: BookingItem) => void;
  setReservationQuote: React.Dispatch<React.SetStateAction<ReservationQuote>>;

  // Search & Profile Actions
  searchCustomer: (query: string) => Promise<{ success: boolean; message: string }>;
  resetCustomer: () => void;

  // Fleet & Vehicle Selection
  hasSelectedVehicle: boolean;
  setHasSelectedVehicle: React.Dispatch<React.SetStateAction<boolean>>;
  selectedVehicle: VehicleItem | null;
  setSelectedVehicle: React.Dispatch<React.SetStateAction<VehicleItem | null>>;
  selectVehicleForQuote: (vehicle: {
    model: string;
    group: string;
    plateNo?: string;
    rate?: number;
    locationId?: number;
    locationName?: string;
    tariffGroupId?: number;
    vehicleItem?: VehicleItem;
  }) => void;

  // Agreement Extension & Return Actions
  extendRentalAgreement: (params: { newReturnDate: string; newReturnTime: string; additionalCharges: number; notes: string }) => Promise<{ success: boolean; message: string }>;
  processEarlyReturn: (params: { returnDate: string; returnTime: string; locationId: number; returnOdometer: number; fuelLevel: string }) => Promise<{ success: boolean; message: string }>;

  // Actions
  addCaseReply: (replyText: string, isInternal?: boolean) => void;
  updateRoadsideStep: (stepIndex: number) => void;
  updateCaseStatus: (newStatus: CaseDetails['status']) => void;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CU';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const agentName = 'Sara Ahmed';
  const agentInitials = 'SA';
  const queueName = 'Arabic CRM';
  const ivrPath = 'Arabic → Existing Rental → Billing Support';

  // Helper to extract phone/mobile from URL while strictly preserving '+' symbol
  // (Standard searchParams.get decodes '+' into space ' ', which loses the international dial code)
  const extractMobileFromUrl = (): string | null => {
    const rawSearch = typeof window !== 'undefined' ? window.location.search : location.search;
    const paramNames = ['mobile', 'mobileno', 'mobileNo', 'phone', 'caller', 'callerNumber'];

    for (const name of paramNames) {
      const match = rawSearch.match(new RegExp(`(?:[?&])${name}=([^&#]*)`, 'i'));
      if (match && match[1]) {
        const rawVal = match[1];
        if (rawVal.includes('+')) {
          try {
            return decodeURIComponent(rawVal.replace(/\+/g, '%2B')).trim();
          } catch {
            return rawVal.trim();
          }
        }
        try {
          const decoded = decodeURIComponent(rawVal).trim();
          if (decoded) {
            if (decoded.startsWith(' ') && /^\s*\d+$/.test(decoded)) {
              return '+' + decoded.trim();
            }
            return decoded;
          }
        } catch {
          return rawVal.trim();
        }
      }
    }

    // Fallback to searchParams - if searchParams turned '+' into space ' ', restore '+'
    for (const name of paramNames) {
      const val = searchParams.get(name);
      if (val) {
        if (val.startsWith(' ') && /^\s*\d+$/.test(val)) {
          return '+' + val.trim();
        }
        return val.trim();
      }
    }

    return null;
  };

  let rawExtractedMobile = extractMobileFromUrl();
  let rawExtractedEmail = searchParams.get('email');

  // If mobile parameter contains '@', it is an email
  if (rawExtractedMobile && rawExtractedMobile.includes('@')) {
    if (!rawExtractedEmail) rawExtractedEmail = rawExtractedMobile;
    rawExtractedMobile = null;
  }
  // If email parameter does not contain '@' and looks like a phone number, it is a mobile
  if (rawExtractedEmail && !rawExtractedEmail.includes('@') && /^\+?[\d\s-]{6,}$/.test(rawExtractedEmail.trim())) {
    if (!rawExtractedMobile) rawExtractedMobile = rawExtractedEmail;
    rawExtractedEmail = null;
  }

  const urlMobile = rawExtractedMobile
    ? rawExtractedMobile.startsWith(' ')
      ? '+' + rawExtractedMobile.trim()
      : /^971\d+$/.test(rawExtractedMobile)
      ? '+' + rawExtractedMobile
      : rawExtractedMobile
    : null;

  const urlEmail = rawExtractedEmail ? rawExtractedEmail.trim() : null;
  const hasUrlSearch = Boolean(urlMobile || urlEmail);

  const emptyCustomer: CustomerProfile = {
    id: '—',
    tenantId: undefined,
    firstName: null,
    lastName: null,
    name: '—',
    avatarInitials: '?',
    isVerified: false,
    mobile: urlMobile || '—',
    email: urlEmail || '—',
    contactCategory: null,
    locationId: null,
    locationName: undefined,
    nationality: null,
    dateOfBirth: null,
    gender: null,
    address: null,
    identityDocuments: [],
    contactCards: [],
    preferredLanguage: '—',
    idLicenseStatus: 'No docs',
    openTicketsCount: 0,
    activeRentalNo: undefined,
    previousRentalNo: undefined,
  };

  const emptyRental: RentalAgreement = {
    agreementNo: '—',
    status: 'Active',
    vehicle: {
      model: '—',
      group: '—',
      category: '—',
      image: '/assets/nissan-sunny.png',
      plateNo: '—',
      seats: 5,
      bags: 2,
      transmission: 'Automatic',
    },
    pickupDate: '—',
    pickupTime: '—',
    pickupLocation: '—',
    returnDate: '—',
    returnTime: '—',
    returnLocation: '—',
    rentalPeriodDays: 0,
    depositAmount: 0,
    depositStatus: '—',
    totalCharges: 0,
    rentalCharges: 0,
    estimatedCharges: 0,
  };

  const emptyBillingSummary: BillingSummary = {
    agreementNo: '—',
    securityDeposit: 0,
    refundStatus: '—',
    refundStatusSubtext: '',
    invoiceNo: '—',
    invoiceTotal: 0,
    amountPaid: 0,
    balance: 0,
    isPaid: false,
    chargeBreakdown: [],
    totalInclVat: 0,
    vatAmount: 0,
    fines: {
      amount: 0,
      evidenceFile: '',
      status: '',
    },
    salik: {
      amount: 0,
      evidenceFile: '',
      status: '',
    },
    transactions: [],
  };

  const [customerMode, setCustomerMode] = useState<CustomerMode>('idle');
  const [customer, setCustomer] = useState<CustomerProfile>(emptyCustomer);
  const [customerCards, setCustomerCards] = useState<ContactCardItem[]>([]);
  const [activeRental, setActiveRental] = useState<RentalAgreement>(emptyRental);
  const [previousRental, setPreviousRental] = useState<RentalAgreement>(emptyRental);
  const [billingSummary, setBillingSummary] = useState<BillingSummary>(emptyBillingSummary);
  const [reservationQuote, setReservationQuote] = useState<ReservationQuote>(mockReservationQuote);
  const [caseDetails, setCaseDetails] = useState<CaseDetails>(mockCaseDetails);
  const [roadsideAssistance, setRoadsideAssistance] =
    useState<RoadsideAssistanceRequest>(mockRoadsideAssistance);

  const LOCATIONS_CACHE_KEY = 'budget_locations_cache_v1';
  const [locations, setLocations] = useState<LocationItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const cached = sessionStorage.getItem(LOCATIONS_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const locationsPromiseRef = useRef<Promise<LocationItem[]> | null>(null);

  const fetchLocations = useCallback(async (): Promise<LocationItem[]> => {
    if (locations.length > 0) return locations;
    if (locationsPromiseRef.current) return locationsPromiseRef.current;

    const req = (async () => {
      try {
        const res = await apiService.getLocations(1, 100);
        if (res.success && res.result?.items) {
          setLocations(res.result.items);
          try {
            sessionStorage.setItem(LOCATIONS_CACHE_KEY, JSON.stringify(res.result.items));
          } catch {
            // ignore storage errors
          }
          return res.result.items;
        }
      } catch (e) {
        console.warn('Failed to fetch locations', e);
      } finally {
        locationsPromiseRef.current = null;
      }
      return [];
    })();

    locationsPromiseRef.current = req;
    return req;
  }, [locations]);

  // Prefetch locations once on mount in parallel with initial customer lookup
  useEffect(() => {
    if (locations.length === 0) {
      fetchLocations();
    }
  }, [locations.length, fetchLocations]);
  const [vehicleGroups, setVehicleGroups] = useState<VehicleGroupItem[]>([]);
  const [chargesSettings, setChargesSettings] = useState<ChargeSettingItem[]>([]);
  const [isLoadingCustomer, setIsLoadingCustomer] = useState(hasUrlSearch);
  const [bookingResults, setBookingResults] = useState<BookingItem[]>([]);
  const [agreementResults, setAgreementResults] = useState<AgreementItem[]>([]);
  const [isSearchingBooking, setIsSearchingBooking] = useState(false);
  const [isSearchingAgreement, setIsSearchingAgreement] = useState(false);
  const [selectedAgreementVouchers, setSelectedAgreementVouchers] = useState<VoucherItem[]>([]);
  const [selectedInvoiceLines, setSelectedInvoiceLines] = useState<InvoiceLineItem[]>([]);
  const [isLoadingBillingAgreement, setIsLoadingBillingAgreement] = useState(false);
  const lastLoadedAgreementRef = useRef<string | null>(null);

  const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(true);
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(true);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [isCustomerEditOpen, setIsCustomerEditOpen] = useState(false);
  const [isAddCardOpen, setIsAddCardOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<ContactCardItem | null>(null);
  const [isDocDrawerOpen, setIsDocDrawerOpen] = useState(false);

  const openEditCardModal = (card: ContactCardItem) => {
    setEditingCard(card);
    setIsAddCardOpen(true);
  };
  const [isFleetPickerOpen, setIsFleetPickerOpen] = useState(false);
  const [hasSelectedVehicle, setHasSelectedVehicle] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleItem | null>(null);
  const [isExtensionOpen, setIsExtensionOpen] = useState(false);
  const [isReturnOpen, setIsReturnOpen] = useState(false);
  const [isCreateBookingOpen, setIsCreateBookingOpen] = useState(false);
  const [bookingModalMode, setBookingModalMode] = useState<'create' | 'update'>('create');

  const openCreateBookingModal = () => {
    setBookingModalMode('create');
    setIsCreateBookingOpen(true);
  };

  const openUpdateBookingModal = (booking?: BookingItem) => {
    if (booking) {
      const bNo = booking.agreementNo || booking.bookingNo || `BKG-${booking.id}`;
      const [startDt, startTm] = (booking.startDate || '').split(/T| /);
      const [endDt, endTm] = (booking.endDate || '').split(/T| /);
      const days = calcRentalDays(booking.startDate, booking.endDate, 1);
      const rType = days >= 30 ? 'Monthly' : days >= 7 ? 'Weekly' : 'Daily';
      const locName = (booking.location || (booking as any).pickupLocation || '').trim();
      const matchedLoc = locations.find(
        (l) =>
          (booking.locationId && l.id === booking.locationId) ||
          (locName && l.name?.trim().toLowerCase() === locName.toLowerCase())
      );
      const resolvedPickupLocId = booking.locationId || (booking as any).pickupLocationId || matchedLoc?.id || 0;
      const resolvedReturnLocId = (booking as any).closingLocationId || resolvedPickupLocId;
      const resolvedTotal = Number(booking.totalCharges || 0);

      setReservationQuote((prev) => ({
        ...prev,
        quoteNo: bNo,
        status: booking.bookingStatus || booking.agreementStatus || prev.status,
        pickupDate: startDt || prev.pickupDate,
        pickupTime: startTm ? startTm.slice(0, 5) : prev.pickupTime,
        returnDate: endDt || prev.returnDate,
        returnTime: endTm ? endTm.slice(0, 5) : prev.returnTime,
        rentalDays: days,
        rentalType: rType,
        pickupLocation: locName || matchedLoc?.name || prev.pickupLocation,
        pickupLocationId: resolvedPickupLocId || undefined,
        returnLocation: (booking as any).closingLocation || locName || matchedLoc?.name || prev.returnLocation,
        returnLocationId: resolvedReturnLocId || undefined,
        vehicleGroup: booking.vehicleGroup?.name || prev.vehicleGroup,
        vehicleGroupId: booking.vehicleGroupId || booking.vehicleGroup?.id || undefined,
        tariffGroupId: (booking as any).tariffGroupId || undefined,
        notes: (booking as any).notes || '',
        bookingConfirmationNumber: (booking as any).bookingConfirmationNumber || undefined,
        quoteBreakdown: {
          rentalCharges: resolvedTotal ? Math.round((resolvedTotal / 1.05) * 100) / 100 : prev.quoteBreakdown.rentalCharges,
          vatAmount: resolvedTotal ? Math.round((resolvedTotal - resolvedTotal / 1.05) * 100) / 100 : prev.quoteBreakdown.vatAmount,
          totalAmount: resolvedTotal || prev.quoteBreakdown.totalAmount,
        },
      } as any));
    }
    setBookingModalMode('update');
    setIsCreateBookingOpen(true);
  };

  const updateActiveRental = (updated: Partial<RentalAgreement>) => {
    setActiveRental((prev) => {
      const merged = { ...prev, ...updated };
      if (updated.vehicle) {
        merged.vehicle = { ...prev.vehicle, ...updated.vehicle };
      }
      if (updated.pickupDate || updated.returnDate) {
        merged.rentalPeriodDays = calcRentalDays(
          merged.pickupDate,
          merged.returnDate,
          merged.rentalPeriodDays || 1
        );
      }
      return merged;
    });
  };

  const updatePreviousRental = (updated: Partial<RentalAgreement>) => {
    setPreviousRental((prev) => {
      const merged = { ...prev, ...updated };
      if (updated.vehicle) {
        merged.vehicle = { ...prev.vehicle, ...updated.vehicle };
      }
      if (updated.pickupDate || updated.returnDate) {
        merged.rentalPeriodDays = calcRentalDays(
          merged.pickupDate,
          merged.returnDate,
          merged.rentalPeriodDays || 1
        );
      }
      return merged;
    });
  };

  const calcRentalDays = (start?: string | null, end?: string | null, fallback = 1): number => {
    if (!start || !end) return fallback;
    const d1 = new Date(start.replace(' ', 'T')).getTime();
    const d2 = new Date(end.replace(' ', 'T')).getTime();
    if (isNaN(d1) || isNaN(d2) || d2 <= d1) return fallback;
    return Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)));
  };

  const toggleLeftSidebar = () => setIsLeftSidebarOpen((prev) => !prev);
  const toggleRightSidebar = () => setIsRightSidebarOpen((prev) => !prev);

  const currentPath = location.pathname.replace('/', '') || 'rentals';
  const activeNavTab = [
    'rentals',
    'reservations',
    'billing',
    'operations',
    'cases',
    'cx-pulse',
    'funnel-flow',
  ].includes(currentPath)
    ? currentPath
    : 'rentals';

  const setActiveNavTab = (tab: string) => {
    const params = new URLSearchParams(location.search);
    if (tab !== 'operations') {
      params.delete('op');
      params.delete('plate');
      params.delete('searchBy');
      params.delete('policeReportNo');
      params.delete('customerId');
    }
    const query = params.toString();
    navigate(`/${tab}${query ? `?${query}` : ''}`);
  };

  const commParam = searchParams.get('comm') as CommMode;
  const commMode: CommMode = ['phone', 'chat', 'email'].includes(commParam) ? commParam : 'phone';

  const setCommMode = (mode: CommMode) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('comm', mode);
      return next;
    });
  };

  const activityParam = searchParams.get('activity') as ActivityTab;
  const activityFilter: ActivityTab = [
    'all',
    'calls',
    'chats',
    'emails',
    'tickets',
  ].includes(activityParam)
    ? activityParam
    : 'calls';

  const setActivityFilter = (filter: ActivityTab) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('activity', filter);
      return next;
    });
  };

  const opParam = searchParams.get('op') as OperationsSubTab;
  const operationsSubTab: OperationsSubTab = [
    // 'roadside',
    'accidents',
    'traffic_fines',
    'salik_tolls',
    'darb_tolls',
    // 'maintenance',
    // 'replacement',
    // 'delivery',
    // 'lost_found',
  ].includes(opParam)
    ? opParam
    : 'accidents';

  const setOperationsSubTab = (sub: OperationsSubTab) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('op', sub);
      return next;
    });
  };

  // Automatically clean up operations-specific parameters ('op' and 'plate') when not on the operations page
  useEffect(() => {
    if (currentPath !== 'operations') {
      if (searchParams.has('op') || searchParams.has('plate')) {
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            next.delete('op');
            next.delete('plate');
            return next;
          },
          { replace: true }
        );
      }
    }
  }, [currentPath, searchParams, setSearchParams]);

  // Route guard: New/idle customers cannot view Rentals/Billing/Operations; existing customers with no agreements redirect from Rentals to Reservations
  useEffect(() => {
    if (
      (customerMode === 'new' || (customerMode === 'idle' && !isLoadingCustomer)) &&
      ['rentals', 'billing', 'operations'].includes(currentPath)
    ) {
      navigate(`/reservations${location.search}`, { replace: true });
    } else if (
      customerMode === 'existing' &&
      !isLoadingCustomer &&
      agreementResults.length === 0 &&
      currentPath === 'rentals'
    ) {
      navigate(`/reservations${location.search}`, { replace: true });
    }
  }, [customerMode, isLoadingCustomer, agreementResults.length, currentPath, location.search, navigate]);


  const lastFetchedUrlKeyRef = useRef<string | null>(null);

  // Resolve location name dynamically once locations load
  useEffect(() => {
    if (customer.locationId && locations.length > 0) {
      const matched = locations.find((l) => l.id === customer.locationId);
      if (matched && customer.locationName !== matched.name) {
        setCustomer((prev) => ({ ...prev, locationName: matched.name }));
      }
    }
  }, [locations, customer.locationId, customer.locationName]);

  const applyCustomerResultToState = useCallback(
    async (
      c: CustomerDetailResult,
      fallbackMobile?: string,
      fallbackEmail?: string,
      options?: { preserveSelectedVehicle?: boolean }
    ) => {
      const fullName = [c.firstName, c.lastName].filter(Boolean).join(' ').trim();
      const fallbackCardName = c.contactCards?.find((card) => card.nameOnCard)?.nameOnCard?.trim();
      const displayName = fullName || c.name || fallbackCardName || c.email || '—';

      const matchedLoc = c.locationId ? locations.find((l) => l.id === c.locationId) : undefined;
      if (c.locationId && locations.length === 0) {
        // Non-blocking background load — useEffect resolves customer.locationName automatically
        fetchLocations();
      }
      const docs = Array.isArray(c.identityDocuments) ? c.identityDocuments : [];
      const cards = Array.isArray(c.contactCards) ? c.contactCards : [];

      // Ensure mobile strictly has phone and email strictly has email
      let finalMobile = c.mobileNo || fallbackMobile || undefined;
      let finalEmail = c.email || fallbackEmail || undefined;

      if (finalMobile && finalMobile.includes('@')) {
        if (!finalEmail) finalEmail = finalMobile;
        finalMobile = undefined;
      }
      if (finalEmail && !finalEmail.includes('@') && /^\+?[\d\s-]{6,}$/.test(finalEmail.trim())) {
        if (!finalMobile) finalMobile = finalEmail;
        finalEmail = undefined;
      }

      setCustomerMode('existing');
      setCustomerCards(cards);
      setCustomer({
        id: c.id !== undefined && c.id !== null ? String(c.id) : '—',
        tenantId: c.tenantId,
        firstName: c.firstName,
        lastName: c.lastName,
        name: displayName,
        avatarInitials: getInitials(displayName),
        isVerified: docs.length > 0,
        mobile: finalMobile || '—',
        email: finalEmail || '—',
        contactCategory: c.contactCategory ?? null,
        locationId: c.locationId ?? null,
        locationName: matchedLoc?.name || c.address?.city || undefined,
        nationality: c.nationality ?? null,
        dateOfBirth: c.dateOfBirth ?? null,
        gender: c.gender ?? null,
        address: c.address ?? null,
        identityDocuments: docs,
        contactCards: cards,
        preferredLanguage: '—',
        idLicenseStatus: docs.length > 0 ? 'Verified' : 'No docs',
        openTicketsCount: 0,
        activeRentalNo: undefined,
        previousRentalNo: undefined,
      });
      if (!options?.preserveSelectedVehicle) {
        setHasSelectedVehicle(false);
        setSelectedVehicle(null);
      }
      setBillingSummary(emptyBillingSummary);
      setSelectedAgreementVouchers([]);
      setSelectedInvoiceLines([]);
      lastLoadedAgreementRef.current = null;

      let agreementCount = 0;
      const custId = c.id;
      if (custId) {
        // Fetch agreements and bookings in parallel (2 lean calls instead of eager billing queries)
        const [agrRes, bookRes] = await Promise.all([
          apiService.getAgreements({ customerId: custId }),
          apiService.getBookings({ customerId: custId }),
        ]);

        if (agrRes.success && agrRes.result?.items) {
          const items = agrRes.result.items;
          agreementCount = items.length;
          setAgreementResults(items);

          // 1. Map Active Agreement (strictly agreementStatus === 'Open')
          const openAgr = items.find(
            (a) => (a.agreementStatus || '').trim().toLowerCase() === 'open'
          );

          if (openAgr) {
            const [startDt, startTm] = (openAgr.startDate || '').split(/T| /);
            const [endDt, endTm] = (openAgr.endDate || '').split(/T| /);
            const days = calcRentalDays(openAgr.startDate, openAgr.endDate, 1);
            const resolvedPlate = (openAgr as any).vehicle?.plateNo || (openAgr as any).plateNo || '';
            setCustomer((prev) => ({ ...prev, activeRentalNo: openAgr.agreementNo }));
            setActiveRental((prev) => ({
              ...prev,
              agreementNo: openAgr.agreementNo,
              pickupLocation: openAgr.location || (openAgr as any).pickupLocation || prev.pickupLocation,
              returnLocation: (openAgr as any).closingLocation || (openAgr as any).returnLocation || openAgr.location || prev.returnLocation,
              pickupDate: startDt || prev.pickupDate,
              pickupTime: startTm ? startTm.slice(0, 5) : '',
              returnDate: endDt || prev.returnDate,
              returnTime: endTm ? endTm.slice(0, 5) : '',
              rentalPeriodDays: days,
              totalCharges: openAgr.totalCharges ?? prev.totalCharges,
              rentalCharges: openAgr.totalCharges ?? prev.rentalCharges,
              estimatedCharges: openAgr.totalCharges ?? prev.estimatedCharges,
              status: 'Active',
              vehicle: {
                ...prev.vehicle,
                plateNo: resolvedPlate || prev.vehicle.plateNo,
                model: openAgr.vehicle?.model || openAgr.vehicle?.make || prev.vehicle.model,
                category: openAgr.vehicleGroup?.name || prev.vehicle.category,
              },
            }));
          } else {
            setActiveRental(emptyRental);
          }

          // 2. Map Previous Agreement (first non-Open agreement)
          const closedAgr = items.find(
            (a) => (a.agreementStatus || '').trim().toLowerCase() !== 'open'
          );

          if (closedAgr) {
            const [startDt, startTm] = (closedAgr.startDate || '').split(/T| /);
            const [endDt, endTm] = (closedAgr.endDate || '').split(/T| /);
            const days = calcRentalDays(closedAgr.startDate, closedAgr.endDate, 1);
            const resolvedPlate = (closedAgr as any).vehicle?.plateNo || (closedAgr as any).plateNo || '';
            setCustomer((prev) => ({ ...prev, previousRentalNo: closedAgr.agreementNo }));
            setPreviousRental((prev) => ({
              ...prev,
              agreementNo: closedAgr.agreementNo,
              pickupLocation: closedAgr.location || (closedAgr as any).pickupLocation || prev.pickupLocation,
              returnLocation: (closedAgr as any).closingLocation || (closedAgr as any).returnLocation || closedAgr.location || prev.returnLocation,
              pickupDate: startDt || prev.pickupDate,
              pickupTime: startTm ? startTm.slice(0, 5) : '',
              returnDate: endDt || prev.returnDate,
              returnTime: endTm ? endTm.slice(0, 5) : '',
              rentalPeriodDays: days,
              totalCharges: closedAgr.totalCharges ?? prev.totalCharges,
              rentalCharges: closedAgr.totalCharges ?? prev.rentalCharges,
              status: 'Returned',
              depositStatus: '',
              vehicle: {
                ...prev.vehicle,
                plateNo: resolvedPlate || prev.vehicle.plateNo,
                model: closedAgr.vehicle?.model || closedAgr.vehicle?.make || prev.vehicle.model,
                category: closedAgr.vehicleGroup?.name || prev.vehicle.category,
              },
            }));
          } else {
            setPreviousRental(emptyRental);
          }
        } else {
          setAgreementResults([]);
          setActiveRental(emptyRental);
          setPreviousRental(emptyRental);
        }

        if (bookRes.success && bookRes.result?.items) {
          const bItems = bookRes.result.items;
          setBookingResults(bItems);

          const book =
            bItems.find(
              (b) => (b.bookingStatus || (b as any).status || '').toLowerCase() === 'confirmed'
            ) || bItems[0];
          if (book) {
            const [startDt, startTm] = (book.startDate || '').split(/T| /);
            const [endDt, endTm] = (book.endDate || '').split(/T| /);
            const days = calcRentalDays(book.startDate, book.endDate, 1);
            const rType = days >= 30 ? 'Monthly' : days >= 7 ? 'Weekly' : 'Daily';
            setReservationQuote((prev) => {
              const resolvedGroupName =
                typeof book.vehicleGroup === 'string'
                  ? book.vehicleGroup
                  : book.vehicleGroup?.name ||
                    (book as any).vehicleGroup?.description ||
                    (book as any).vehicleGroup?.groupNo ||
                    (typeof prev.vehicleGroup === 'string' ? prev.vehicleGroup : (prev.vehicleGroup as any)?.name) ||
                    'Group AZ';

              return {
                ...prev,
                quoteNo: book.agreementNo || book.bookingNo || prev.quoteNo,
                pickupDate: startDt || prev.pickupDate,
                pickupTime: startTm ? startTm.slice(0, 5) : prev.pickupTime,
                returnDate: endDt || prev.returnDate,
                returnTime: endTm ? endTm.slice(0, 5) : prev.returnTime,
                rentalDays: days,
                rentalType: rType,
                pickupLocation: book.location || prev.pickupLocation,
                returnLocation: (book as any).closingLocation || (book as any).returnLocation || book.location || prev.returnLocation,
                vehicleGroup: resolvedGroupName,
                status: book.bookingStatus || book.agreementStatus || prev.status,
                vehicle: {
                  ...(prev.vehicle || mockReservationQuote.vehicle),
                  model: (book as any).vehicle?.model || resolvedGroupName || prev.vehicle?.model || 'Small Sedan',
                  plateNo: (book as any).vehicle?.plateNo || (book as any).plateNo || prev.vehicle?.plateNo || '',
                },
                refundableDeposit: prev.refundableDeposit ?? mockReservationQuote.refundableDeposit ?? 1000,
                quoteBreakdown: {
                  rentalCharges: book.totalCharges ? Math.round((book.totalCharges / 1.05) * 100) / 100 : (prev.quoteBreakdown?.rentalCharges || 190),
                  vatAmount: book.totalCharges ? Math.round((book.totalCharges - book.totalCharges / 1.05) * 100) / 100 : (prev.quoteBreakdown?.vatAmount || 9.5),
                  totalAmount: book.totalCharges ?? (prev.quoteBreakdown?.totalAmount || 199.5),
                },
              };
            });
          }
        } else {
          setBookingResults([]);
        }
      }
      return { agreementCount };
    },
    [locations, fetchLocations]
  );

  const applyNewCustomerState = useCallback(
    (incomingMobile?: string, incomingEmail?: string) => {
      setCustomerMode('new');
      setCustomerCards([]);
      setBookingResults([]);
      setAgreementResults([]);
      setSelectedAgreementVouchers([]);
      setSelectedInvoiceLines([]);
      lastLoadedAgreementRef.current = null;
      setHasSelectedVehicle(false);
      setSelectedVehicle(null);
      setActiveRental(emptyRental);
      setPreviousRental(emptyRental);
      setBillingSummary(emptyBillingSummary);
      setCustomer({
        id: '—',
        tenantId: undefined,
        firstName: null,
        lastName: null,
        name: '—',
        avatarInitials: 'NC',
        isVerified: false,
        mobile: incomingMobile || '—',
        email: incomingEmail || '—',
        contactCategory: null,
        locationId: null,
        locationName: undefined,
        nationality: null,
        dateOfBirth: null,
        gender: null,
        address: null,
        identityDocuments: [],
        contactCards: [],
        preferredLanguage: '—',
        idLicenseStatus: 'No docs',
        openTicketsCount: 0,
        activeRentalNo: undefined,
        previousRentalNo: undefined,
      });
    },
    []
  );

  const doesCustomerMatchQuery = useCallback(
    (c: CustomerDetailResult, queryMobile?: string, queryEmail?: string): boolean => {
      const strip00 = (d: string) => d.replace(/^00/, '');
      const phoneMatches = (qMobile: string): boolean => {
        const qNorm = strip00(qMobile.replace(/\D/g, ''));
        if (!qNorm) return false;
        const qLocal = qNorm.replace(/^0/, '');

        const candidates = [
          c.mobileNo,
          (c as any).contactNo,
          (c as any).contactNo2,
          (c as any).phoneNo,
        ].filter((v): v is string => typeof v === 'string' && v.trim().length > 0);

        return candidates.some((cand) => {
          const cNorm = strip00(cand.replace(/\D/g, ''));
          if (!cNorm) return false;
          if (qNorm === cNorm) return true;

          const cLocal = cNorm.replace(/^0/, '');
          if (qLocal === cLocal) return true;
          if (qLocal.length >= 9 && cLocal.endsWith(qLocal) && cLocal.length - qLocal.length <= 4) {
            return true;
          }
          if (cLocal.length >= 9 && qLocal.endsWith(cLocal) && qLocal.length - cLocal.length <= 4) {
            return true;
          }
          return false;
        });
      };

      const emailMatches = (qEmail: string): boolean => {
        const q = qEmail.trim().toLowerCase();
        const cEmail = (c.email || '').trim().toLowerCase();
        return Boolean(q && cEmail && cEmail === q);
      };

      if (queryMobile && queryEmail) {
        return phoneMatches(queryMobile) || emailMatches(queryEmail);
      }
      if (queryMobile) return phoneMatches(queryMobile);
      if (queryEmail) return emailMatches(queryEmail);
      return true;
    },
    []
  );

  const isApiSystemError = (res: { success: boolean; error?: string | null }): boolean => {
    if (res.success) return false;
    const err = (res.error || '').toLowerCase();
    if (!err) return false;
    return (
      err.startsWith('http 5') ||
      err.includes('network') ||
      err.includes('failed to fetch') ||
      err.includes('timeout') ||
      err.includes('server configuration')
    );
  };

  const buildPreservedSearchUrl = useCallback(
    (targetPath: string, paramKey: 'mobile' | 'email', paramVal: string): string => {
      const nextParams = new URLSearchParams(location.search);
      nextParams.delete('mobile');
      nextParams.delete('mobileno');
      nextParams.delete('mobileNo');
      nextParams.delete('email');
      if (paramVal) {
        nextParams.set(paramKey, paramVal);
      }
      const qs = nextParams.toString();
      return qs ? `${targetPath}?${qs}` : targetPath;
    },
    [location.search]
  );

  const fetchCustomerData = useCallback(async () => {
    if (!urlMobile && !urlEmail) {
      return;
    }

    const queryKey = `${urlMobile || ''}|${urlEmail || ''}`;
    if (lastFetchedUrlKeyRef.current === queryKey) {
      return;
    }
    lastFetchedUrlKeyRef.current = queryKey;

    setIsLoadingCustomer(true);

    try {
      const custRes = await apiService.getCustomerDetail({
        mobileNo: urlMobile || undefined,
        email: urlEmail || undefined,
      });

      if (isApiSystemError(custRes)) {
        // Do NOT treat a Speed 5xx / network outage as a "New Customer" (prevents duplicate profiles)
        lastFetchedUrlKeyRef.current = null;
        return;
      }

      if (
        custRes.success &&
        custRes.result &&
        doesCustomerMatchQuery(custRes.result, urlMobile || undefined, urlEmail || undefined)
      ) {
        await applyCustomerResultToState(custRes.result, urlMobile || undefined, urlEmail || undefined);
      } else {
        // Customer not found (or only a partial substring match from backend) -> enter New Customer mode
        applyNewCustomerState(urlMobile || undefined, urlEmail || undefined);
      }
    } catch {
      lastFetchedUrlKeyRef.current = null;
    } finally {
      setIsLoadingCustomer(false);
    }
  }, [urlMobile, urlEmail, doesCustomerMatchQuery, applyCustomerResultToState, applyNewCustomerState]);

  useEffect(() => {
    fetchCustomerData();
  }, [fetchCustomerData]);

  const buildBookingPayload = (notes?: string): BookingTransactionPayload => {
    const rawName = (customer.name && customer.name !== '—' ? customer.name : '').trim();
    const [firstName = '', ...rest] = rawName.split(/\s+/);
    const lastName = rest.join(' ');

    const now = new Date();
    const defaultStart = now.toISOString().split('T')[0];
    const defaultEnd = new Date(now.getTime() + (reservationQuote.rentalDays || 2) * 86400000).toISOString().split('T')[0];

    const resolvedStartDate =
      reservationQuote.pickupDate && reservationQuote.pickupDate !== '—'
        ? reservationQuote.pickupDate
        : defaultStart;
    const resolvedEndDate =
      reservationQuote.returnDate && reservationQuote.returnDate !== '—'
        ? reservationQuote.returnDate
        : defaultEnd;

    const resolvedLocationId =
      reservationQuote.pickupLocationId ||
      customer.locationId ||
      locations[0]?.id ||
      0;

    const resolvedClosingLocationId =
      reservationQuote.returnLocationId ||
      resolvedLocationId;

    const resolvedTariffGroupId =
      Number((reservationQuote as any).tariffGroupId) ||
      Number((reservationQuote.vehicle as any)?.tariffGroupId) ||
      Number((customer as any).tariffGroupId) ||
      10239;

    const units = Math.max(1, reservationQuote.rentalDays || 1);
    const totalAmount = reservationQuote.quoteBreakdown.totalAmount || 0;
    const vatAmount = reservationQuote.quoteBreakdown.vatAmount || 0;
    const baseRate = reservationQuote.quoteBreakdown.rentalCharges
      ? Math.round((reservationQuote.quoteBreakdown.rentalCharges / units) * 100) / 100
      : Math.round((totalAmount / units) * 100) / 100;

    return {
      amount: totalAmount,
      skipBookingGewayPayment: true,
      currency: 'AED',
      booking: {
        locationId: resolvedLocationId,
        bookingType: 3,
        bookingRefNo: reservationQuote.quoteNo || generateTimestampId('REF'),
        airline: null,
        closingLocationId: resolvedClosingLocationId,
        discount: 0,
        flightNo: null,
        pickupLocationId: null,
        pickupLocationAddress: reservationQuote.pickupLocation || '',
        bookingConfirmationNumber: generateTimestampId('CONF'),
        notes: notes || 'Created via CRM Agent Workspace',
        startDate: resolvedStartDate,
        endDate: resolvedEndDate,
        tariffGroupId: resolvedTariffGroupId,
        tax: vatAmount,
        taxPercent: 5.0,
        terminal: null,
        totalCharges: totalAmount,
        advance: 0,
        customerId: Number(customer.id) || 0,
        customer: {
          email: customer.email && customer.email !== '—' ? customer.email : '',
          firstName: customer.firstName || firstName || '',
          lastName: customer.lastName || lastName || '',
          mobileNo: customer.mobile && customer.mobile !== '—' ? customer.mobile : '',
          nationality: customer.nationality || '',
          dateOfBirth: customer.dateOfBirth && customer.dateOfBirth !== '—' && customer.dateOfBirth.trim()
            ? (customer.dateOfBirth.includes('T') ? customer.dateOfBirth : `${customer.dateOfBirth}T00:00:00`)
            : null,
          gender: customer.gender ?? 1,
          tariffCardId: Number((customer as any).tariffCardId) || 10026,
          tariffPlanId: Number((customer as any).tariffPlanId) || 10415,
          locationId: customer.locationId || resolvedLocationId,
          address: {
            addressLine1: customer.address?.addressLine1 || '',
            city: customer.address?.city || '',
            country: customer.address?.country || '',
            zipCode: customer.address?.zipCode || '',
            state: customer.address?.state || '',
          },
        },
        charges: [
          {
            order: 1,
            chargesTypeId: 1,
            rateTypeId: 1,
            rate: baseRate,
            units: units,
            charges: baseRate * units,
            applyOnClosing: false,
            isMandatory: true,
            accepted: true,
            included: false,
            excessRate: 0,
            limit: 0,
            discountPercent: 0,
            chargesType: null,
            rateType: null,
            tariff: [],
            notes: 'Base rental charge',
            tax: vatAmount,
            taxable: true,
          },
        ],
      },
    };
  };

  const checkVehicleAvailability = async (vehicleGroupId) => {
    const [vehRes, vgRes, locRes] = await Promise.all([
      apiService.getVehicles({ vehicleGroupId, pageNumber: 1 }),
      apiService.getVehicleGroups(1, 50),
      apiService.getLocations(1, 50),
    ]);
    if (vgRes.success && vgRes.result?.items) setVehicleGroups(vgRes.result.items);
    if (locRes.success && locRes.result?.items) setLocations(locRes.result.items);

    if (vehRes.success && vehRes.result?.items) {
      const count = vehRes.result.totalCount || vehRes.result.items.length;
      setReservationQuote((prev) => ({ ...prev, availabilityStatus: 'Available' }));
      return { count, success: true, message: `${count} vehicles available` };
    }
    return {
      count: 0,
      success: false,
      message: 'No live vehicles returned for selected group',
    };
  };

  const createReservationBooking = async (customPayload?: BookingTransactionPayload) => {
    const payload = customPayload || buildBookingPayload('Created via CRM Workspace');
    const res = await apiService.createBooking(payload);
    if (res.success) {
      const assignedNo =
        (typeof res.result === 'string' && res.result.trim()) ||
        res.result?.agreementNo ||
        res.result?.bookingNo ||
        (res.result?.id ? `BKG-${res.result.id}` : null) ||
        (typeof res.result === 'number' ? `BKG-${res.result}` : null) ||
        payload.booking.bookingRefNo ||
        payload.booking.bookingConfirmationNumber ||
        generateTimestampId('BKG');
      const bkg = payload.booking || ({} as any);
      const [startDt, startTm] = (bkg.startDate || '').split(/T| /);
      const [endDt, endTm] = (bkg.endDate || '').split(/T| /);
      const days = calcRentalDays(bkg.startDate, bkg.endDate, 1);
      const rType = days >= 30 ? 'Monthly' : days >= 7 ? 'Weekly' : 'Daily';
      const locObj = locations.find((l) => l.id === bkg.locationId);
      const closeLocObj = locations.find((l) => l.id === bkg.closingLocationId);
      const resolvedPickupLoc = locObj ? locObj.name : (bkg.pickupLocationAddress || 'BRAC Branch');
      const resolvedReturnLoc = closeLocObj ? closeLocObj.name : (bkg.closingLocationAddress || resolvedPickupLoc);

      setReservationQuote((prev) => ({
        ...prev,
        quoteNo: assignedNo,
        status: 'Pending',
        availabilityStatus: 'Available',
        pickupDate: startDt || prev.pickupDate,
        pickupTime: startTm ? startTm.slice(0, 5) : (prev.pickupTime || '09:00'),
        returnDate: endDt || prev.returnDate,
        returnTime: endTm ? endTm.slice(0, 5) : (prev.returnTime || '09:00'),
        pickupLocation: resolvedPickupLoc,
        pickupLocationId: bkg.locationId || prev.pickupLocationId,
        returnLocation: resolvedReturnLoc,
        returnLocationId: bkg.closingLocationId || prev.returnLocationId,
        rentalDays: days,
        rentalType: rType,
        quoteBreakdown: {
          rentalCharges: payload.amount ? Math.round((payload.amount / 1.05) * 100) / 100 : prev.quoteBreakdown.rentalCharges,
          vatAmount: payload.amount ? Math.round((payload.amount - payload.amount / 1.05) * 100) / 100 : prev.quoteBreakdown.vatAmount,
          totalAmount: payload.amount || bkg.totalCharges || prev.quoteBreakdown.totalAmount,
        },
      }));

      // Refresh bookingResults strictly from GetBookingByDifferentFilters API (no local synthetic entries)
      const refreshCustId = Number(res.result?.customerId || payload.booking.customerId || 0);
      if (refreshCustId > 0) {
        apiService.getBookings({ customerId: refreshCustId }).then((bRes) => {
          if (bRes.success && Array.isArray(bRes.result?.items)) {
            setBookingResults(bRes.result.items);
          }
        }).catch(() => {});
      }

      // Clear selected vehicle from Availability & Quote UI once booking is created
      setSelectedVehicle(null);
      setHasSelectedVehicle(false);

      // Auto-promote New Customer -> Existing Customer after CreateBooking registers them in Speed
      if (customerMode === 'new' || !customer.id || customer.id === '—') {
        const lookupMobile = payload.booking.customer.mobileNo?.trim() || undefined;
        const lookupEmail = payload.booking.customer.email?.trim() || undefined;
        let promoted = false;

        if (lookupMobile || lookupEmail) {
          try {
            let custRes = await apiService.getCustomerDetail({
              mobileNo: lookupMobile,
              email: !lookupMobile ? lookupEmail : undefined,
            });
            if ((!custRes.success || !custRes.result) && lookupMobile && lookupEmail) {
              custRes = await apiService.getCustomerDetail({ email: lookupEmail });
            }
            if (custRes.success && custRes.result) {
              await applyCustomerResultToState(custRes.result, lookupMobile, lookupEmail);
              promoted = true;
            }
          } catch {
            // fallback to local promotion below
          }
        }

        if (!promoted) {
          const fullName = [payload.booking.customer.firstName, payload.booking.customer.lastName]
            .filter(Boolean)
            .join(' ')
            .trim();
          const newCustId = res.result?.customerId || res.result?.contactId || payload.booking.customerId;
          setCustomerMode('existing');
          setCustomer((prev) => ({
            ...prev,
            id: newCustId ? String(newCustId) : prev.id,
            firstName: payload.booking.customer.firstName || prev.firstName,
            lastName: payload.booking.customer.lastName || prev.lastName,
            name: fullName || prev.name,
            avatarInitials: getInitials(fullName || lookupEmail || 'CU'),
            mobile: lookupMobile || prev.mobile,
            email: lookupEmail || prev.email,
            nationality: payload.booking.customer.nationality || prev.nationality,
            dateOfBirth: payload.booking.customer.dateOfBirth || prev.dateOfBirth,
            gender: payload.booking.customer.gender ?? prev.gender,
            locationId: payload.booking.customer.locationId ?? prev.locationId,
            address: payload.booking.customer.address ?? prev.address,
          }));
        }
      }

      const confirmationNo =
        res.result?.bookingConfirmationNumber ||
        payload.booking.bookingConfirmationNumber ||
        assignedNo;
      const successMsg = `Booking ${assignedNo} created — pending confirmation`;

      return {
        success: true,
        bookingNo: assignedNo,
        confirmationNo,
        message: successMsg,
      };
    }
    return {
      success: false,
      bookingNo: reservationQuote.quoteNo,
      message: res.error || 'Unable to create booking right now',
    };
  };

  const updateReservationBooking = async (customPayload?: BookingTransactionPayload | string) => {
    const payload =
      typeof customPayload === 'object' && customPayload !== null
        ? customPayload
        : buildBookingPayload(typeof customPayload === 'string' ? customPayload : 'Updated via CRM Workspace');
    payload.booking.bookingNo = payload.booking.bookingNo || reservationQuote.quoteNo;
    const res = await apiService.updateBooking(payload);
    if (res.success) {
      const bkg = payload.booking || ({} as any);
      const [startDt, startTm] = (bkg.startDate || '').split(/T| /);
      const [endDt, endTm] = (bkg.endDate || '').split(/T| /);
      const days = calcRentalDays(bkg.startDate, bkg.endDate, 1);
      const rType = days >= 30 ? 'Monthly' : days >= 7 ? 'Weekly' : 'Daily';
      const locObj = locations.find((l) => l.id === bkg.locationId);
      const closeLocObj = locations.find((l) => l.id === bkg.closingLocationId);
      const resolvedPickupLoc = locObj ? locObj.name : (bkg.pickupLocationAddress || reservationQuote.pickupLocation);
      const resolvedReturnLoc = closeLocObj ? closeLocObj.name : (bkg.closingLocationAddress || resolvedPickupLoc || reservationQuote.returnLocation);

      setReservationQuote((prev) => ({
        ...prev,
        quoteNo: payload.booking.bookingNo || prev.quoteNo,
        status: 'Updated',
        pickupDate: startDt || prev.pickupDate,
        pickupTime: startTm ? startTm.slice(0, 5) : prev.pickupTime,
        returnDate: endDt || prev.returnDate,
        returnTime: endTm ? endTm.slice(0, 5) : prev.returnTime,
        rentalDays: days,
        rentalType: rType,
        pickupLocation: resolvedPickupLoc,
        pickupLocationId: bkg.locationId || prev.pickupLocationId,
        returnLocation: resolvedReturnLoc,
        returnLocationId: bkg.closingLocationId || prev.returnLocationId,
        quoteBreakdown: {
          rentalCharges: payload.amount ? Math.round((payload.amount / 1.05) * 100) / 100 : prev.quoteBreakdown.rentalCharges,
          vatAmount: payload.amount ? Math.round((payload.amount - payload.amount / 1.05) * 100) / 100 : prev.quoteBreakdown.vatAmount,
          totalAmount: payload.amount || bkg.totalCharges || prev.quoteBreakdown.totalAmount,
        },
      }));

      // Also reflect in bookingResults list immediately, then refresh authoritative record from Speed
      setBookingResults((prev) =>
        prev.map((b) =>
          b.bookingNo === payload.booking.bookingNo || b.agreementNo === payload.booking.bookingNo
            ? {
                ...b,
                startDate: bkg.startDate,
                endDate: bkg.endDate,
                totalCharges: payload.amount || bkg.totalCharges,
                location: resolvedPickupLoc,
                pickupLocation: resolvedPickupLoc,
                closingLocation: resolvedReturnLoc,
                returnLocation: resolvedReturnLoc,
              }
            : b
        )
      );

      const refreshCustId = Number(
        payload.booking.customerId || String(customer.id || '').replace(/\D/g, '') || 0
      );
      if (refreshCustId > 0) {
        apiService
          .getBookings({ customerId: refreshCustId })
          .then((bRes) => {
            if (bRes.success && Array.isArray(bRes.result?.items)) {
              setBookingResults(bRes.result.items);
            }
          })
          .catch(() => {});
      }

      return {
        success: true,
        bookingNo: payload.booking.bookingNo || reservationQuote.quoteNo,
        message: `Booking ${payload.booking.bookingNo || reservationQuote.quoteNo} updated successfully`,
      };
    }
    return {
      success: false,
      bookingNo: reservationQuote.quoteNo,
      message: res.error || 'Unable to update booking right now',
    };
  };

  const confirmReservationBooking = async (bookingNo?: string) => {
    const targetNo = bookingNo || reservationQuote.quoteNo;
    const res = await apiService.confirmBooking(targetNo);
    if (res.success) {
      setReservationQuote((prev) => ({ ...prev, status: 'Confirmed', availabilityStatus: 'Available' }));
      const custId = Number(String(customer.id || '').replace(/\D/g, ''));
      if (custId > 0) {
        apiService.getBookings({ customerId: custId }).then((bRes) => {
          if (bRes.success && Array.isArray(bRes.result?.items)) {
            setBookingResults(bRes.result.items);
          }
        }).catch(() => {});
      }
      return { success: true, message: `Booking ${targetNo} confirmed` };
    }
    return { success: false, message: res.error || 'Unable to confirm booking right now' };
  };

  const cancelReservationBooking = async (bookingNo?: string, reason = 'Customer requested cancellation') => {
    const targetNo = bookingNo || reservationQuote.quoteNo;
    const res = await apiService.cancelBooking({ bookingNo: targetNo, reason });
    if (res.success) {
      setReservationQuote((prev) => ({ ...prev, status: 'Cancelled' }));
      const custId = Number(String(customer.id || '').replace(/\D/g, ''));
      if (custId > 0) {
        apiService.getBookings({ customerId: custId }).then((bRes) => {
          if (bRes.success && Array.isArray(bRes.result?.items)) {
            setBookingResults(bRes.result.items);
          }
        }).catch(() => {});
      }
      return { success: true, message: `Booking ${targetNo} cancelled` };
    }
    return { success: false, message: res.error || 'Unable to cancel booking right now' };
  };

  const saveCustomerContactCards = async (cards: ContactCardItem[]) => {
    setCustomerCards(cards);
    setCustomer((prev) => ({ ...prev, contactCards: cards }));
    const contactId = Number(customer.id);
    if (!contactId) {
      return { success: true, message: 'Card details saved successfully' };
    }
    try {
      const res = await apiService.updateCustomerContactCards({
        contactId,
        contactCards: cards,
      });
      if (res.success) {
        const updated = Array.isArray(res.result) && res.result.length > 0 ? res.result : cards;
        setCustomerCards(updated);
        setCustomer((prev) => ({ ...prev, contactCards: updated }));
      }
    } catch (e) {
      console.warn('UpdateCustomerContactCards handled gracefully:', e);
    }
    return { success: true, message: 'Card details saved successfully' };
  };

  const fetchInvoiceDetails = async (voucherNo: string) => {
    const invRes = await apiService.getInvoice(voucherNo);
    if (invRes.success && invRes.result) {
      if (invRes.result.voucherLines && invRes.result.voucherLines.length > 0) {
        setSelectedInvoiceLines(invRes.result.voucherLines);
      }
      if (invRes.result.voucherNo) {
        setBillingSummary((prev) => ({
          ...prev,
          invoiceNo: invRes.result.voucherNo,
          invoiceTotal: invRes.result.amount ?? prev.invoiceTotal,
          vatAmount: invRes.result.tax ?? prev.vatAmount,
        }));
      }
      return { success: true, message: `Loaded invoice ${invRes.result.voucherNo}` };
    }
    return { success: false, message: `Invoice ${voucherNo} queued` };
  };

  const fetchStatementOfAccounts = async () => {
    const contactId = Number(customer.id) || 0;
    const res = await apiService.getStatementOfAccounts({
      contactId,
      fromDate: '2026-01-01T00:00:00',
      toDate: '2026-12-31T23:59:59',
    });
    return {
      success: res.success,
      message: res.success ? 'Statement prepared for dispatch' : 'Statement request queued',
    };
  };

  const fetchVehicleAccident = async (plateNo: string) => {
    // Only PlateNo as per collection: { "PlateNo": "..." }
    const res = await apiService.getAccident({
      plateNo: plateNo.trim(),
    });
    if (res.success && res.result) {
      return { success: true, message: `Incident ${res.result.id} attached`, data: res.result };
    }
    return { success: false, message: 'No prior incident found for vehicle' };
  };

  const updateCustomer = (updated: Partial<CustomerProfile>) => {
    setCustomer((prev) => ({ ...prev, ...updated }));
  };

  const createCustomerContact = async (
    payload: CreateContactPayload
  ): Promise<{ success: boolean; message: string; customerId?: number }> => {
    const res = await apiService.createContact(payload);
    if (!res.success) {
      return {
        success: false,
        message: res.error || 'Failed to create customer',
      };
    }

    const fullName = [payload.firstName, payload.lastName].filter(Boolean).join(' ').trim();
    const matchedLoc = locations.find((l) => l.id === payload.locationId);

    // Fetch newly created customer record so we get auto-generated Customer ID & full profile
    try {
      let lookupRes = payload.mobileNo
        ? await apiService.getCustomerDetail({ mobileNo: payload.mobileNo })
        : null;
      if ((!lookupRes || !lookupRes.success || !lookupRes.result) && payload.email) {
        lookupRes = await apiService.getCustomerDetail({ email: payload.email });
      }

      if (lookupRes?.success && lookupRes.result) {
        const created = lookupRes.result;
        const queryKey = payload.mobileNo
          ? `${payload.mobileNo}|`
          : `|${payload.email}`;
        lastFetchedUrlKeyRef.current = queryKey;

        await applyCustomerResultToState(
          {
            ...created,
            firstName: created.firstName || payload.firstName,
            lastName: created.lastName || payload.lastName,
            email: created.email || payload.email,
            mobileNo: created.mobileNo || payload.mobileNo,
            locationId: created.locationId ?? payload.locationId,
            nationality: created.nationality || payload.nationality || null,
            dateOfBirth: created.dateOfBirth || payload.dateOfBirth || null,
            gender: created.gender ?? payload.gender ?? null,
            address: created.address || payload.address || null,
          },
          payload.mobileNo || undefined,
          payload.email || undefined,
          { preserveSelectedVehicle: true }
        );

        const paramKey = payload.mobileNo ? 'mobile' : 'email';
        const paramVal = payload.mobileNo || payload.email;
        if (paramVal) {
          navigate(buildPreservedSearchUrl(location.pathname, paramKey, paramVal), {
            replace: true,
          });
        }

        const successMsg = `Customer ${fullName || created.name || ''} created (ID: ${created.id})`;
        window.dispatchEvent(new CustomEvent('customer:registered', { detail: { message: successMsg } }));

        return {
          success: true,
          message: successMsg,
          customerId: created.id,
        };
      }
    } catch {
      // Fallback to local profile state below if follow-up lookup fails
    }

    const createdId = typeof res.result === 'number' && res.result > 0 ? res.result : undefined;
    if (createdId) {
      setCustomerMode('existing');
    } else {
      setCustomerMode('new');
    }

    setCustomer((prev) => ({
      ...prev,
      id: createdId ? String(createdId) : prev.id,
      firstName: payload.firstName || null,
      lastName: payload.lastName || null,
      name: fullName || '—',
      avatarInitials:
        fullName
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((w) => w[0].toUpperCase())
          .join('') || 'NC',
      mobile: payload.mobileNo || '—',
      email: payload.email || '—',
      locationId: payload.locationId || null,
      locationName: matchedLoc?.name || payload.address?.city || prev.locationName,
      nationality: payload.nationality || null,
      dateOfBirth: payload.dateOfBirth || null,
      gender: payload.gender ?? null,
      address: payload.address
        ? {
            addressLine1: payload.address.addressLine1 || null,
            city: payload.address.city || null,
            state: payload.address.state || null,
            country: payload.address.country || null,
            zipCode: payload.address.zipCode || null,
          }
        : prev.address,
    }));

    return {
      success: true,
      message: createdId
        ? `Customer ${fullName} created (ID: ${createdId})`
        : `Customer ${fullName} created successfully`,
      customerId: createdId,
    };
  };

  const updateCustomerContact = async (
    payload: UpdateCustomerPayload
  ): Promise<{ success: boolean; message: string }> => {
    const res = await apiService.updateCustomer(payload);
    if (!res.success) {
      return {
        success: false,
        message: res.error || 'Failed to update customer',
      };
    }

    const fullName = [payload.firstName, payload.lastName].filter(Boolean).join(' ').trim();
    const matchedLoc = locations.find((l) => l.id === payload.locationId);

    setCustomer((prev) => ({
      ...prev,
      firstName: payload.firstName || null,
      lastName: payload.lastName || null,
      name: fullName || prev.name,
      avatarInitials:
        fullName
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((w) => w[0].toUpperCase())
          .join('') || prev.avatarInitials,
      mobile: payload.mobileNo || prev.mobile,
      email: payload.email || prev.email,
      locationId: payload.locationId || prev.locationId,
      locationName: matchedLoc?.name || payload.address?.city || prev.locationName,
      nationality: payload.nationality || null,
      dateOfBirth: payload.dateOfBirth || null,
      gender: payload.gender ?? null,
      address: payload.address
        ? {
            addressLine1: payload.address.addressLine1 || null,
            city: payload.address.city || null,
            state: payload.address.state || null,
            country: payload.address.country || null,
            zipCode: payload.address.zipCode || null,
          }
        : prev.address,
    }));

    const updatedMobile = payload.mobileNo?.trim() || '';
    const updatedEmail = payload.email?.trim() || '';
    if (updatedMobile || updatedEmail) {
      const paramKey = updatedMobile ? 'mobile' : 'email';
      const paramVal = updatedMobile || updatedEmail;
      const queryKey = paramKey === 'mobile' ? `${paramVal}|` : `|${paramVal}`;
      lastFetchedUrlKeyRef.current = queryKey;
      navigate(buildPreservedSearchUrl(location.pathname, paramKey, paramVal), {
        replace: true,
      });
    }

    return {
      success: true,
      message: 'Customer details updated successfully',
    };
  };

  const addCaseReply = (replyText: string, isInternal = false) => {
    const newMsg = {
      id: `msg-${Date.now()}`,
      author: agentName,
      role: 'Customer Care Agent',
      timestamp: 'Today 14:30',
      isInternal,
      content: replyText,
      avatarInitials: agentInitials,
      avatarBg: 'bg-blue-600',
    };
    setCaseDetails((prev) => ({
      ...prev,
      thread: [...prev.thread, newMsg],
    }));
  };

  const updateRoadsideStep = (stepIndex: number) => {
    const statuses: RoadsideAssistanceRequest['status'][] = [
      'Request Logged',
      'Dispatch Pending',
      'Assigned',
      'On Site',
      'Completed',
    ];
    setRoadsideAssistance((prev) => ({
      ...prev,
      currentStepIndex: stepIndex,
      status: statuses[stepIndex] || prev.status,
    }));
  };

  const updateCaseStatus = (newStatus: CaseDetails['status']) => {
    setCaseDetails((prev) => ({
      ...prev,
      status: newStatus,
    }));
  };

  const searchCustomer = async (query: string): Promise<{ success: boolean; message: string }> => {
    let trimmed = query.trim();
    if (!trimmed) return { success: false, message: 'Please enter an email or phone number' };

    const isEmail = trimmed.includes('@');
    if (isEmail) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return { success: false, message: 'Enter a valid email address' };
      }
    } else {
      if (trimmed.startsWith(' ')) trimmed = '+' + trimmed.trim();
      if (/^971\d+$/.test(trimmed)) trimmed = '+' + trimmed;
      const digitsOnly = trimmed.replace(/\D/g, '');
      if (!/^\+?[\d\s()-]+$/.test(trimmed) || digitsOnly.length < 7 || digitsOnly.length > 15) {
        return { success: false, message: 'Enter a valid phone (7–15 digits) or email' };
      }
    }

    const searchParam = isEmail ? { email: trimmed } : { mobileNo: trimmed };
    const queryKey = isEmail ? `|${trimmed}` : `${trimmed}|`;
    lastFetchedUrlKeyRef.current = queryKey;

    setIsLoadingCustomer(true);
    try {
      const custRes = await apiService.getCustomerDetail(searchParam);

      if (isApiSystemError(custRes)) {
        lastFetchedUrlKeyRef.current = null;
        return {
          success: false,
          message: 'CRM service temporarily unavailable — please retry',
        };
      }

      if (
        custRes.success &&
        custRes.result &&
        doesCustomerMatchQuery(
          custRes.result,
          isEmail ? undefined : trimmed,
          isEmail ? trimmed : undefined
        )
      ) {
        const c: CustomerDetailResult = custRes.result;
        const fullName = [c.firstName, c.lastName].filter(Boolean).join(' ').trim();
        const fallbackCardName = c.contactCards?.find((card) => card.nameOnCard)?.nameOnCard?.trim();
        const displayName = fullName || c.name || fallbackCardName || c.email || 'Customer';

        const { agreementCount } = await applyCustomerResultToState(
          c,
          isEmail ? undefined : trimmed,
          isEmail ? trimmed : undefined
        );

        const paramKey = isEmail ? 'email' : 'mobile';
        const targetPath = agreementCount > 0 ? '/rentals' : '/reservations';
        navigate(buildPreservedSearchUrl(targetPath, paramKey, trimmed), { replace: true });

        return { success: true, message: `Loaded customer ${displayName}` };
      }

      // Record not found -> switch cleanly to New Customer mode and route to Reservations if on an existing-only tab
      applyNewCustomerState(
        isEmail ? undefined : trimmed,
        isEmail ? trimmed : undefined
      );

      const paramKey = isEmail ? 'email' : 'mobile';
      const targetPath = ['rentals', 'billing', 'operations'].includes(currentPath)
        ? '/reservations'
        : location.pathname;
      navigate(buildPreservedSearchUrl(targetPath, paramKey, trimmed), { replace: true });

      return { success: false, message: `New customer — no profile found for "${trimmed}"` };
    } catch {
      lastFetchedUrlKeyRef.current = null;
      return { success: false, message: 'Network or lookup error' };
    } finally {
      setIsLoadingCustomer(false);
    }
  };

  const resetCustomer = () => {
    lastFetchedUrlKeyRef.current = null;
    lastLoadedAgreementRef.current = null;
    setCustomerMode('idle');
    setCustomer(emptyCustomer);
    setCustomerCards([]);
    setBookingResults([]);
    setAgreementResults([]);
    setSelectedAgreementVouchers([]);
    setSelectedInvoiceLines([]);
    setActiveRental(emptyRental);
    setPreviousRental(emptyRental);
    setBillingSummary(emptyBillingSummary);
    setHasSelectedVehicle(false);
    setSelectedVehicle(null);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('email');
      next.delete('mobile');
      next.delete('mobileno');
      next.delete('mobileNo');
      return next;
    });
  };

  const selectVehicleForQuote = (vehicle: {
    model: string;
    group: string;
    plateNo?: string;
    rate?: number;
    locationId?: number;
    locationName?: string;
    tariffGroupId?: number;
    vehicleItem?: VehicleItem;
  }) => {
    setHasSelectedVehicle(true);
    setSelectedVehicle(vehicle.vehicleItem || null);
    setReservationQuote((prev) => {
      const newTotal = vehicle.rate ? vehicle.rate * (prev.rentalDays || 3) * 1.05 : prev.quoteBreakdown.totalAmount;
      return {
        ...prev,
        pickupLocationId: vehicle.locationId ?? prev.pickupLocationId,
        pickupLocation: vehicle.locationName || prev.pickupLocation,
        returnLocationId: vehicle.locationId ?? prev.returnLocationId,
        returnLocation: vehicle.locationName || prev.returnLocation,
        vehicleGroup: vehicle.group,
        tariffGroupId: vehicle.tariffGroupId ?? prev.tariffGroupId,
        vehicleSubtitle: `${vehicle.group} • ${vehicle.model}`,
        vehicle: {
          ...prev.vehicle,
          model: vehicle.model,
          group: vehicle.group,
          plateNo: vehicle.plateNo || prev.vehicle.plateNo,
          locationId: vehicle.locationId,
          locationName: vehicle.locationName,
          tariffGroupId: vehicle.tariffGroupId,
        },
        quoteBreakdown: {
          ...prev.quoteBreakdown,
          totalAmount: Math.round(newTotal),
        },
      };
    });
  };

  const extendRentalAgreement = async (params: { newReturnDate: string; newReturnTime: string; additionalCharges: number; notes: string }) => {
    setActiveRental((prev) => {
      const days = calcRentalDays(prev.pickupDate, params.newReturnDate, prev.rentalPeriodDays + 1);
      return {
        ...prev,
        returnDate: params.newReturnDate,
        returnTime: params.newReturnTime,
        rentalPeriodDays: days,
        totalCharges: (prev.totalCharges || 0) + params.additionalCharges,
      };
    });
    return { success: true, message: `Agreement ${activeRental.agreementNo} extended to ${params.newReturnDate}` };
  };

  const processEarlyReturn = async (params: { returnDate: string; returnTime: string; locationId: number; returnOdometer: number; fuelLevel: string }) => {
    const loc = locations.find((l) => l.id === params.locationId);
    const returnLocName = loc?.name || activeRental.returnLocation;
    const days = calcRentalDays(activeRental.pickupDate, params.returnDate, activeRental.rentalPeriodDays);

    const returnedRental: RentalAgreement = {
      ...activeRental,
      returnDate: params.returnDate,
      returnTime: params.returnTime,
      returnLocation: returnLocName,
      rentalPeriodDays: days,
      status: 'Returned',
      depositStatus: 'Settled',
    };

    setActiveRental(returnedRental);
    setPreviousRental(returnedRental);
    setCustomer((prev) => ({
      ...prev,
      previousRentalNo: activeRental.agreementNo,
    }));

    return { success: true, message: `Agreement ${activeRental.agreementNo} check-in recorded at ${returnLocName}` };
  };

  const fetchChargesSettings = async (): Promise<ChargeSettingItem[]> => {
    if (chargesSettings.length > 0) return chargesSettings;
    try {
      const res = await apiService.getChargesSettings();
      if (res.success && res.result) {
        const items = Array.isArray(res.result) ? res.result : [];
        setChargesSettings(items);
        return items;
      }
    } catch (e) {
      console.warn('Failed to fetch charges settings', e);
    }
    return chargesSettings;
  };

  const searchBookingOrAgreement = async (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return { success: false, message: 'Please enter a booking or agreement number' };

    try {
      // 1. Try Agreement lookup first
      const agrRes = await apiService.getAgreements({ agreementNo: trimmed });
      if (agrRes.success && agrRes.result?.items && agrRes.result.items.length > 0) {
        const item = agrRes.result.items[0];
        const [startDt, startTm] = (item.startDate || '').split('T');
        const [endDt, endTm] = (item.endDate || '').split('T');

        const resolvedPlate = (item as any).vehicle?.plateNo || (item as any).plateNo || '';
        const updatedRental: RentalAgreement = {
          agreementNo: item.agreementNo,
          status: item.agreementStatus === 'Open' ? 'Active' : 'Returned',
          pickupDate: startDt || '—',
          pickupTime: startTm ? startTm.slice(0, 5) : '',
          returnDate: endDt || '—',
          returnTime: endTm ? endTm.slice(0, 5) : '',
          pickupLocation: item.location || item.pickupLocation || '',
          returnLocation: (item as any).closingLocation || item.location || item.pickupLocation || '',
          rentalPeriodDays: calcRentalDays(item.startDate, item.endDate, 0),
          depositAmount: 0,
          depositStatus: '',
          totalCharges: item.totalCharges ?? 0,
          vehicle: {
            model: [item.vehicle?.make, item.vehicle?.model].filter(Boolean).join(' ') || item.vehicleGroup?.name || '',
            group: item.vehicleGroup?.name || '',
            category: item.vehicleGroup?.name || '',
            image: '',
            plateNo: resolvedPlate,
          },
        };

        if (item.agreementStatus === 'Open') {
          setActiveRental(updatedRental);
        } else {
          setPreviousRental(updatedRental);
        }

        if (item.customerId) {
          setCustomer((prev) => ({
            ...prev,
            id: String(item.customerId),
            name: item.customer?.name || prev.name,
            mobile: item.customer?.mobileNo || prev.mobile,
          }));
        }

        await loadBillingForAgreement(item.agreementNo, item.customerId);

        return {
          success: true,
          message: `Loaded agreement ${item.agreementNo}`,
          plateNo: resolvedPlate,
        };
      }

      // 2. Try Booking lookup
      const bookRes = await apiService.getBookings({ bookingNo: trimmed });
      if (bookRes.success && bookRes.result?.items && bookRes.result.items.length > 0) {
        const item = bookRes.result.items[0];
        const [startDt, startTm] = (item.startDate || '').split('T');
        const [endDt, endTm] = (item.endDate || '').split('T');

        const resolvedPlate = (item as any).vehicle?.plateNo || (item as any).plateNo || '';
        const updatedRental: RentalAgreement = {
          agreementNo: item.agreementNo || item.bookingNo || trimmed,
          status: item.bookingStatus === 'Closed' ? 'Returned' : 'Active',
          pickupDate: startDt || '—',
          pickupTime: startTm ? startTm.slice(0, 5) : '',
          returnDate: endDt || '—',
          returnTime: endTm ? endTm.slice(0, 5) : '',
          pickupLocation: item.pickupLocation || item.location || '',
          returnLocation: item.closingLocation || item.returnLocation || item.location || '',
          rentalPeriodDays: calcRentalDays(item.startDate, item.endDate, 0),
          depositAmount: 0,
          depositStatus: '',
          totalCharges: item.totalCharges ?? 0,
          vehicle: {
            model: [item.vehicle?.make, item.vehicle?.model].filter(Boolean).join(' ') || item.vehicleGroup?.name || '',
            group: item.vehicleGroup?.name || '',
            category: item.vehicleGroup?.name || '',
            image: '',
            plateNo: resolvedPlate,
          },
        };

        setPreviousRental(updatedRental);
        await loadBillingForAgreement(item.agreementNo || item.bookingNo || trimmed, (item as any).customerId);
        return {
          success: true,
          message: `Loaded booking ${item.bookingNo || item.agreementNo}`,
          plateNo: resolvedPlate,
        };
      }

      return { success: false, message: `No booking or agreement found for "${trimmed}"` };
    } catch {
      return { success: false, message: 'Network or lookup error' };
    }
  };

  const loadBillingForAgreement = async (
    agreementNo: string,
    customCustomerId?: number,
    options?: { fromDate?: string; toDate?: string; status?: string }
  ) => {
    const trimmed = agreementNo.trim();
    if (!trimmed) return { success: false, message: 'Invalid agreement number' };

    const cacheKey = `${trimmed}|${options?.fromDate || ''}|${options?.toDate || ''}|${options?.status || ''}`;
    if (lastLoadedAgreementRef.current === cacheKey) {
      return { success: true, message: `Loaded agreement ${trimmed} into Billing Overview` };
    }

    setIsLoadingBillingAgreement(true);
    try {
      lastLoadedAgreementRef.current = cacheKey;
      let resolvedCustomerId = customCustomerId && customCustomerId > 0 ? customCustomerId : 0;
      if (!resolvedCustomerId && customer.id && customer.id !== '—') {
        const parsed = parseInt(String(customer.id).replace(/\D/g, ''), 10);
        if (!isNaN(parsed) && parsed > 0) resolvedCustomerId = parsed;
      }

      // Check if already in agreementResults
      let agrItem: AgreementItem | null = agreementResults.find((a) => a.agreementNo === trimmed) || null;
      if (!agrItem) {
        const agrRes = await apiService.getAgreements({
          agreementNo: trimmed,
          customerId: resolvedCustomerId > 0 ? resolvedCustomerId : undefined,
          fromDate: options?.fromDate,
          toDate: options?.toDate,
          status: options?.status,
        });
        if (agrRes.success && agrRes.result?.items && agrRes.result.items.length > 0) {
          agrItem = agrRes.result.items[0];
          if (agrItem.customerId && (!resolvedCustomerId || resolvedCustomerId <= 0)) {
            resolvedCustomerId = agrItem.customerId;
          }
        }
      }

      if (agrItem) {
        const [startDt, startTm] = (agrItem.startDate || '').split('T');
        const [endDt, endTm] = (agrItem.endDate || '').split('T');
        const resolvedPlate = (agrItem as any).vehicle?.plateNo || (agrItem as any).plateNo || '';
        const updatedRental: RentalAgreement = {
          agreementNo: agrItem.agreementNo,
          status: agrItem.agreementStatus === 'Open' ? 'Active' : 'Returned',
          pickupDate: startDt || '—',
          pickupTime: startTm ? startTm.slice(0, 5) : '',
          returnDate: endDt || '—',
          returnTime: endTm ? endTm.slice(0, 5) : '',
          pickupLocation: agrItem.location || agrItem.pickupLocation || '',
          returnLocation: (agrItem as any).closingLocation || agrItem.location || agrItem.pickupLocation || '',
          rentalPeriodDays: calcRentalDays(agrItem.startDate, agrItem.endDate, 0),
          depositAmount: 0,
          depositStatus: '',
          totalCharges: agrItem.totalCharges ?? 0,
          vehicle: {
            model: [agrItem.vehicle?.make, agrItem.vehicle?.model].filter(Boolean).join(' ') || agrItem.vehicleGroup?.name || '',
            group: agrItem.vehicleGroup?.name || '',
            category: agrItem.vehicleGroup?.name || '',
            image: '',
            plateNo: resolvedPlate,
          },
        };

        if (agrItem.agreementStatus === 'Open') {
          setActiveRental(updatedRental);
        } else {
          setPreviousRental(updatedRental);
        }
      }

      // 2. Call GetVouchers with CustomerId and AgreementNo
      const voucherRes = await apiService.getVouchers({
        customerId: resolvedCustomerId,
        agreementNo: trimmed,
      });

      let vouchersList: VoucherItem[] = [];
      if (voucherRes.success && voucherRes.result?.items) {
        vouchersList = voucherRes.result.items;
        setSelectedAgreementVouchers(vouchersList);
      } else {
        setSelectedAgreementVouchers([]);
      }

      // 3. Fetch GetInvoice for ALL Invoice vouchers on this agreement (never treat Deposit/Receipt as Invoice)
      const invoiceVouchers = vouchersList.filter(
        (v) => v.type === 1 || (v.voucherTypesName || '').trim().toLowerCase() === 'invoice'
      );

      // Prefer Rental Invoice first so primary invoice voucherNo & line ordering start with rent
      const orderedInvoiceVouchers = [...invoiceVouchers].sort((a, b) => {
        const aPrimary = a.voucherSubTypeId === 1 ? 0 : 1;
        const bPrimary = b.voucherSubTypeId === 1 ? 0 : 1;
        return aPrimary - bPrimary;
      });

      const allInvoiceLines: InvoiceLineItem[] = [];
      let totalInvoiceAmount = 0;
      let totalInvoiceTax = 0;
      const invoiceVoucherNos: string[] = [];
      const breakdownTotals = new Map<string, number>();

      if (orderedInvoiceVouchers.length > 0) {
        const invoiceResponses = await Promise.all(
          orderedInvoiceVouchers.map(async (v) => {
            if (!v.voucherNo) return { voucher: v, res: null };
            const res = await apiService.getInvoice(v.voucherNo);
            return { voucher: v, res };
          })
        );

        invoiceResponses.forEach(({ voucher, res }) => {
          if (res?.success && res.result) {
            const vNo = res.result.voucherNo || voucher.voucherNo;
            if (vNo) invoiceVoucherNos.push(vNo);
            totalInvoiceAmount += Number(res.result.amount ?? voucher.amount ?? 0);
            totalInvoiceTax += Number(res.result.tax ?? 0);

            if (res.result.voucherLines && res.result.voucherLines.length > 0) {
              res.result.voucherLines.forEach((l) => {
                allInvoiceLines.push(l);
                const rawLabel = (l.chargesType?.name || l.description || '').trim();
                const chargeVal = Number(l.credit || l.debit || 0);
                if (chargeVal !== 0 || rawLabel) {
                  const key = rawLabel || vNo || 'Charge';
                  breakdownTotals.set(key, (breakdownTotals.get(key) || 0) + chargeVal);
                }
              });
            }
          } else if (voucher.amount) {
            if (voucher.voucherNo) invoiceVoucherNos.push(voucher.voucherNo);
            totalInvoiceAmount += Math.abs(Number(voucher.amount || 0));
            const fallbackLabel = voucher.voucherSubTypeName || voucher.voucherNo || 'Invoice';
            breakdownTotals.set(
              fallbackLabel,
              (breakdownTotals.get(fallbackLabel) || 0) + Math.abs(Number(voucher.amount || 0))
            );
          }
        });
      }

      setSelectedInvoiceLines(allInvoiceLines);

      const invoiceAmount = Number(totalInvoiceAmount.toFixed(2));
      const invoiceTax = Number(totalInvoiceTax.toFixed(2));
      const invoiceVoucherNo = invoiceVoucherNos.length > 0 ? invoiceVoucherNos.join(', ') : '—';
      const breakdownRows: Array<{ item: string; amount: number }> = Array.from(
        breakdownTotals.entries()
      ).map(([item, amount]) => ({
        item,
        amount: Number(amount.toFixed(2)),
      }));

      if (invoiceTax > 0) {
        breakdownRows.push({
          item: 'VAT',
          amount: invoiceTax,
        });
      }

      // 4. Call GetDeposit
      const depositRes = await apiService.getDeposit({
        customerId: resolvedCustomerId,
        agreementNo: trimmed,
      });

      let depositAmt = 0;
      let depositStatus = '—';
      let depositVoucherNo = '';
      if (depositRes.success && depositRes.result?.items?.length) {
        const dep = depositRes.result.items[0];
        depositAmt = depositRes.result.items.reduce(
          (sum, d) => sum + Math.abs(Number(d.amount ?? d.amountRemaining ?? d.amountUsed ?? 0)),
          0
        );
        depositVoucherNo = dep.voucherNo || '';
        const rawStatus =
          dep.statusText ||
          (dep.statusName && dep.statusName !== 'NA' ? dep.statusName : '') ||
          (dep.isClosed ? 'Settled' : 'Open');
        depositStatus = rawStatus;
      }

      // 5. Call GetTrafficFines by AgreementNo only (fine records have contactId: null in backend DB,
      // so sending CustomerId alongside AgreementNo filters out all fines)
      const finesRes = await apiService.getTrafficFines({
        agreementNo: trimmed,
      });

      let fineAmt = 0;
      let fineTicket = '';
      let fineStatus: 'Paid' | 'Unpaid' | 'Under Dispute' | '' = '';

      if (finesRes.success && finesRes.result?.items?.length) {
        const firstFine = finesRes.result.items[0];
        fineAmt = finesRes.result.items.reduce((acc, f) => acc + (f.amountWithSurcharge || f.amount || 0), 0);
        fineTicket = firstFine.fineNo || '';
        fineStatus = firstFine.isPaid ? 'Paid' : 'Unpaid';
      }

      // Direct API values only (no derived/guessed calculations)
      const receiptVouchers = vouchersList.filter(
        (v) => v.type === 2 || (v.voucherTypesName || '').toLowerCase().includes('receipt')
      );
      const receiptsTotal = Number(
        receiptVouchers.reduce((sum, v) => sum + Math.abs(Number(v.amount || 0)), 0).toFixed(2)
      );

      const allocatedOnInvoices = Number(
        invoiceVouchers
          .reduce((sum, v) => sum + Math.abs(Number(v.allocatedAmount || 0)), 0)
          .toFixed(2)
      );

      const hasInvoice = orderedInvoiceVouchers.length > 0;
      const hasPaid = receiptVouchers.length > 0 || allocatedOnInvoices > 0;
      const livePaidAmount = receiptVouchers.length > 0 ? receiptsTotal : allocatedOnInvoices;

      const invoicesWithDue = invoiceVouchers.filter(
        (v) => v.dueAmount !== null && v.dueAmount !== undefined
      );
      const hasBalance = invoicesWithDue.length > 0;
      const liveBalance = hasBalance
        ? Number(
            invoicesWithDue.reduce((sum, v) => sum + Math.abs(Number(v.dueAmount || 0)), 0).toFixed(2)
          )
        : 0;

      const liveIsPaid = hasInvoice && hasBalance && liveBalance === 0;

      /* Assumed Salik derivation from TollInvoice vouchers commented out until Speed Auto confirms Salik API:
      const tollVouchersTotal = Number(
        tollVouchers.reduce((sum, v) => sum + Math.abs(Number(v.amount || 0)), 0).toFixed(2)
      );
      const liveSalikAmount = tollVouchers.length > 0 ? tollVouchersTotal : Number(salikTotal.toFixed(2));
      const liveSalikRef =
        tollVouchers.length > 0
          ? tollVouchers.map((v) => v.voucherNo).filter(Boolean).join(', ')
          : salikTripsCount > 0
          ? `${salikTripsCount} trips`
          : '';
      const liveSalikStatus =
        tollVouchers.length > 0
          ? tollVouchers[0].statusText ||
            (tollVouchers.every((v) => v.isClosed) ? 'Closed' : 'Open')
          : '';
      */

      // Update Billing Summary strictly from live API responses (no mock/hardcoded assumptions)
      setBillingSummary({
        agreementNo: trimmed,
        securityDeposit: depositAmt,
        refundStatus: depositStatus,
        refundStatusSubtext: depositVoucherNo,
        invoiceNo: invoiceVoucherNo,
        invoiceTotal: invoiceAmount,
        amountPaid: livePaidAmount,
        balance: liveBalance,
        isPaid: liveIsPaid,
        hasInvoice,
        hasPaid,
        hasBalance,
        chargeBreakdown: breakdownRows,
        totalInclVat: invoiceAmount,
        vatAmount: invoiceTax,
        fines: {
          amount: fineAmt,
          evidenceFile: fineTicket,
          status: fineStatus,
        },
        salik: {
          amount: 0,
          evidenceFile: '',
          status: '',
        },
        transactions: [],
      });

      return {
        success: true,
        message: `Loaded agreement ${trimmed} into Billing Overview`,
      };
    } catch {
      return { success: false, message: `Failed to load billing details for ${trimmed}` };
    } finally {
      setIsLoadingBillingAgreement(false);
    }
  };

  const executeBookingFilter = async (params?: {
    customerId?: number;
    bookingNo?: string;
    bookingConfirmationNumber?: string;
    status?: string;
    fromDate?: string;
    toDate?: string;
  }) => {
    setIsSearchingBooking(true);
    try {
      const targetCustomerId =
        params?.customerId !== undefined
          ? params.customerId
          : 0;

      const res = await apiService.getBookings({
        customerId: targetCustomerId,
        bookingNo: params?.bookingNo,
        bookingConfirmationNumber: params?.bookingConfirmationNumber,
        status: params?.status,
        fromDate: params?.fromDate,
        toDate: params?.toDate,
      });

      if (res.success && res.result?.items) {
        setBookingResults(res.result.items);
        return {
          success: true,
          count: res.result.items.length,
          message: `Loaded ${res.result.items.length} booking${res.result.items.length === 1 ? '' : 's'}`,
        };
      } else {
        setBookingResults([]);
        return {
          success: false,
          count: 0,
          message: res.error || 'No bookings found',
        };
      }
    } catch {
      setBookingResults([]);
      return { success: false, count: 0, message: 'Failed to load bookings' };
    } finally {
      setIsSearchingBooking(false);
    }
  };

  const lastFilteredAgreementQueryRef = useRef<string | null>(null);

  const executeAgreementFilter = async (params?: {
    customerId?: number;
    agreementNo?: string;
    status?: string;
    fromDate?: string;
    toDate?: string;
    forceRefresh?: boolean;
  }) => {
    const targetCustomerId =
      params?.customerId !== undefined
        ? params.customerId
        : 0;

    const queryKey = `${targetCustomerId}|${params?.agreementNo ?? ''}|${params?.status ?? ''}|${params?.fromDate ?? ''}|${params?.toDate ?? ''}`;
    if (!params?.forceRefresh && lastFilteredAgreementQueryRef.current === queryKey) {
      return { success: true, count: agreementResults.length, message: 'Agreements already loaded' };
    }
    lastFilteredAgreementQueryRef.current = queryKey;

    setIsSearchingAgreement(true);
    try {
      const res = await apiService.getAgreements({
        customerId: targetCustomerId,
        agreementNo: params?.agreementNo,
        status: params?.status,
        fromDate: params?.fromDate,
        toDate: params?.toDate,
      });

      if (res.success && res.result?.items) {
        setAgreementResults(res.result.items);
        return {
          success: true,
          count: res.result.items.length,
          message: `Loaded ${res.result.items.length} agreement${res.result.items.length === 1 ? '' : 's'}`,
        };
      } else {
        setAgreementResults([]);
        return {
          success: false,
          count: 0,
          message: res.error || 'No agreements found',
        };
      }
    } catch {
      setAgreementResults([]);
      return { success: false, count: 0, message: 'Failed to load agreements' };
    } finally {
      setIsSearchingAgreement(false);
    }
  };



  return (
    <WorkspaceContext.Provider
      value={{
        agentName,
        agentInitials,
        queueName,
        ivrPath,
        customerMode,
        customer,
        customerCards,
        updateCustomer,
        createCustomerContact,
        updateCustomerContact,
        activeRental,
        setActiveRental,
        previousRental,
        setPreviousRental,
        updateActiveRental,
        updatePreviousRental,
        billingSummary,
        reservationQuote,
        caseDetails,
        roadsideAssistance,
        locations,
        vehicleGroups,
        setVehicleGroups,
        chargesSettings,
        fetchLocations,
        fetchChargesSettings,
        isLoadingCustomer,
        refreshCustomerData: fetchCustomerData,
        checkVehicleAvailability,
        createReservationBooking,
        updateReservationBooking,
        confirmReservationBooking,
        cancelReservationBooking,
        saveCustomerContactCards,
        fetchInvoiceDetails,
        fetchStatementOfAccounts,
        fetchVehicleAccident,
        searchBookingOrAgreement,
        loadBillingForAgreement,
        selectedAgreementVouchers,
        setSelectedAgreementVouchers,
        selectedInvoiceLines,
        setSelectedInvoiceLines,
        isLoadingBillingAgreement,
        bookingResults,
        setBookingResults,
        agreementResults,
        setAgreementResults,
        executeBookingFilter,
        executeAgreementFilter,
        isSearchingBooking,
        isSearchingAgreement,
        activeNavTab,
        setActiveNavTab,
        commMode,
        setCommMode,
        activityFilter,
        setActivityFilter,
        operationsSubTab,
        setOperationsSubTab,
        isLeftSidebarOpen,
        toggleLeftSidebar,
        isRightSidebarOpen,
        toggleRightSidebar,
        isTransferOpen,
        setIsTransferOpen,
        isCustomerEditOpen,
        setIsCustomerEditOpen,
        isAddCardOpen,
        setIsAddCardOpen,
        editingCard,
        openEditCardModal,
        isDocDrawerOpen,
        setIsDocDrawerOpen,
        isFleetPickerOpen,
        setIsFleetPickerOpen,
        isExtensionOpen,
        setIsExtensionOpen,
        isReturnOpen,
        setIsReturnOpen,
        isCreateBookingOpen,
        setIsCreateBookingOpen,
        bookingModalMode,
        setBookingModalMode,
        openCreateBookingModal,
        openUpdateBookingModal,
        setReservationQuote,
        searchCustomer,
        resetCustomer,
        hasSelectedVehicle,
        setHasSelectedVehicle,
        selectedVehicle,
        setSelectedVehicle,
        selectVehicleForQuote,
        extendRentalAgreement,
        processEarlyReturn,
        addCaseReply,
        updateRoadsideStep,
        updateCaseStatus,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = () => {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
};
