import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  UserPlus,
  Search,
  CheckCircle2,
  AlertCircle,
  Tag,
  FileText,
  RotateCcw,
  Copy,
  Check,
  Globe,
  RefreshCw,
  Eye,
  X,
  Star,
  ChevronDown,
  ListTodo,
  Phone,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  apiService,
  CXPulseTicketType,
  CXPulseTicketPriority,
  CXPulseTicketSummary,
  CXPulseTicketDetails,
} from '../services/apiService';
import { generateTimestampId } from '../utils/idGenerator';
import { validatePhoneNumber } from '../utils/phoneValidation';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const generateExternalRef = (): string => generateTimestampId('GEN');

const sanitizeCustomerValue = (val?: string | null): string => {
  if (!val) return '';
  const trimmed = val.trim();
  if (!trimmed || trimmed === '—' || trimmed === '-' || trimmed.toLowerCase().includes('not found')) {
    return '';
  }
  return trimmed;
};

const formatDateTime = (iso?: string): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const CXPulsePage: React.FC = () => {
  const { customer, customerMode } = useWorkspace();
  const [searchParams] = useSearchParams();

  const urlExternalRef = (
    searchParams.get('externalRef') ||
    searchParams.get('caseId') ||
    searchParams.get('interactionId') ||
    searchParams.get('conversationId') ||
    ''
  )
    .trim()
    .slice(0, 100);

  // 4 Tabs covering all 4 APIs from CXPulse Integration API (BRAC / Genesys) + CXPulse Portal
  const [activeTab, setActiveTab] = useState<'create' | 'open' | 'lookup' | 'portal'>('create');

  // 1. Raise a Ticket State (POST /api/integration/v1/tickets)
  const [subject, setSubject] = useState('');
  const [type, setType] = useState<CXPulseTicketType | ''>('');
  const [priority, setPriority] = useState<CXPulseTicketPriority>('medium');
  const [description, setDescription] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [externalRef, setExternalRef] = useState(() => urlExternalRef || generateExternalRef());

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [createResult, setCreateResult] = useState<{
    success: boolean;
    message: string;
    ticketNumber?: string;
    data?: CXPulseTicketSummary;
  } | null>(null);

  // 2. Open Tickets by Customer Phone State (GET /api/integration/v1/tickets?customerPhone=...)
  const [openPhoneQuery, setOpenPhoneQuery] = useState('');
  const [searchedPhone, setSearchedPhone] = useState('');
  const [openTickets, setOpenTickets] = useState<CXPulseTicketSummary[]>([]);
  const [isLoadingOpenTickets, setIsLoadingOpenTickets] = useState(false);
  const [openTicketsError, setOpenTicketsError] = useState<string | null>(null);

  // Slide-over Drawer for Ticket Details (GET /api/integration/v1/tickets/{ticketNumber}/details)
  const [drawerTicketNo, setDrawerTicketNo] = useState<string | null>(null);
  const [isLoadingDrawer, setIsLoadingDrawer] = useState(false);
  const [drawerResult, setDrawerResult] = useState<{
    success: boolean;
    message?: string;
    data?: CXPulseTicketDetails;
  } | null>(null);

  // 3 & 4. Track Ticket State (GET /tickets/{ticketNumber}/details + fallback GET /tickets/{ticketNumber})
  const [lookupTicketId, setLookupTicketId] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [isFetchingStatus, setIsFetchingStatus] = useState(false);
  const [statusResult, setStatusResult] = useState<{
    success: boolean;
    message?: string;
    data?: CXPulseTicketDetails;
  } | null>(null);
  const [isLookupDropdownOpen, setIsLookupDropdownOpen] = useState(false);
  const lookupDropdownRef = useRef<HTMLDivElement>(null);

  // Field refs for smooth focus on validation failure
  const customerNameRef = useRef<HTMLInputElement>(null);
  const customerPhoneRef = useRef<HTMLInputElement>(null);
  const customerEmailRef = useRef<HTMLInputElement>(null);
  const subjectRef = useRef<HTMLInputElement>(null);
  const typeRef = useRef<HTMLSelectElement>(null);
  const priorityRef = useRef<HTMLSelectElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (lookupDropdownRef.current && !lookupDropdownRef.current.contains(e.target as Node)) {
        setIsLookupDropdownOpen(false);
      }
    };
    if (isLookupDropdownOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isLookupDropdownOpen]);

  // Copy feedback state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (text: string, key?: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key || text);
    setTimeout(() => {
      setCopiedKey(null);
    }, 2000);
  };

  const iframeUrl = 'https://cxpulse.agmcgroup.ae/login';

  // Sync active customer profile fields & clear stale cross-customer state when caller switches
  const customerIdentityKey = `${customerMode}|${customer.id}|${customer.mobile}|${customer.email}`;
  const prevCustomerKeyRef = useRef<string>(customerIdentityKey);

  useEffect(() => {
    setCustomerName(sanitizeCustomerValue(customer.name));
    setCustomerEmail(sanitizeCustomerValue(customer.email));
    const cleanPhone = sanitizeCustomerValue(customer.mobile);
    setCustomerPhone(cleanPhone);
    setOpenPhoneQuery(cleanPhone);

    if (prevCustomerKeyRef.current !== customerIdentityKey) {
      prevCustomerKeyRef.current = customerIdentityKey;
      setSubject('');
      setDescription('');
      setType('');
      setPriority('medium');
      setFormErrors({});
      setCreateResult(null);
      setLookupTicketId('');
      setLookupError(null);
      setStatusResult(null);
      setIsLookupDropdownOpen(false);
      setDrawerTicketNo(null);
      setDrawerResult(null);
      setExternalRef(urlExternalRef || generateExternalRef());
    }
  }, [customerIdentityKey, customer.name, customer.email, customer.mobile, urlExternalRef]);

  useEffect(() => {
    if (urlExternalRef) {
      setExternalRef(urlExternalRef);
    }
  }, [urlExternalRef]);

  const activeCustomerPhone = sanitizeCustomerValue(customer.mobile);
  const hasLookupPhone = activeCustomerPhone.replace(/\D/g, '').length >= 7;

  // Fetch open tickets by customer phone
  const fetchOpenTickets = useCallback(async (phone: string) => {
    const cleanPhone = phone.trim();
    if (cleanPhone.replace(/\D/g, '').length < 7) {
      setOpenTickets([]);
      setOpenTicketsError('Phone number must contain at least 7 digits.');
      return;
    }

    setSearchedPhone(cleanPhone);
    setIsLoadingOpenTickets(true);
    setOpenTicketsError(null);
    const res = await apiService.getCXPulseOpenTicketsByPhone(cleanPhone);
    setIsLoadingOpenTickets(false);

    if (res.success) {
      setOpenTickets(res.data || []);
    } else {
      setOpenTickets([]);
      setOpenTicketsError(res.error || 'Failed to load open tickets');
    }
  }, []);

  useEffect(() => {
    if (hasLookupPhone) {
      fetchOpenTickets(activeCustomerPhone);
    } else {
      setSearchedPhone('');
      setOpenTickets([]);
      setOpenTicketsError(null);
    }
  }, [activeCustomerPhone, hasLookupPhone, fetchOpenTickets]);

  // Fetch full ticket details into Track Ticket tab (with fallback to basic status)
  const fetchTicketDetails = useCallback(async (ticketNumber: string) => {
    const cleanId = ticketNumber.trim();
    if (!cleanId) {
      setLookupError('Please fill out this field.');
      return;
    }

    setLookupTicketId(cleanId);
    setLookupError(null);
    setIsFetchingStatus(true);
    setStatusResult(null);

    const detailsRes = await apiService.getCXPulseTicketDetails(cleanId);
    if (detailsRes.success && detailsRes.data) {
      setIsFetchingStatus(false);
      setStatusResult({ success: true, data: detailsRes.data });
      return;
    }

    const statusRes = await apiService.getCXPulseTicketStatus(cleanId);
    setIsFetchingStatus(false);

    if (statusRes.success && statusRes.data) {
      setStatusResult({ success: true, data: statusRes.data });
    } else {
      setStatusResult({
        success: false,
        message: detailsRes.error || statusRes.error || `Could not find ticket ${cleanId}`,
      });
    }
  }, []);

  // Open slide-over drawer with full ticket details
  const openTicketDetailsDrawer = useCallback(async (ticketNumber: string) => {
    const cleanId = ticketNumber.trim();
    if (!cleanId) return;

    setDrawerTicketNo(cleanId);
    setIsLoadingDrawer(true);
    setDrawerResult(null);

    const detailsRes = await apiService.getCXPulseTicketDetails(cleanId);
    if (detailsRes.success && detailsRes.data) {
      setIsLoadingDrawer(false);
      setDrawerResult({ success: true, data: detailsRes.data });
      return;
    }

    const statusRes = await apiService.getCXPulseTicketStatus(cleanId);
    setIsLoadingDrawer(false);

    if (statusRes.success && statusRes.data) {
      setDrawerResult({ success: true, data: statusRes.data });
    } else {
      setDrawerResult({
        success: false,
        message: detailsRes.error || statusRes.error || `Could not find ticket ${cleanId}`,
      });
    }
  }, []);

  // Handle Raise Ticket Submission
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { [key: string]: string } = {};
    let firstInvalidEl: HTMLElement | null = null;
    const setErr = (key: string, msg: string, el: HTMLElement | null) => {
      errors[key] = msg;
      if (!firstInvalidEl && el) firstInvalidEl = el;
    };

    const cleanName = customerName.trim();
    const cleanEmail = customerEmail.trim();
    const cleanSubject = subject.replace(/[\r\n]+/g, ' ').trim();
    const cleanDescription = description.trim();

    if (!cleanName) {
      setErr('customerName', 'Customer name is required.', customerNameRef.current);
    }

    const phoneError = validatePhoneNumber(customerPhone, {
      required: true,
      requiredMessage: 'Phone number is required.',
    });
    if (phoneError) {
      setErr('customerPhone', phoneError, customerPhoneRef.current);
    }

    if (!cleanEmail) {
      setErr('customerEmail', 'Email address is required.', customerEmailRef.current);
    } else if (!EMAIL_REGEX.test(cleanEmail)) {
      setErr('customerEmail', 'Please enter a valid email address.', customerEmailRef.current);
    }

    if (!cleanSubject) {
      setErr('subject', 'Subject is required.', subjectRef.current);
    } else if (cleanSubject.length > 255) {
      setErr('subject', 'Maximum 255 characters.', subjectRef.current);
    }

    if (!type) {
      setErr('type', 'Please select a ticket type.', typeRef.current);
    }

    if (!priority) {
      setErr('priority', 'Please select a priority.', priorityRef.current);
    }

    if (!cleanDescription) {
      setErr('description', 'Description is required.', descriptionRef.current);
    } else if (cleanDescription.length > 2000) {
      setErr('description', 'Maximum 2000 characters.', descriptionRef.current);
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      if (firstInvalidEl) {
        firstInvalidEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstInvalidEl.focus();
      }
      return;
    }

    setFormErrors({});
    setIsSubmitting(true);
    setCreateResult(null);

    const res = await apiService.createCXPulseTicket({
      subject: cleanSubject,
      type: type as CXPulseTicketType,
      priority,
      description: cleanDescription,
      customerName: cleanName,
      customerEmail: cleanEmail,
      customerPhone: customerPhone.trim(),
      externalRef: externalRef.trim() || undefined,
    });

    setIsSubmitting(false);

    if (res.success && res.data) {
      const tNum = res.data.ticketNumber || '';
      setCreateResult({
        success: true,
        message: tNum ? `Ticket ${tNum}` : 'Created',
        ticketNumber: tNum,
        data: res.data,
      });
      if (tNum) {
        setLookupTicketId(tNum);
      }
      if (!urlExternalRef) {
        setExternalRef(generateExternalRef());
      }
      const phoneForRefresh = customerPhone.trim() || activeCustomerPhone;
      if (phoneForRefresh.replace(/\D/g, '').length >= 7) {
        fetchOpenTickets(phoneForRefresh);
      }
    } else {
      setCreateResult({
        success: false,
        message: res.error || 'Failed to create ticket.',
        data: res.data,
      });
    }
  };

  const handleOpenPhoneSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetchOpenTickets(openPhoneQuery);
  };

  const handleStatusLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetchTicketDetails(lookupTicketId);
  };

  const handleResetForm = () => {
    setSubject('');
    setType('');
    setPriority('medium');
    setDescription('');
    setCustomerName(sanitizeCustomerValue(customer.name));
    setCustomerEmail(sanitizeCustomerValue(customer.email));
    setCustomerPhone(sanitizeCustomerValue(customer.mobile));
    setExternalRef(urlExternalRef || generateExternalRef());
    setFormErrors({});
    setCreateResult(null);
  };

  const typeOptions: CXPulseTicketType[] = ['Enquiry', 'Request', 'Complaint'];

  const priorityOptions: Array<{
    value: CXPulseTicketPriority;
    label: string;
    dotClass: string;
  }> = [
    { value: 'low', label: 'Low', dotClass: 'bg-emerald-500' },
    { value: 'medium', label: 'Medium', dotClass: 'bg-amber-500' },
    { value: 'high', label: 'High', dotClass: 'bg-orange-500' },
    { value: 'critical', label: 'Critical', dotClass: 'bg-rose-600' },
  ];

  const selectedPriorityDot =
    priorityOptions.find((opt) => opt.value === priority)?.dotClass || 'bg-amber-500';

  const getPriorityBadgeClass = (p?: string) => {
    switch (p?.toLowerCase()) {
      case 'critical':
        return 'bg-rose-50 text-rose-700 border-rose-200/90';
      case 'high':
        return 'bg-orange-50 text-orange-700 border-orange-200/90';
      case 'medium':
        return 'bg-amber-50 text-amber-700 border-amber-200/90';
      case 'low':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200/90';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200/90';
    }
  };

  const getStatusBadgeClass = (status?: string) => {
    switch (status?.toLowerCase()) {
      case 'closed':
        return 'bg-slate-100 text-slate-700 border-slate-200/90';
      case 'new':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200/90';
      case 'reopened':
        return 'bg-amber-50 text-amber-700 border-amber-200/90';
      default:
        return 'bg-emerald-50 text-emerald-700 border-emerald-200/90';
    }
  };

  const isDirty = Boolean(
    subject ||
      description ||
      type !== '' ||
      priority !== 'medium' ||
      createResult
  );

  const detailData = statusResult?.success ? statusResult.data : undefined;

  const renderTicketDetailsTable = (data: CXPulseTicketDetails, compact = false) => (
    <div className="bg-white border border-indigo-100/90 rounded-2xl shadow-[0_2px_12px_rgba(99,102,241,0.04)] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <tbody className="divide-y divide-indigo-50/90 bg-white">
            {compact ? (
              <>
                <tr>
                  <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 w-36 whitespace-nowrap">
                    Status
                  </th>
                  <td className="py-2.5 px-3.5">
                    <span
                      className={`inline-block font-semibold px-2.5 py-0.5 rounded-full border text-[11px] ${getStatusBadgeClass(
                        data.status
                      )}`}
                    >
                      {data.status || '—'}
                    </span>
                  </td>
                </tr>
                <tr>
                  <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                    Subject
                  </th>
                  <td className="py-2.5 px-3.5 font-semibold text-slate-800">{data.subject || '—'}</td>
                </tr>
                <tr>
                  <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                    Type
                  </th>
                  <td className="py-2.5 px-3.5 text-slate-800">{data.type || '—'}</td>
                </tr>
                <tr>
                  <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                    Priority
                  </th>
                  <td className="py-2.5 px-3.5">
                    <span
                      className={`inline-block font-semibold px-2.5 py-0.5 rounded-full border text-[11px] capitalize ${getPriorityBadgeClass(
                        data.priority
                      )}`}
                    >
                      {data.priority || '—'}
                    </span>
                  </td>
                </tr>
                <tr>
                  <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                    Department
                  </th>
                  <td className="py-2.5 px-3.5 text-slate-800">{data.department || '—'}</td>
                </tr>
                {data.category && (
                  <tr>
                    <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                      Category
                    </th>
                    <td className="py-2.5 px-3.5 text-slate-800">{data.category}</td>
                  </tr>
                )}
                {data.direction && (
                  <tr>
                    <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                      Direction
                    </th>
                    <td className="py-2.5 px-3.5 text-slate-800">{data.direction}</td>
                  </tr>
                )}
                {data.escalationLevel !== undefined && (
                  <tr>
                    <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                      Escalation Level
                    </th>
                    <td className="py-2.5 px-3.5 font-semibold text-amber-700">
                      Level {data.escalationLevel}
                    </td>
                  </tr>
                )}
                <tr>
                  <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                    SLA
                  </th>
                  <td className="py-2.5 px-3.5">
                    <span
                      className={`font-semibold ${
                        data.slaBreached === undefined
                          ? 'text-slate-600'
                          : data.slaBreached
                          ? 'text-rose-600'
                          : 'text-emerald-600'
                      }`}
                    >
                      {data.slaBreached === undefined
                        ? '—'
                        : data.slaBreached
                        ? 'Breached'
                        : 'On Target'}
                    </span>
                    {data.slaDueAt && (
                      <span className="text-slate-500 ml-2">
                        (Due: {formatDateTime(data.slaDueAt)})
                      </span>
                    )}
                  </td>
                </tr>
                {data.source && (
                  <tr>
                    <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                      Source
                    </th>
                    <td className="py-2.5 px-3.5 text-slate-800">{data.source}</td>
                  </tr>
                )}
                {data.externalRef && (
                  <tr>
                    <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                      External Ref
                    </th>
                    <td className="py-2.5 px-3.5 font-mono text-slate-800">{data.externalRef}</td>
                  </tr>
                )}
                {(data.customerName || data.customerPhone || data.customerEmail) && (
                  <tr>
                    <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 align-top whitespace-nowrap">
                      Customer
                    </th>
                    <td className="py-2.5 px-3.5 text-slate-800 space-y-0.5">
                      {data.customerName && <div className="font-medium">{data.customerName}</div>}
                      {data.customerPhone && (
                        <div className="font-mono text-slate-600">{data.customerPhone}</div>
                      )}
                      {data.customerEmail && (
                        <div className="text-slate-600">{data.customerEmail}</div>
                      )}
                    </td>
                  </tr>
                )}
                <tr>
                  <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                    Created
                  </th>
                  <td className="py-2.5 px-3.5 text-slate-700">{formatDateTime(data.createdAt)}</td>
                </tr>
                {data.closedAt && (
                  <tr>
                    <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                      Closed
                    </th>
                    <td className="py-2.5 px-3.5 text-slate-700">{formatDateTime(data.closedAt)}</td>
                  </tr>
                )}
                {data.description && (
                  <tr>
                    <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 align-top whitespace-nowrap">
                      Description
                    </th>
                    <td className="py-2.5 px-3.5 text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {data.description}
                    </td>
                  </tr>
                )}
                {data.resolution && (
                  <tr>
                    <th className="py-2.5 px-3.5 bg-emerald-50/70 font-semibold text-emerald-700 align-top whitespace-nowrap">
                      Resolution
                    </th>
                    <td className="py-2.5 px-3.5 bg-emerald-50/30 text-emerald-900 whitespace-pre-wrap leading-relaxed">
                      {data.resolution}
                    </td>
                  </tr>
                )}
                {data.satisfactionRating !== undefined && (
                  <tr>
                    <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                      Satisfaction
                    </th>
                    <td className="py-2.5 px-3.5 text-slate-800">
                      <span className="inline-flex items-center space-x-1 font-semibold">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                        <span>{data.satisfactionRating}/5</span>
                      </span>
                      {data.satisfactionComment && (
                        <p className="text-slate-600 mt-0.5">{data.satisfactionComment}</p>
                      )}
                    </td>
                  </tr>
                )}
              </>
            ) : (
              <>
                <tr>
                  <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 w-36 whitespace-nowrap">
                    Ticket Number
                  </th>
                  <td className="py-2.5 px-3.5">
                    <div className="flex items-center space-x-1.5">
                      <span className="font-mono font-bold text-indigo-600">
                        {data.ticketNumber || lookupTicketId}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(data.ticketNumber || lookupTicketId, 'cxp-detail-ticket')}
                        className="p-0.5 text-slate-400 hover:text-indigo-600 rounded transition-colors cursor-pointer"
                        title="Copy ticket number"
                      >
                        {copiedKey === 'cxp-detail-ticket' ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </td>
                  <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 w-36 whitespace-nowrap">
                    Status
                  </th>
                  <td className="py-2.5 px-3.5">
                    <span
                      className={`inline-block font-semibold px-2.5 py-0.5 rounded-full border text-[11px] ${getStatusBadgeClass(
                        data.status
                      )}`}
                    >
                      {data.status || '—'}
                    </span>
                  </td>
                </tr>

                {data.subject && (
                  <tr>
                    <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                      Subject
                    </th>
                    <td className="py-2.5 px-3.5 font-semibold text-slate-800" colSpan={3}>
                      {data.subject}
                    </td>
                  </tr>
                )}

                <tr>
                  <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                    Type
                  </th>
                  <td className="py-2.5 px-3.5 text-slate-800">{data.type || '—'}</td>
                  <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                    Priority
                  </th>
                  <td className="py-2.5 px-3.5">
                    <span
                      className={`inline-block font-semibold px-2.5 py-0.5 rounded-full border text-[11px] capitalize ${getPriorityBadgeClass(
                        data.priority
                      )}`}
                    >
                      {data.priority || '—'}
                    </span>
                  </td>
                </tr>

                <tr>
                  <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                    Department
                  </th>
                  <td className="py-2.5 px-3.5 text-slate-800">{data.department || '—'}</td>
                  <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                    Category
                  </th>
                  <td className="py-2.5 px-3.5 text-slate-800">{data.category || '—'}</td>
                </tr>

                {(data.direction || data.escalationLevel !== undefined) && (
                  <tr>
                    <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                      Direction
                    </th>
                    <td className="py-2.5 px-3.5 text-slate-800">{data.direction || '—'}</td>
                    <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                      Escalation Level
                    </th>
                    <td className="py-2.5 px-3.5 font-semibold text-amber-700">
                      {data.escalationLevel !== undefined ? `Level ${data.escalationLevel}` : '—'}
                    </td>
                  </tr>
                )}

                <tr>
                  <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                    SLA Status
                  </th>
                  <td className="py-2.5 px-3.5">
                    <span
                      className={`font-semibold ${
                        data.slaBreached === undefined
                          ? 'text-slate-600'
                          : data.slaBreached
                          ? 'text-rose-600'
                          : 'text-emerald-600'
                      }`}
                    >
                      {data.slaBreached === undefined
                        ? '—'
                        : data.slaBreached
                        ? 'Breached'
                        : 'On Target'}
                    </span>
                  </td>
                  <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                    SLA Due
                  </th>
                  <td className="py-2.5 px-3.5 text-slate-800">{formatDateTime(data.slaDueAt)}</td>
                </tr>

                {(data.source || data.externalRef) && (
                  <tr>
                    <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                      Source
                    </th>
                    <td className="py-2.5 px-3.5 text-slate-800">{data.source || '—'}</td>
                    <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                      External Ref
                    </th>
                    <td className="py-2.5 px-3.5 font-mono text-slate-800">
                      {data.externalRef || '—'}
                    </td>
                  </tr>
                )}

                {(data.customerName || data.customerPhone || data.customerEmail) && (
                  <tr>
                    <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                      Customer
                    </th>
                    <td className="py-2.5 px-3.5 text-slate-800">
                      {[data.customerName, data.customerPhone].filter(Boolean).join(' • ') || '—'}
                    </td>
                    <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                      Customer Email
                    </th>
                    <td className="py-2.5 px-3.5 text-slate-800">{data.customerEmail || '—'}</td>
                  </tr>
                )}

                <tr>
                  <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                    Created
                  </th>
                  <td className="py-2.5 px-3.5 text-slate-700">{formatDateTime(data.createdAt)}</td>
                  <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                    Closed
                  </th>
                  <td className="py-2.5 px-3.5 text-slate-700">{formatDateTime(data.closedAt)}</td>
                </tr>

                {data.description && (
                  <tr>
                    <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 align-top whitespace-nowrap">
                      Description
                    </th>
                    <td
                      className="py-2.5 px-3.5 text-slate-700 whitespace-pre-wrap leading-relaxed"
                      colSpan={3}
                    >
                      {data.description}
                    </td>
                  </tr>
                )}

                {data.resolution && (
                  <tr>
                    <th className="py-2.5 px-3.5 bg-emerald-50/70 font-semibold text-emerald-700 align-top whitespace-nowrap">
                      Resolution
                    </th>
                    <td
                      className="py-2.5 px-3.5 bg-emerald-50/30 text-emerald-900 whitespace-pre-wrap leading-relaxed"
                      colSpan={3}
                    >
                      {data.resolution}
                    </td>
                  </tr>
                )}

                {data.satisfactionRating !== undefined && (
                  <tr>
                    <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                      Satisfaction
                    </th>
                    <td className="py-2.5 px-3.5 text-slate-800" colSpan={3}>
                      <span className="inline-flex items-center space-x-1 font-semibold">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                        <span>{data.satisfactionRating}/5</span>
                      </span>
                      {data.satisfactionComment && (
                        <span className="text-slate-600 ml-2">— {data.satisfactionComment}</span>
                      )}
                    </td>
                  </tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="flex-1 w-full h-full bg-transparent p-2 flex flex-col space-y-2 overflow-hidden select-text animate-fade-in">
      {/* Floating Sub-Navigation Bar (matches Operations) */}
      <div className="flex items-center justify-between gap-2 soft-glass-card p-1 rounded-2xl text-[11px] font-semibold shrink-0">
        <div className="flex items-center space-x-1">
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'create'
                ? 'bg-indigo-50/90 text-indigo-700 font-bold border border-indigo-200/80 shadow-2xs'
                : 'text-slate-600 border border-transparent hover:text-slate-900 hover:bg-indigo-50/40'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Raise Ticket</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('open')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'open'
                ? 'bg-indigo-50/90 text-indigo-700 font-bold border border-indigo-200/80 shadow-2xs'
                : 'text-slate-600 border border-transparent hover:text-slate-900 hover:bg-indigo-50/40'
            }`}
          >
            <ListTodo className="w-3.5 h-3.5" />
            <span>Open Tickets</span>
            {searchedPhone && (
              <span className="ml-0.5 px-1.5 py-0.2 bg-indigo-100 text-indigo-700 rounded-full text-[10px] font-bold">
                {openTickets.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('lookup')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'lookup'
                ? 'bg-indigo-50/90 text-indigo-700 font-bold border border-indigo-200/80 shadow-2xs'
                : 'text-slate-600 border border-transparent hover:text-slate-900 hover:bg-indigo-50/40'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Track Ticket</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('portal')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'portal'
                ? 'bg-indigo-50/90 text-indigo-700 font-bold border border-indigo-200/80 shadow-2xs'
                : 'text-slate-600 border border-transparent hover:text-slate-900 hover:bg-indigo-50/40'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>CXPulse Portal</span>
          </button>
        </div>

        <div className="flex items-center space-x-2 pr-2 shrink-0">
          {activeTab === 'portal' && (
            <span className="inline-flex items-center space-x-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Live</span>
            </span>
          )}
        </div>
      </div>

      {/* Main Content Card */}
      <div className="flex-1 min-h-0 soft-glass-card rounded-2xl flex flex-col overflow-hidden">

        {/* TAB 1: Raise a Ticket (POST /api/integration/v1/tickets) */}
        {activeTab === 'create' && (
          <form onSubmit={handleCreateSubmit} noValidate className="flex-1 min-h-0 flex flex-col">
            <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3 bg-slate-50/40">
              {/* Section 1: Contact Details (always visible, pre-filled from active customer like FunnelFlow) */}
              <div className="bg-white border border-indigo-100/90 rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(99,102,241,0.04)] space-y-2.5">
                <div className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                  <UserPlus className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span>Contact Details</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Customer Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      ref={customerNameRef}
                      type="text"
                      required
                      maxLength={255}
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (formErrors.customerName) setFormErrors((p) => ({ ...p, customerName: '' }));
                      }}
                      placeholder="Customer name"
                      className={`w-full text-xs px-3 py-2 bg-white border rounded-xl text-slate-800 placeholder:text-slate-400 transition-all focus:outline-hidden ${
                        formErrors.customerName
                          ? 'border-rose-400 bg-rose-50/20 focus:ring-2 focus:ring-rose-100 focus:border-rose-400'
                          : 'border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'
                      }`}
                    />
                    {formErrors.customerName && (
                      <p className="text-[11px] text-rose-600 mt-1">{formErrors.customerName}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Phone <span className="text-rose-500">*</span>
                    </label>
                    <input
                      ref={customerPhoneRef}
                      type="text"
                      required
                      maxLength={40}
                      value={customerPhone}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value);
                        if (formErrors.customerPhone) setFormErrors((p) => ({ ...p, customerPhone: '' }));
                      }}
                      placeholder="Phone number"
                      className={`w-full text-xs px-3 py-2 bg-white border rounded-xl font-mono text-slate-800 placeholder:text-slate-400 transition-all focus:outline-hidden ${
                        formErrors.customerPhone
                          ? 'border-rose-400 bg-rose-50/20 focus:ring-2 focus:ring-rose-100 focus:border-rose-400'
                          : 'border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'
                      }`}
                    />
                    {formErrors.customerPhone && (
                      <p className="text-[11px] text-rose-600 mt-1">{formErrors.customerPhone}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Email <span className="text-rose-500">*</span>
                    </label>
                    <input
                      ref={customerEmailRef}
                      type="email"
                      required
                      maxLength={255}
                      value={customerEmail}
                      onChange={(e) => {
                        setCustomerEmail(e.target.value);
                        if (formErrors.customerEmail) setFormErrors((p) => ({ ...p, customerEmail: '' }));
                      }}
                      placeholder="Email address"
                      className={`w-full text-xs px-3 py-2 bg-white border rounded-xl text-slate-800 placeholder:text-slate-400 transition-all focus:outline-hidden ${
                        formErrors.customerEmail
                          ? 'border-rose-400 bg-rose-50/20 focus:ring-2 focus:ring-rose-100 focus:border-rose-400'
                          : 'border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'
                      }`}
                    />
                    {formErrors.customerEmail && (
                      <p className="text-[11px] text-rose-600 mt-1">{formErrors.customerEmail}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 2: Ticket Details */}
              <div className="bg-white border border-indigo-100/90 rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(99,102,241,0.04)] space-y-3">
                <div className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-purple-600">
                  <Tag className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                  <span>Ticket Details</span>
                </div>

                {/* Subject */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-slate-700">
                      Subject <span className="text-rose-500">*</span>
                    </label>
                    {subject.length > 0 && (
                      <span className="text-[10px] font-medium text-indigo-500 bg-indigo-50 px-1.5 py-0.5 rounded-full">
                        {subject.length}/255
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <Tag className="w-3.5 h-3.5 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref={subjectRef}
                      type="text"
                      required
                      maxLength={255}
                      value={subject}
                      onChange={(e) => {
                        setSubject(e.target.value);
                        if (formErrors.subject) setFormErrors((p) => ({ ...p, subject: '' }));
                      }}
                      placeholder="Subject"
                      className={`w-full text-xs pl-9 pr-3 py-2.5 bg-white border rounded-xl text-slate-800 placeholder:text-slate-400 transition-all focus:outline-hidden ${
                        formErrors.subject
                          ? 'border-rose-400 bg-rose-50/20 focus:ring-2 focus:ring-rose-100 focus:border-rose-400'
                          : 'border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'
                      }`}
                    />
                  </div>
                  {formErrors.subject && (
                    <p className="text-[11px] text-rose-600 mt-1">{formErrors.subject}</p>
                  )}
                </div>

                {/* Type + Priority Dropdowns */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Type <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        ref={typeRef}
                        required
                        value={type}
                        onChange={(e) => {
                          setType(e.target.value as CXPulseTicketType | '');
                          if (formErrors.type) setFormErrors((p) => ({ ...p, type: '' }));
                        }}
                        className={`w-full text-xs pl-3.5 pr-9 py-2.5 bg-white border rounded-xl font-medium transition-all appearance-none cursor-pointer focus:outline-hidden ${
                          type ? 'text-slate-800' : 'text-slate-400'
                        } ${
                          formErrors.type
                            ? 'border-rose-400 bg-rose-50/20 focus:ring-2 focus:ring-rose-100 focus:border-rose-400'
                            : 'border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'
                        }`}
                      >
                        <option value="" className="text-slate-400">
                          Select type
                        </option>
                        {typeOptions.map((opt) => (
                          <option key={opt} value={opt} className="text-slate-800">
                            {opt}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-indigo-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                    {formErrors.type && (
                      <p className="text-[11px] text-rose-600 mt-1">{formErrors.type}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Priority <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <span
                        className={`w-2 h-2 rounded-full absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${selectedPriorityDot}`}
                      />
                      <select
                        ref={priorityRef}
                        required
                        value={priority}
                        onChange={(e) => {
                          setPriority(e.target.value as CXPulseTicketPriority);
                          if (formErrors.priority) setFormErrors((p) => ({ ...p, priority: '' }));
                        }}
                        className={`w-full text-xs pl-8 pr-9 py-2.5 bg-white border rounded-xl text-slate-800 font-medium transition-all appearance-none cursor-pointer focus:outline-hidden ${
                          formErrors.priority
                            ? 'border-rose-400 bg-rose-50/20 focus:ring-2 focus:ring-rose-100 focus:border-rose-400'
                            : 'border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'
                        }`}
                      >
                        {priorityOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-indigo-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                    {formErrors.priority && (
                      <p className="text-[11px] text-rose-600 mt-1">{formErrors.priority}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 3: Description */}
              <div className="bg-white border border-indigo-100/90 rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(99,102,241,0.04)] space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-600">
                    <FileText className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                    <span>Description <span className="text-rose-500">*</span></span>
                  </div>
                  {description.length > 0 && (
                    <span className="text-[10px] font-medium text-sky-600 bg-sky-50 px-1.5 py-0.5 rounded-full">
                      {description.length}/2000
                    </span>
                  )}
                </div>
                <textarea
                  ref={descriptionRef}
                  rows={5}
                  required
                  maxLength={2000}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (formErrors.description) setFormErrors((p) => ({ ...p, description: '' }));
                  }}
                  placeholder="Description"
                  className={`w-full min-h-[120px] text-xs px-3.5 py-2.5 bg-white border rounded-xl text-slate-800 placeholder:text-slate-400 transition-all focus:outline-hidden resize-y leading-relaxed ${
                    formErrors.description
                      ? 'border-rose-400 bg-rose-50/20 focus:ring-2 focus:ring-rose-100 focus:border-rose-400'
                      : 'border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'
                  }`}
                />
                {formErrors.description && (
                  <p className="text-[11px] text-rose-600">{formErrors.description}</p>
                )}
              </div>

              {/* Result Banner */}
              {createResult && (
                <div
                  className={`flex items-center justify-between gap-2 text-xs font-medium px-4 py-3 rounded-2xl shadow-2xs shrink-0 ${
                    createResult.success
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/90'
                      : 'bg-rose-50 text-rose-700 border border-rose-200/90'
                  }`}
                >
                  <div className="flex items-center space-x-2 min-w-0">
                    {createResult.success ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                    <span className="select-text font-semibold truncate">{createResult.message}</span>
                  </div>
                  {createResult.success && createResult.ticketNumber && (
                    <div className="flex items-center space-x-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('lookup');
                          fetchTicketDetails(createResult.ticketNumber!);
                        }}
                        className="px-3 py-1 rounded-xl bg-white hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold transition-all cursor-pointer"
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(createResult.ticketNumber!, 'cxp-created-ticket')}
                        className="p-1.5 rounded-xl bg-white hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-all cursor-pointer"
                        title="Copy ticket number"
                      >
                        {copiedKey === 'cxp-created-ticket' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-emerald-600" />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-indigo-100/80 bg-gradient-to-r from-white via-indigo-50/20 to-purple-50/25 flex items-center justify-between shrink-0">
              <div>
                {isDirty && (
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="flex items-center space-x-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-700 px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white hover:border-indigo-200 hover:bg-indigo-50/50 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 soft-btn-primary disabled:opacity-50 text-white rounded-xl text-xs font-semibold transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                {isSubmitting ? (
                  <span>Loading...</span>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Raise Ticket</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: Open Tickets by Customer Phone (GET /api/integration/v1/tickets?customerPhone=...) */}
        {activeTab === 'open' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden relative bg-slate-50/40">
            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5">
              <div className="bg-white border border-indigo-100/90 rounded-2xl px-4 py-3 shadow-[0_2px_12px_rgba(99,102,241,0.04)] flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-xl bg-sky-50 border border-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                    <ListTodo className="w-3.5 h-3.5" />
                  </div>
                  <h3 className="text-xs font-bold text-slate-800">Customer Open Tickets</h3>
                  {searchedPhone && (
                    <span className="text-[11px] font-mono font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-2.5 py-0.5 rounded-full">
                      {searchedPhone}
                    </span>
                  )}
                </div>
                <form onSubmit={handleOpenPhoneSearch} className="flex items-center space-x-2">
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={openPhoneQuery}
                      onChange={(e) => setOpenPhoneQuery(e.target.value)}
                      placeholder="Customer phone"
                      className="pl-8 pr-3 py-1.5 bg-white border border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 rounded-xl text-xs font-mono text-slate-800 placeholder:text-slate-400 w-48 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 transition-all"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isLoadingOpenTickets}
                    className="flex items-center space-x-1.5 text-xs font-semibold text-white soft-btn-primary px-3.5 py-1.5 rounded-xl transition-all cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${isLoadingOpenTickets ? 'animate-spin' : ''}`} />
                    <span>{isLoadingOpenTickets ? 'Loading...' : 'Search'}</span>
                  </button>
                </form>
              </div>

              {!searchedPhone && !openTicketsError ? (
                <div className="bg-white border border-indigo-100/90 rounded-2xl p-6 text-center text-xs text-slate-500 shadow-[0_2px_12px_rgba(99,102,241,0.04)]">
                  Enter a customer phone number (at least 7 digits) to view open tickets.
                </div>
              ) : isLoadingOpenTickets ? (
                <div className="bg-white border border-indigo-100/90 rounded-2xl p-6 text-center text-xs text-slate-500 shadow-[0_2px_12px_rgba(99,102,241,0.04)]">
                  Loading...
                </div>
              ) : openTicketsError ? (
                <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200/90 rounded-2xl px-4 py-3 flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{openTicketsError}</span>
                </div>
              ) : openTickets.length === 0 ? (
                <div className="bg-white border border-indigo-100/90 rounded-2xl p-6 text-center text-xs text-slate-500 shadow-[0_2px_12px_rgba(99,102,241,0.04)]">
                  No open tickets found for <span className="font-mono font-semibold text-indigo-700">{searchedPhone}</span>.
                </div>
              ) : (
                <div className="bg-white border border-indigo-100/90 rounded-2xl shadow-[0_2px_12px_rgba(99,102,241,0.04)] overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-gradient-to-r from-indigo-50/60 via-slate-50/70 to-purple-50/40 border-b border-indigo-100/80 text-[11px] font-semibold text-indigo-900/60">
                          <th className="py-2.5 px-3.5 whitespace-nowrap">Ticket No.</th>
                          <th className="py-2.5 px-3.5">Subject</th>
                          <th className="py-2.5 px-3.5 whitespace-nowrap">Type</th>
                          <th className="py-2.5 px-3.5 whitespace-nowrap">Status</th>
                          <th className="py-2.5 px-3.5 whitespace-nowrap">Priority</th>
                          <th className="py-2.5 px-3.5 whitespace-nowrap">Department</th>
                          <th className="py-2.5 px-3.5 whitespace-nowrap">SLA</th>
                          <th className="py-2.5 px-3.5 whitespace-nowrap">Created</th>
                          <th className="py-2.5 px-3.5 whitespace-nowrap text-right">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-indigo-50/90 bg-white">
                        {openTickets.map((t) => {
                          const isSelected = drawerTicketNo === t.ticketNumber;
                          return (
                            <tr
                              key={t.ticketNumber}
                              onClick={() => openTicketDetailsDrawer(t.ticketNumber)}
                              className={`transition-colors cursor-pointer ${
                                isSelected ? 'bg-indigo-50/60' : 'hover:bg-indigo-50/30'
                              }`}
                            >
                              <td className="py-2.5 px-3.5 whitespace-nowrap">
                                <div className="flex items-center space-x-1.5">
                                  <span className="font-mono font-bold text-indigo-600">
                                    {t.ticketNumber}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleCopy(t.ticketNumber, `cxp-row-${t.ticketNumber}`);
                                    }}
                                    className="p-0.5 text-slate-400 hover:text-indigo-600 rounded transition-colors cursor-pointer"
                                    title="Copy ticket number"
                                  >
                                    {copiedKey === `cxp-row-${t.ticketNumber}` ? (
                                      <Check className="w-3 h-3 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                  </button>
                                </div>
                              </td>
                              <td className="py-2.5 px-3.5 text-slate-800 font-medium max-w-[280px] truncate">
                                {t.subject || '—'}
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap text-slate-600">
                                {t.type || '—'}
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap">
                                <span
                                  className={`inline-block font-semibold px-2.5 py-0.5 rounded-full border text-[11px] ${getStatusBadgeClass(
                                    t.status
                                  )}`}
                                >
                                  {t.status || '—'}
                                </span>
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap">
                                <span
                                  className={`inline-block font-semibold px-2.5 py-0.5 rounded-full border text-[11px] capitalize ${getPriorityBadgeClass(
                                    t.priority
                                  )}`}
                                >
                                  {t.priority || '—'}
                                </span>
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap text-slate-700">
                                {t.department || '—'}
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap">
                                <span
                                  className={`font-semibold ${
                                    t.slaBreached === undefined
                                      ? 'text-slate-500'
                                      : t.slaBreached
                                      ? 'text-rose-600'
                                      : 'text-emerald-600'
                                  }`}
                                >
                                  {t.slaBreached === undefined
                                    ? '—'
                                    : t.slaBreached
                                    ? 'Breached'
                                    : 'On Target'}
                                </span>
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap text-slate-500">
                                {formatDateTime(t.createdAt)}
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap text-right">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openTicketDetailsDrawer(t.ticketNumber);
                                  }}
                                  className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-xl border border-indigo-200/80 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold transition-colors cursor-pointer"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>View</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Slide-Over Ticket Details Drawer */}
            {drawerTicketNo && (
              <div className="fixed inset-0 z-50 flex justify-end">
                <div
                  className="fixed inset-0 bg-slate-900/30 backdrop-blur-[2px]"
                  onClick={() => setDrawerTicketNo(null)}
                />
                <div className="relative w-full max-w-lg h-full bg-white shadow-[0_20px_50px_rgba(79,70,229,0.16)] border-l border-indigo-100/90 flex flex-col animate-fade-in">
                  <div className="px-4 py-3 border-b border-indigo-100/80 bg-gradient-to-r from-indigo-50/90 via-purple-50/35 to-sky-50/75 flex items-center justify-between shrink-0">
                    <div className="flex items-center space-x-2 min-w-0">
                      <span className="text-xs font-bold text-slate-800">Ticket Details</span>
                      <span className="font-mono text-xs font-bold text-indigo-600 bg-white/80 border border-indigo-100 px-2 py-0.5 rounded-full truncate">
                        {drawerTicketNo}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(drawerTicketNo, 'cxp-drawer-ticket')}
                        className="p-1 text-slate-400 hover:text-indigo-600 rounded-lg transition-colors cursor-pointer"
                        title="Copy ticket number"
                      >
                        {copiedKey === 'cxp-drawer-ticket' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDrawerTicketNo(null)}
                      className="w-8 h-8 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-100 text-slate-500 hover:text-indigo-700 flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
                      title="Close"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto p-4 bg-slate-50/40">
                    {isLoadingDrawer ? (
                      <div className="bg-white border border-indigo-100/90 rounded-2xl p-6 text-center text-xs text-slate-500">
                        Loading...
                      </div>
                    ) : drawerResult?.success && drawerResult.data ? (
                      renderTicketDetailsTable(drawerResult.data, true)
                    ) : (
                      <div className="text-xs text-rose-700 font-medium flex items-center space-x-2 bg-rose-50 border border-rose-200/90 rounded-2xl p-3.5">
                        <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                        <span>{drawerResult?.message || 'Unable to load ticket details.'}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Track Ticket (GET /tickets/{ticketNumber}/details + GET /tickets/{ticketNumber}) */}
        {activeTab === 'lookup' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5 bg-slate-50/40">
            <form
              onSubmit={handleStatusLookup}
              className="bg-white border border-indigo-100/90 rounded-2xl p-4 shadow-[0_2px_12px_rgba(99,102,241,0.04)] space-y-3"
            >
              <div className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-purple-600">
                <Search className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                <span>Track Ticket</span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
                <div className="flex-1 max-w-md" ref={lookupDropdownRef}>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Ticket Number <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Tag className="w-3.5 h-3.5 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={lookupTicketId}
                      onFocus={() => openTickets.length > 0 && setIsLookupDropdownOpen(true)}
                      onChange={(e) => {
                        setLookupTicketId(e.target.value);
                        if (openTickets.length > 0) setIsLookupDropdownOpen(true);
                        if (lookupError) setLookupError(null);
                      }}
                      placeholder={openTickets.length > 0 ? 'Select or type ticket number' : 'Ticket number'}
                      className={`w-full text-xs pl-9 ${openTickets.length > 0 ? 'pr-8' : 'pr-3'} py-2.5 bg-white border rounded-xl font-mono text-slate-800 placeholder:text-slate-400 transition-all focus:outline-hidden ${
                        lookupError
                          ? 'border-amber-400 bg-amber-50/20 focus:ring-2 focus:ring-amber-200'
                          : 'border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'
                      }`}
                    />
                    {openTickets.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setIsLookupDropdownOpen((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-indigo-400 hover:text-indigo-600 cursor-pointer"
                        title="Select from open tickets"
                      >
                        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isLookupDropdownOpen ? 'rotate-180' : ''}`} />
                      </button>
                    )}

                    {isLookupDropdownOpen && openTickets.length > 0 && (() => {
                      const q = lookupTicketId.trim().toLowerCase();
                      const isExactExisting = openTickets.some((t) => t.ticketNumber.toLowerCase() === q);
                      const filtered = !q || isExactExisting
                        ? openTickets
                        : openTickets.filter(
                            (t) =>
                              t.ticketNumber.toLowerCase().includes(q) ||
                              (t.subject || '').toLowerCase().includes(q)
                          );
                      if (filtered.length === 0) return null;
                      return (
                        <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-indigo-100/90 rounded-xl shadow-[0_12px_32px_rgba(79,70,229,0.14)] z-30 max-h-60 overflow-y-auto divide-y divide-indigo-50/80">
                          {filtered.map((t) => (
                            <button
                              key={t.ticketNumber}
                              type="button"
                              onClick={() => {
                                setLookupTicketId(t.ticketNumber);
                                setIsLookupDropdownOpen(false);
                                fetchTicketDetails(t.ticketNumber);
                              }}
                              className="w-full text-left px-3.5 py-2.5 hover:bg-indigo-50/60 transition-colors cursor-pointer flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="font-mono font-bold text-indigo-600 text-xs">
                                  {t.ticketNumber}
                                </div>
                                {t.subject && (
                                  <div className="text-[10px] text-slate-500 truncate mt-0.5">
                                    {t.subject}
                                  </div>
                                )}
                              </div>
                              <span
                                className={`shrink-0 font-semibold px-2 py-0.5 rounded-full border text-[10px] ${getStatusBadgeClass(
                                  t.status
                                )}`}
                              >
                                {t.status || 'Open'}
                              </span>
                            </button>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isFetchingStatus}
                  className="px-4 py-2.5 soft-btn-primary disabled:opacity-50 text-white rounded-xl text-xs font-semibold transition-all flex items-center justify-center space-x-1.5 cursor-pointer shrink-0"
                >
                  {isFetchingStatus ? (
                    <span>Loading...</span>
                  ) : (
                    <>
                      <Search className="w-3.5 h-3.5" />
                      <span>Search</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {isFetchingStatus ? (
              <div className="bg-white border border-indigo-100/90 rounded-2xl p-6 text-center text-xs text-slate-500 shadow-[0_2px_12px_rgba(99,102,241,0.04)]">
                Loading...
              </div>
            ) : statusResult ? (
              detailData ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-xs font-bold text-slate-800">Ticket Details</h3>
                    <button
                      type="button"
                      onClick={() => setStatusResult(null)}
                      className="text-xs font-semibold text-slate-500 hover:text-indigo-700 px-2.5 py-1 rounded-xl hover:bg-indigo-50 transition-colors cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                  {renderTicketDetailsTable(detailData, false)}
                </div>
              ) : (
                <div className="text-xs text-rose-700 font-medium flex items-center space-x-2 bg-rose-50 border border-rose-200/90 rounded-2xl p-3.5">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{statusResult.message}</span>
                </div>
              )
            ) : (
              <div className="bg-white border border-indigo-100/90 rounded-2xl p-6 text-center text-xs text-slate-400 shadow-[0_2px_12px_rgba(99,102,241,0.04)]">
                Search any open or closed ticket by ticket number to view full details.
              </div>
            )}
          </div>
        )}

        {/* TAB 4: CXPulse Portal Iframe */}
        <div className={`flex-1 min-h-0 flex flex-col ${activeTab === 'portal' ? '' : 'hidden'}`}>
          <iframe
            src={iframeUrl}
            title="CXPulse"
            className="w-full h-full flex-1 border-0"
          />
        </div>
      </div>
    </div>
  );
};
