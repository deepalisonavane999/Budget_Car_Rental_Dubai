import React, { useState, useEffect, useCallback } from 'react';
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
  ChevronDown,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  apiService,
  CXPulseTicketType,
  CXPulseTicketPriority,
  CXPulseTicketSummary,
} from '../services/apiService';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const generateExternalRef = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `GEN-${y}${m}${d}-${rand}`;
};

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
  const { customer } = useWorkspace();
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

  // Active tab: 'create' | 'status' | 'portal' (2 APIs from AGMC Interface - CXPulseV2 + Portal)
  const [activeTab, setActiveTab] = useState<'create' | 'status' | 'portal'>('create');

  // Create Ticket Form State (exact CXPulse V2 request body parameters)
  const [subject, setSubject] = useState('');
  const [type, setType] = useState<CXPulseTicketType>('Complaint');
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

  // Ticket Status Lookup State (GET /tickets/{ticketNumber})
  const [lookupTicketId, setLookupTicketId] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [isFetchingStatus, setIsFetchingStatus] = useState(false);
  const [statusResult, setStatusResult] = useState<{
    success: boolean;
    message?: string;
    data?: CXPulseTicketSummary;
  } | null>(null);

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

  // Sync active customer profile fields
  useEffect(() => {
    setCustomerName(sanitizeCustomerValue(customer.name));
    setCustomerEmail(sanitizeCustomerValue(customer.email));
    setCustomerPhone(sanitizeCustomerValue(customer.mobile));
  }, [customer.name, customer.email, customer.mobile]);

  useEffect(() => {
    if (urlExternalRef) {
      setExternalRef(urlExternalRef);
    }
  }, [urlExternalRef]);

  // Fetch Ticket Status (GET /api/integration/v1/tickets/{ticketNumber})
  const fetchTicketStatus = useCallback(async (ticketNumber: string) => {
    const cleanId = ticketNumber.trim();
    if (!cleanId) {
      setLookupError('Please fill out this field.');
      return;
    }

    setLookupTicketId(cleanId);
    setLookupError(null);
    setIsFetchingStatus(true);
    setStatusResult(null);

    const res = await apiService.getCXPulseTicketStatus(cleanId);
    setIsFetchingStatus(false);

    if (res.success && res.data) {
      setStatusResult({
        success: true,
        data: res.data,
      });
    } else {
      setStatusResult({
        success: false,
        message: res.error || `Could not find ticket ${cleanId}`,
      });
    }
  }, []);

  // Handle Create Ticket Submission (POST /api/integration/v1/tickets)
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { [key: string]: string } = {};

    const cleanSubject = subject.replace(/[\r\n]+/g, ' ').trim();
    const cleanEmail = customerEmail.trim();

    if (!cleanSubject) {
      errors.subject = 'Subject is required.';
    } else if (cleanSubject.length > 255) {
      errors.subject = 'Maximum 255 characters.';
    }

    if (cleanEmail && !EMAIL_REGEX.test(cleanEmail)) {
      errors.customerEmail = 'Enter a valid email address.';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});
    setIsSubmitting(true);
    setCreateResult(null);

    const res = await apiService.createCXPulseTicket({
      subject: cleanSubject,
      company: 'BRAC',
      type,
      priority,
      description: description.trim() || undefined,
      customerName: customerName.trim() || undefined,
      customerEmail: cleanEmail || undefined,
      customerPhone: customerPhone.trim() || undefined,
      externalRef: externalRef.trim() || undefined,
    });

    setIsSubmitting(false);

    if (res.success && res.data) {
      const tNum = res.data.ticketNumber || '';
      setCreateResult({
        success: true,
        message: tNum ? `Ticket ${tNum}` : 'Ticket created',
        ticketNumber: tNum,
        data: res.data,
      });
      if (tNum) {
        setLookupTicketId(tNum);
      }
      // Prepare a fresh externalRef for any subsequent ticket unless pinned by URL param
      if (!urlExternalRef) {
        setExternalRef(generateExternalRef());
      }
    } else {
      setCreateResult({
        success: false,
        message: res.error || 'Failed to create ticket in CXPulse.',
        data: res.data,
      });
    }
  };

  const handleStatusLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetchTicketStatus(lookupTicketId);
  };

  const handleResetForm = () => {
    setSubject('');
    setType('Complaint');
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
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'high':
        return 'bg-orange-50 text-orange-700 border-orange-200';
      case 'medium':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'low':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusBadgeClass = (status?: string) => {
    switch (status?.toLowerCase()) {
      case 'closed':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'new':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'reopened':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
  };

  const isDirty = Boolean(
    subject ||
      description ||
      type !== 'Complaint' ||
      priority !== 'medium' ||
      createResult
  );

  const statusData = statusResult?.success ? statusResult.data : undefined;

  return (
    <div className="flex-1 w-full h-full bg-[#f4f6f9] p-3 flex flex-col overflow-hidden select-text">
      <div className="flex-1 min-h-0 bg-white border border-slate-200/90 rounded-xl shadow-xs flex flex-col overflow-hidden animate-fade-in">
        {/* Top Tab Header Bar */}
        <div className="px-4 h-12 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between gap-2 shrink-0">
          <div className="inline-flex bg-slate-200/70 p-0.5 rounded-lg space-x-0.5">
            <button
              type="button"
              onClick={() => setActiveTab('create')}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'create'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create Ticket</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('status')}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'status'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Ticket Status</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('portal')}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'portal'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>CXPulse Portal</span>
            </button>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            {activeTab === 'portal' && (
              <span className="inline-flex items-center space-x-1.5 text-[11px] font-medium text-slate-500">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Live</span>
              </span>
            )}
          </div>
        </div>

        {/* TAB 1: Create Ticket */}
        {activeTab === 'create' && (
          <form onSubmit={handleCreateSubmit} noValidate className="flex-1 min-h-0 flex flex-col">
            <div className="flex-1 min-h-0 overflow-y-auto p-5 flex flex-col space-y-4">
              {/* Subject */}
              <div className="shrink-0">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-slate-700">
                    Subject <span className="text-rose-500">*</span>
                  </label>
                  {subject.length > 0 && (
                    <span className="text-[10px] text-slate-400">{subject.length}/255</span>
                  )}
                </div>
                <div className="relative">
                  <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    maxLength={255}
                    value={subject}
                    onChange={(e) => {
                      setSubject(e.target.value);
                      if (formErrors.subject) setFormErrors((p) => ({ ...p, subject: '' }));
                    }}
                    placeholder="Subject"
                    className={`w-full text-xs pl-9 pr-3 py-2.5 bg-white border rounded-lg transition-all focus:outline-hidden ${
                      formErrors.subject
                        ? 'border-amber-400 bg-amber-50/20 focus:ring-2 focus:ring-amber-200'
                        : 'border-slate-200 hover:border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100'
                    }`}
                  />
                </div>
                {formErrors.subject && (
                  <p className="text-[11px] text-rose-600 mt-1">{formErrors.subject}</p>
                )}
              </div>

              {/* Type + Priority Dropdowns */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 shrink-0">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Type
                  </label>
                  <div className="relative">
                    <select
                      value={type}
                      onChange={(e) => setType(e.target.value as CXPulseTicketType)}
                      className="w-full text-xs pl-3 pr-9 py-2.5 bg-white border border-slate-200 hover:border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-lg text-slate-800 font-medium transition-all appearance-none cursor-pointer focus:outline-hidden"
                    >
                      {typeOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Priority
                  </label>
                  <div className="relative">
                    <span
                      className={`w-2 h-2 rounded-full absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${selectedPriorityDot}`}
                    />
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as CXPulseTicketPriority)}
                      className="w-full text-xs pl-7 pr-9 py-2.5 bg-white border border-slate-200 hover:border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-lg text-slate-800 font-medium transition-all appearance-none cursor-pointer focus:outline-hidden"
                    >
                      {priorityOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="flex-1 flex flex-col min-h-[160px]">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-slate-700">Description</label>
                  {description.length > 0 && (
                    <span className="text-[10px] text-slate-400">{description.length}/2000</span>
                  )}
                </div>
                <div className="relative flex-1 flex flex-col">
                  <FileText className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  <textarea
                    maxLength={2000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Description"
                    className="w-full flex-1 min-h-[140px] text-xs pl-9 pr-3 py-2.5 bg-white border border-slate-200 hover:border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-lg transition-all focus:outline-hidden resize-none leading-relaxed"
                  />
                </div>
              </div>

              {/* Result Banner */}
              {createResult && (
                <div
                  className={`flex items-center justify-between gap-2 text-xs font-medium px-3.5 py-2.5 rounded-lg shrink-0 ${
                    createResult.success
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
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
                          setActiveTab('status');
                          fetchTicketStatus(createResult.ticketNumber!);
                        }}
                        className="px-2.5 py-1 rounded-md bg-white hover:bg-emerald-100 text-emerald-700 border border-emerald-300 text-xs font-semibold transition-all cursor-pointer"
                      >
                        Check Status
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(createResult.ticketNumber!, 'created-ticket')}
                        className="p-1.5 rounded-md bg-white hover:bg-emerald-100 text-emerald-700 border border-emerald-300 transition-all cursor-pointer"
                        title="Copy ticket number"
                      >
                        {copiedKey === 'created-ticket' ? (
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
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between shrink-0">
              <div>
                {isDirty && (
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="flex items-center space-x-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition-all shadow-xs flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                {isSubmitting ? (
                  <span>Loading...</span>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Create Ticket</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: Ticket Status (GET /api/integration/v1/tickets/{ticketNumber}) */}
        {activeTab === 'status' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
            <form
              onSubmit={handleStatusLookup}
              className="flex flex-col sm:flex-row sm:items-end gap-2.5 pb-4 border-b border-slate-100"
            >
              <div className="flex-1 max-w-md">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Ticket Number <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={lookupTicketId}
                    onChange={(e) => {
                      setLookupTicketId(e.target.value);
                      if (lookupError) setLookupError(null);
                    }}
                    placeholder="Ticket number"
                    className={`w-full text-xs pl-9 pr-3 py-2 bg-white border rounded-lg font-mono transition-all focus:outline-hidden ${
                      lookupError
                        ? 'border-amber-400 bg-amber-50/20 focus:ring-2 focus:ring-amber-200'
                        : 'border-slate-200 hover:border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100'
                    }`}
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={isFetchingStatus}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition-all shadow-xs flex items-center justify-center space-x-1.5 cursor-pointer shrink-0 h-[34px]"
              >
                {isFetchingStatus ? (
                  <span>Loading...</span>
                ) : (
                  <>
                    <Search className="w-3.5 h-3.5" />
                    <span>Check Status</span>
                  </>
                )}
              </button>
            </form>

            {isFetchingStatus ? (
              <p className="text-xs text-slate-500">Loading...</p>
            ) : statusResult ? (
              statusData ? (
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                          <th className="py-2.5 px-3.5 whitespace-nowrap">Ticket #</th>
                          <th className="py-2.5 px-3.5 whitespace-nowrap">Status</th>
                          <th className="py-2.5 px-3.5 whitespace-nowrap">Priority</th>
                          <th className="py-2.5 px-3.5 whitespace-nowrap">Department</th>
                          <th className="py-2.5 px-3.5 whitespace-nowrap">SLA</th>
                          <th className="py-2.5 px-3.5 whitespace-nowrap">SLA Due</th>
                          <th className="py-2.5 px-3.5 whitespace-nowrap">Created</th>
                          <th className="py-2.5 px-3.5 whitespace-nowrap">Closed</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white">
                        <tr>
                          <td className="py-3 px-3.5 whitespace-nowrap">
                            <div className="flex items-center space-x-1.5">
                              <span className="font-mono font-bold text-blue-700">
                                {statusData.ticketNumber || lookupTicketId}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(statusData.ticketNumber || lookupTicketId, 'status-ticket')
                                }
                                className="p-0.5 text-slate-400 hover:text-blue-600 rounded transition-colors cursor-pointer"
                                title="Copy ticket number"
                              >
                                {copiedKey === 'status-ticket' ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          </td>
                          <td className="py-3 px-3.5 whitespace-nowrap">
                            <span
                              className={`inline-block font-semibold px-2 py-0.5 rounded border text-[11px] ${getStatusBadgeClass(
                                statusData.status
                              )}`}
                            >
                              {statusData.status || '—'}
                            </span>
                          </td>
                          <td className="py-3 px-3.5 whitespace-nowrap">
                            <span
                              className={`inline-block font-semibold px-2 py-0.5 rounded border text-[11px] capitalize ${getPriorityBadgeClass(
                                statusData.priority
                              )}`}
                            >
                              {statusData.priority || '—'}
                            </span>
                          </td>
                          <td className="py-3 px-3.5 whitespace-nowrap text-slate-800">
                            {statusData.department || '—'}
                          </td>
                          <td className="py-3 px-3.5 whitespace-nowrap">
                            <span
                              className={`font-semibold ${
                                statusData.slaBreached === undefined
                                  ? 'text-slate-500'
                                  : statusData.slaBreached
                                  ? 'text-rose-600'
                                  : 'text-emerald-600'
                              }`}
                            >
                              {statusData.slaBreached === undefined
                                ? '—'
                                : statusData.slaBreached
                                ? 'Breached'
                                : 'On Target'}
                            </span>
                          </td>
                          <td className="py-3 px-3.5 whitespace-nowrap text-slate-600">
                            {formatDateTime(statusData.slaDueAt)}
                          </td>
                          <td className="py-3 px-3.5 whitespace-nowrap text-slate-600">
                            {formatDateTime(statusData.createdAt)}
                          </td>
                          <td className="py-3 px-3.5 whitespace-nowrap text-slate-600">
                            {formatDateTime(statusData.closedAt)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-rose-600 font-medium flex items-center space-x-2 bg-rose-50 border border-rose-200 rounded-lg p-3">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{statusResult.message}</span>
                </div>
              )
            ) : (
              <p className="text-xs text-slate-400">
                Enter a ticket number to check its current status.
              </p>
            )}
          </div>
        )}

        {/* TAB 3: CXPulse Portal Iframe */}
        <div className={`flex-1 min-h-0 flex flex-col ${activeTab === 'portal' ? '' : 'hidden'}`}>
          <iframe
            src={iframeUrl}
            title="CX Pulse"
            className="w-full h-full flex-1 border-0"
          />
        </div>
      </div>
    </div>
  );
};
