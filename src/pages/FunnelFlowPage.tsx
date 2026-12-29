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
  ListTodo,
  Phone,
  ArrowRight,
  Clock,
  ChevronDown,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  apiService,
  FunnelFlowLead,
  FunnelFlowNewUsed,
  FunnelFlowCreateLeadResponse,
} from '../services/apiService';
import { generateTimestampId } from '../utils/idGenerator';
import { validatePhoneNumber } from '../utils/phoneValidation';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REF_ID_REGEX = /^[A-Za-z0-9_-]+$/;

const generateReferenceId = (): string => generateTimestampId('GEN');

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

export const FunnelFlowPage: React.FC = () => {
  const { customer, customerMode, locations, fetchLocations } = useWorkspace();
  const [searchParams] = useSearchParams();

  const urlRefId = (
    searchParams.get('referenceId') ||
    searchParams.get('externalRef') ||
    searchParams.get('interactionId') ||
    searchParams.get('conversationId') ||
    ''
  )
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, '')
    .slice(0, 128);

  // 4 Tabs covering all FunnelFlow Lead API endpoints + FunnelFlow Portal
  const [activeTab, setActiveTab] = useState<'create' | 'open' | 'lookup' | 'portal'>('create');

  // 1. Create Lead Form State (POST /api/integrations/leads)
  const [referenceId, setReferenceId] = useState(() => urlRefId || generateReferenceId());
  const [company, setCompany] = useState('BRAC');
  const [department, setDepartment] = useState('CRM');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [source, setSource] = useState('Genesys');
  const [model, setModel] = useState('');
  const [newUsed, setNewUsed] = useState<FunnelFlowNewUsed | ''>('');
  const [branch, setBranch] = useState('');
  const [dealValue, setDealValue] = useState('');
  const [remarks, setRemarks] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [createResult, setCreateResult] = useState<{
    success: boolean;
    message: string;
    data?: FunnelFlowCreateLeadResponse;
  } | null>(null);

  // 2. Open Leads by Customer Phone (GET /api/integrations/leads?phone=...)
  const [openPhoneQuery, setOpenPhoneQuery] = useState('');
  const [searchedPhone, setSearchedPhone] = useState('');
  const [openLeads, setOpenLeads] = useState<FunnelFlowLead[]>([]);
  const [isLoadingOpenLeads, setIsLoadingOpenLeads] = useState(false);
  const [openLeadsError, setOpenLeadsError] = useState<string | null>(null);

  // Slide-over Drawer for Lead Details (GET /api/integrations/leads/by-id/{leadId})
  const [drawerLeadId, setDrawerLeadId] = useState<string | null>(null);
  const [isLoadingDrawer, setIsLoadingDrawer] = useState(false);
  const [drawerResult, setDrawerResult] = useState<{
    success: boolean;
    message?: string;
    data?: FunnelFlowLead;
  } | null>(null);

  // 3 & 3b. Track Lead State (by FunnelFlow id OR by referenceId)
  const [lookupMode, setLookupMode] = useState<'id' | 'referenceId'>('id');
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [isFetchingLead, setIsFetchingLead] = useState(false);
  const [leadResult, setLeadResult] = useState<{
    success: boolean;
    message?: string;
    data?: FunnelFlowLead;
  } | null>(null);
  const [isLeadDropdownOpen, setIsLeadDropdownOpen] = useState(false);
  const leadDropdownRef = useRef<HTMLDivElement>(null);
  const [isBranchDropdownOpen, setIsBranchDropdownOpen] = useState(false);
  const branchDropdownRef = useRef<HTMLDivElement>(null);
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
  const modelDropdownRef = useRef<HTMLDivElement>(null);
  const [availableModels, setAvailableModels] = useState<string[]>([]);

  // Field refs for smooth focus on validation failure
  const firstNameRef = useRef<HTMLInputElement>(null);
  const lastNameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const branchBtnRef = useRef<HTMLButtonElement>(null);
  const modelInputRef = useRef<HTMLInputElement>(null);
  const newUsedRef = useRef<HTMLSelectElement>(null);
  const dealValueRef = useRef<HTMLInputElement>(null);
  const remarksRef = useRef<HTMLTextAreaElement>(null);

  const uniqueBranches = React.useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const loc of locations) {
      const name = (loc.name || '').trim();
      if (name && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        list.push(name);
      }
    }
    return list;
  }, [locations]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (leadDropdownRef.current && !leadDropdownRef.current.contains(e.target as Node)) {
        setIsLeadDropdownOpen(false);
      }
      if (branchDropdownRef.current && !branchDropdownRef.current.contains(e.target as Node)) {
        setIsBranchDropdownOpen(false);
      }
      if (modelDropdownRef.current && !modelDropdownRef.current.contains(e.target as Node)) {
        setIsModelDropdownOpen(false);
      }
    };
    if (isLeadDropdownOpen || isBranchDropdownOpen || isModelDropdownOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isLeadDropdownOpen, isBranchDropdownOpen, isModelDropdownOpen]);

  // Load live Speed vehicle models for the Model select-or-type dropdown
  useEffect(() => {
    let active = true;
    apiService
      .getMakeAndModel(1, 500)
      .then((res) => {
        if (!active || !res.success || !res.result?.items) return;
        const seen = new Set<string>();
        const list: string[] = [];
        for (const item of res.result.items) {
          const label = [item.makes?.name, item.name].filter(Boolean).join(' ').trim();
          if (label && !seen.has(label.toLowerCase())) {
            seen.add(label.toLowerCase());
            list.push(label);
          }
        }
        list.sort((a, b) => a.localeCompare(b));
        setAvailableModels(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Copy feedback state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (text: string, key?: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key || text);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const iframeSrc = 'https://funnelflow.agmcgroup.ae/dashboard';

  // Ensure live Speed locations are loaded for the Branch dropdown
  useEffect(() => {
    if (locations.length === 0) {
      fetchLocations();
    }
  }, [locations.length, fetchLocations]);

  // Sync active customer profile fields & clear stale cross-customer state when caller switches
  const customerIdentityKey = `${customerMode}|${customer.id}|${customer.mobile}|${customer.email}`;
  const prevCustomerKeyRef = useRef<string>(customerIdentityKey);

  useEffect(() => {
    const cleanFirst = sanitizeCustomerValue(customer.firstName);
    const cleanLast = sanitizeCustomerValue(customer.lastName);
    if (cleanFirst || cleanLast) {
      setFirstName(cleanFirst);
      setLastName(cleanLast);
    } else {
      const fullName = sanitizeCustomerValue(customer.name);
      const parts = fullName.split(/\s+/).filter(Boolean);
      setFirstName(parts[0] || '');
      setLastName(parts.slice(1).join(' '));
    }
    setEmail(sanitizeCustomerValue(customer.email));
    const cleanPhone = sanitizeCustomerValue(customer.mobile);
    setPhone(cleanPhone);
    setOpenPhoneQuery(cleanPhone);
    setBranch(sanitizeCustomerValue(customer.locationName));

    if (prevCustomerKeyRef.current !== customerIdentityKey) {
      prevCustomerKeyRef.current = customerIdentityKey;
      setModel('');
      setNewUsed('');
      setDealValue('');
      setRemarks('');
      setFormErrors({});
      setCreateResult(null);
      setLookupQuery('');
      setLookupError(null);
      setLeadResult(null);
      setIsLeadDropdownOpen(false);
      setDrawerLeadId(null);
      setDrawerResult(null);
      setReferenceId(urlRefId || generateReferenceId());
    }
  }, [
    customerIdentityKey,
    customer.firstName,
    customer.lastName,
    customer.name,
    customer.email,
    customer.mobile,
    customer.locationName,
    urlRefId,
  ]);

  useEffect(() => {
    if (urlRefId) {
      setReferenceId(urlRefId);
    }
  }, [urlRefId]);

  const activeCustomerPhone = sanitizeCustomerValue(customer.mobile);
  const hasLookupPhone = activeCustomerPhone.replace(/\D/g, '').length >= 9;

  // Fetch open leads by phone
  const fetchOpenLeads = useCallback(async (phoneVal: string) => {
    const cleanPhone = phoneVal.trim();
    if (cleanPhone.replace(/\D/g, '').length < 9) {
      setOpenLeads([]);
      setOpenLeadsError('Phone number must contain at least 9 digits.');
      return;
    }

    setSearchedPhone(cleanPhone);
    setIsLoadingOpenLeads(true);
    setOpenLeadsError(null);
    const res = await apiService.getFunnelFlowOpenLeadsByPhone(cleanPhone);
    setIsLoadingOpenLeads(false);

    if (res.success) {
      setOpenLeads(res.data || []);
    } else {
      setOpenLeads([]);
      setOpenLeadsError(res.error || 'Failed to load open leads');
    }
  }, []);

  useEffect(() => {
    if (hasLookupPhone) {
      fetchOpenLeads(activeCustomerPhone);
    } else {
      setSearchedPhone('');
      setOpenLeads([]);
      setOpenLeadsError(null);
    }
  }, [activeCustomerPhone, hasLookupPhone, fetchOpenLeads]);

  // Fetch lead details into Track Lead tab
  const fetchLeadDetails = useCallback(async (query: string, mode: 'id' | 'referenceId') => {
    const cleanVal = query.trim();
    if (!cleanVal) {
      setLookupError('Please fill out this field.');
      return;
    }

    setLookupMode(mode);
    setLookupQuery(cleanVal);
    setLookupError(null);
    setIsFetchingLead(true);
    setLeadResult(null);

    const res =
      mode === 'id'
        ? await apiService.getFunnelFlowLeadById(cleanVal)
        : await apiService.getFunnelFlowLeadByReferenceId(cleanVal);

    setIsFetchingLead(false);

    if (res.success && res.data) {
      setLeadResult({ success: true, data: res.data });
    } else {
      setLeadResult({
        success: false,
        message: res.error || `No lead found for ${cleanVal}`,
      });
    }
  }, []);

  // Open slide-over drawer with full lead details
  const openLeadDetailsDrawer = useCallback(async (leadId: string) => {
    const cleanId = leadId.trim();
    if (!cleanId) return;

    setDrawerLeadId(cleanId);
    setIsLoadingDrawer(true);
    setDrawerResult(null);

    const res = await apiService.getFunnelFlowLeadById(cleanId);
    setIsLoadingDrawer(false);

    if (res.success && res.data) {
      setDrawerResult({ success: true, data: res.data });
    } else {
      setDrawerResult({
        success: false,
        message: res.error || `Unable to load lead ${cleanId}`,
      });
    }
  }, []);

  // Handle Create Lead Submission
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { [key: string]: string } = {};
    let firstInvalidEl: HTMLElement | null = null;
    const setErr = (key: string, msg: string, el: HTMLElement | null) => {
      errors[key] = msg;
      if (!firstInvalidEl && el) firstInvalidEl = el;
    };

    const cleanRef = referenceId.trim();
    const cleanCompany = company.trim();
    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    const cleanEmail = email.trim();
    const cleanBranch = branch.trim();
    const cleanModel = model.trim();
    const cleanRemarks = remarks.trim();

    if (!cleanRef) {
      errors.referenceId = 'Reference ID is required.';
    } else if (cleanRef.length > 128) {
      errors.referenceId = 'Maximum 128 characters.';
    } else if (!REF_ID_REGEX.test(cleanRef)) {
      errors.referenceId = 'Only letters, digits, dashes, and underscores allowed.';
    }

    if (!cleanCompany) {
      errors.company = 'Company is required.';
    }

    if (!cleanFirst) {
      setErr('firstName', 'First name is required.', firstNameRef.current);
    }

    if (!cleanLast) {
      setErr('lastName', 'Last name is required.', lastNameRef.current);
    }

    const phoneError = validatePhoneNumber(phone, {
      required: true,
      requiredMessage: 'Phone number is required.',
    });
    if (phoneError) {
      setErr('phone', phoneError, phoneRef.current);
    }

    if (!cleanEmail) {
      setErr('email', 'Email address is required.', emailRef.current);
    } else if (!EMAIL_REGEX.test(cleanEmail)) {
      setErr('email', 'Please enter a valid email address.', emailRef.current);
    }

    if (!cleanBranch) {
      setErr('branch', 'Please select a branch.', branchBtnRef.current);
    }

    if (!cleanModel) {
      setErr('model', 'Please select or enter a vehicle model.', modelInputRef.current);
    }

    if (!newUsed) {
      setErr('newUsed', 'Please select New or Used.', newUsedRef.current);
    }

    if (!dealValue.trim()) {
      setErr('dealValue', 'Deal value is required.', dealValueRef.current);
    } else if (Number.isNaN(Number(dealValue)) || Number(dealValue) <= 0) {
      setErr('dealValue', 'Please enter a valid deal value greater than 0.', dealValueRef.current);
    }

    if (!cleanRemarks) {
      setErr('remarks', 'Remarks are required.', remarksRef.current);
    } else if (cleanRemarks.length > 2000) {
      setErr('remarks', 'Maximum 2000 characters.', remarksRef.current);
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

    const res = await apiService.createFunnelFlowLead({
      referenceId: cleanRef,
      company: cleanCompany,
      department: department.trim() || undefined,
      firstName: cleanFirst,
      lastName: cleanLast,
      email: cleanEmail,
      phone: phone.trim(),
      source: source.trim() || undefined,
      model: cleanModel,
      newUsed,
      branch: cleanBranch,
      remarks: cleanRemarks,
      dealValue: Number(dealValue),
    });

    setIsSubmitting(false);

    if (res.success && res.data) {
      const actionLabel = res.data.created === false ? 'Lead updated' : 'Lead created';
      setCreateResult({
        success: true,
        message: `${actionLabel} — ${res.data.referenceId || cleanRef}`,
        data: res.data,
      });
      if (res.data.id) {
        setLookupMode('id');
        setLookupQuery(res.data.id);
      }
      if (!urlRefId) {
        setReferenceId(generateReferenceId());
      }
      const phoneForRefresh = phone.trim() || activeCustomerPhone;
      if (phoneForRefresh.replace(/\D/g, '').length >= 9) {
        fetchOpenLeads(phoneForRefresh);
      }
    } else {
      setCreateResult({
        success: false,
        message: res.error || 'Failed to create lead.',
      });
    }
  };

  const handleOpenPhoneSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetchOpenLeads(openPhoneQuery);
  };

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetchLeadDetails(lookupQuery, lookupMode);
  };

  const handleResetForm = () => {
    setReferenceId(urlRefId || generateReferenceId());
    setCompany('BRAC');
    setDepartment('CRM');
    setSource('Genesys');
    setModel('');
    setNewUsed('');
    setDealValue('');
    setRemarks('');
    const cleanFirst = sanitizeCustomerValue(customer.firstName);
    const cleanLast = sanitizeCustomerValue(customer.lastName);
    if (cleanFirst || cleanLast) {
      setFirstName(cleanFirst);
      setLastName(cleanLast);
    } else {
      const fullName = sanitizeCustomerValue(customer.name);
      const parts = fullName.split(/\s+/).filter(Boolean);
      setFirstName(parts[0] || '');
      setLastName(parts.slice(1).join(' '));
    }
    setEmail(sanitizeCustomerValue(customer.email));
    setPhone(sanitizeCustomerValue(customer.mobile));
    setBranch(sanitizeCustomerValue(customer.locationName));
    setFormErrors({});
    setCreateResult(null);
  };

  const getStageBadgeClass = (stage?: string, closed?: boolean, outcome?: string) => {
    if (outcome?.toUpperCase() === 'WON') {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200/90';
    }
    if (outcome?.toUpperCase() === 'LOST') {
      return 'bg-rose-50 text-rose-700 border-rose-200/90';
    }
    if (closed) {
      return 'bg-slate-100 text-slate-700 border-slate-200/90';
    }
    switch (stage?.toLowerCase()) {
      case 'new':
        return 'bg-sky-50 text-sky-700 border-sky-200/90';
      case 'qualified':
      case 'negotiation':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200/90';
      default:
        return 'bg-amber-50 text-amber-700 border-amber-200/90';
    }
  };

  const isDirty = Boolean(model || newUsed || dealValue || remarks || createResult);
  const detailData = leadResult?.success ? leadResult.data : undefined;

  const renderLeadDetails = (lead: FunnelFlowLead, compact = false) => {
    const stages = lead.availableStages || [];
    const currentStageIdx = lead.stage
      ? stages.findIndex((s) => s.toLowerCase() === lead.stage!.toLowerCase())
      : -1;

    return (
      <div className="space-y-3">
        {/* Stage Progress Bar */}
        {stages.length > 0 && (
          <div className="bg-white border border-indigo-100/90 rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(99,102,241,0.04)] space-y-2">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-indigo-600 font-bold">
              <span>{lead.pipeline || 'Lead Pipeline'}</span>
              {lead.outcome && (
                <span
                  className={`px-2 py-0.5 rounded-full border font-bold normal-case tracking-normal ${getStageBadgeClass(
                    lead.stage,
                    lead.closed,
                    lead.outcome
                  )}`}
                >
                  {lead.outcome}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {stages.map((st, idx) => {
                const isCurrent = idx === currentStageIdx;
                const isPassed = currentStageIdx >= 0 && idx < currentStageIdx;
                return (
                  <React.Fragment key={st}>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                        isCurrent
                          ? 'soft-btn-primary text-white border-transparent'
                          : isPassed
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200/90'
                          : 'bg-slate-50/80 text-slate-500 border-slate-200/80'
                      }`}
                    >
                      {st}
                    </span>
                    {idx < stages.length - 1 && (
                      <ArrowRight className="w-3 h-3 text-indigo-300 shrink-0" />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}

        {/* Lead Fields Table */}
        <div className="bg-white border border-indigo-100/90 rounded-2xl shadow-[0_2px_12px_rgba(99,102,241,0.04)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <tbody className="divide-y divide-indigo-50/90 bg-white">
                {compact ? (
                  <>
                    {(lead.stage || lead.outcome || lead.closed) && (
                      <tr>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 w-36 whitespace-nowrap">
                          Stage
                        </th>
                        <td className="py-2.5 px-3.5">
                          <span
                            className={`inline-block font-semibold px-2.5 py-0.5 rounded-full border text-[11px] ${getStageBadgeClass(
                              lead.stage,
                              lead.closed,
                              lead.outcome
                            )}`}
                          >
                            {lead.stage || (lead.outcome ? lead.outcome : 'Closed')}
                            {lead.stage && lead.outcome
                              ? ` (${lead.outcome})`
                              : lead.stage && lead.closed
                              ? ' (Closed)'
                              : ''}
                          </span>
                        </td>
                      </tr>
                    )}
                    {lead.referenceId && (
                      <tr>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                          Reference ID
                        </th>
                        <td className="py-2.5 px-3.5 font-mono font-semibold text-slate-800">
                          {lead.referenceId}
                        </td>
                      </tr>
                    )}
                    {(lead.contactName || lead.contactPhone || lead.contactEmail) && (
                      <tr>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 align-top whitespace-nowrap">
                          Contact
                        </th>
                        <td className="py-2.5 px-3.5 text-slate-800 space-y-0.5">
                          {lead.contactName && <div className="font-semibold">{lead.contactName}</div>}
                          {lead.contactPhone && <div className="font-mono text-slate-600">{lead.contactPhone}</div>}
                          {lead.contactEmail && <div className="text-slate-600">{lead.contactEmail}</div>}
                        </td>
                      </tr>
                    )}
                    {lead.assignedAgent && (
                      <tr>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                          Assigned Agent
                        </th>
                        <td className="py-2.5 px-3.5 text-slate-800 font-medium">{lead.assignedAgent}</td>
                      </tr>
                    )}
                    {lead.score !== undefined && (
                      <tr>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                          Score
                        </th>
                        <td className="py-2.5 px-3.5 font-mono font-bold text-indigo-600">{lead.score}</td>
                      </tr>
                    )}
                    {(lead.company || lead.department) && (
                      <tr>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                          Company / Dept
                        </th>
                        <td className="py-2.5 px-3.5 text-slate-800">
                          {[lead.company, lead.department].filter(Boolean).join(' • ')}
                        </td>
                      </tr>
                    )}
                    {lead.leadGroup && (
                      <tr>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                          Lead Group
                        </th>
                        <td className="py-2.5 px-3.5 text-slate-800">{lead.leadGroup}</td>
                      </tr>
                    )}
                    {(lead.model || lead.newUsed) && (
                      <tr>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                          Vehicle
                        </th>
                        <td className="py-2.5 px-3.5 text-slate-800">
                          {[lead.model, lead.newUsed].filter(Boolean).join(' • ')}
                        </td>
                      </tr>
                    )}
                    {lead.branch && (
                      <tr>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                          Branch
                        </th>
                        <td className="py-2.5 px-3.5 text-slate-800">{lead.branch}</td>
                      </tr>
                    )}
                    {lead.source && (
                      <tr>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                          Source
                        </th>
                        <td className="py-2.5 px-3.5 text-slate-800">{lead.source}</td>
                      </tr>
                    )}
                    {lead.dealValue !== undefined && (
                      <tr>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                          Deal Value
                        </th>
                        <td className="py-2.5 px-3.5 font-mono font-bold text-emerald-700">
                          AED {Number(lead.dealValue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                      </tr>
                    )}
                    <tr>
                      <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                        Created
                      </th>
                      <td className="py-2.5 px-3.5 text-slate-700">{formatDateTime(lead.createdAt)}</td>
                    </tr>
                    {lead.updatedAt && (
                      <tr>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                          Updated
                        </th>
                        <td className="py-2.5 px-3.5 text-slate-700">{formatDateTime(lead.updatedAt)}</td>
                      </tr>
                    )}
                    {lead.remarks && (
                      <tr>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 align-top whitespace-nowrap">
                          Remarks
                        </th>
                        <td className="py-2.5 px-3.5 text-slate-700 whitespace-pre-wrap leading-relaxed">
                          {lead.remarks}
                        </td>
                      </tr>
                    )}
                  </>
                ) : (
                  <>
                    <tr>
                      <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 w-36 whitespace-nowrap">
                        Lead ID
                      </th>
                      <td className="py-2.5 px-3.5">
                        <div className="flex items-center space-x-1.5">
                          <span className="font-mono font-bold text-indigo-600 break-all">{lead.id}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(lead.id, 'ff-detail-id')}
                            className="p-0.5 text-slate-400 hover:text-indigo-600 rounded cursor-pointer shrink-0"
                            title="Copy Lead ID"
                          >
                            {copiedKey === 'ff-detail-id' ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>
                      <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 w-36 whitespace-nowrap">
                        Stage
                      </th>
                      <td className="py-2.5 px-3.5">
                        <span
                          className={`inline-block font-semibold px-2.5 py-0.5 rounded-full border text-[11px] ${getStageBadgeClass(
                            lead.stage,
                            lead.closed,
                            lead.outcome
                          )}`}
                        >
                          {lead.stage || '—'}
                          {lead.outcome ? ` (${lead.outcome})` : lead.closed ? ' (Closed)' : ''}
                        </span>
                      </td>
                    </tr>

                    {(lead.referenceId || lead.assignedAgent) && (
                      <tr>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                          Reference ID
                        </th>
                        <td className="py-2.5 px-3.5 font-mono font-semibold text-slate-800">
                          {lead.referenceId || '—'}
                        </td>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                          Assigned Agent
                        </th>
                        <td className="py-2.5 px-3.5 text-slate-800 font-medium">
                          {lead.assignedAgent || '—'}
                        </td>
                      </tr>
                    )}

                    {(lead.contactName || lead.contactPhone || lead.contactEmail) && (
                      <tr>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                          Contact
                        </th>
                        <td className="py-2.5 px-3.5 text-slate-800">
                          {[lead.contactName, lead.contactPhone].filter(Boolean).join(' • ') || '—'}
                        </td>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                          Email
                        </th>
                        <td className="py-2.5 px-3.5 text-slate-800">{lead.contactEmail || '—'}</td>
                      </tr>
                    )}

                    <tr>
                      <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                        Company / Dept
                      </th>
                      <td className="py-2.5 px-3.5 text-slate-800">
                        {[lead.company, lead.department].filter(Boolean).join(' • ') || '—'}
                      </td>
                      <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                        Lead Group
                      </th>
                      <td className="py-2.5 px-3.5 text-slate-800">{lead.leadGroup || '—'}</td>
                    </tr>

                    {(lead.model || lead.newUsed || lead.branch) && (
                      <tr>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                          Vehicle
                        </th>
                        <td className="py-2.5 px-3.5 text-slate-800">
                          {[lead.model, lead.newUsed].filter(Boolean).join(' • ') || '—'}
                        </td>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                          Branch
                        </th>
                        <td className="py-2.5 px-3.5 text-slate-800">{lead.branch || '—'}</td>
                      </tr>
                    )}

                    <tr>
                      <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                        Source / Score
                      </th>
                      <td className="py-2.5 px-3.5 text-slate-800">
                        {lead.source || '—'}
                        {lead.score !== undefined && (
                          <span className="ml-2 font-mono font-bold text-indigo-600">Score: {lead.score}</span>
                        )}
                      </td>
                      <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                        Deal Value
                      </th>
                      <td className="py-2.5 px-3.5 font-mono font-bold text-emerald-700">
                        {lead.dealValue !== undefined
                          ? `AED ${Number(lead.dealValue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                          : '—'}
                      </td>
                    </tr>

                    <tr>
                      <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                        Created
                      </th>
                      <td className="py-2.5 px-3.5 text-slate-700">{formatDateTime(lead.createdAt)}</td>
                      <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 whitespace-nowrap">
                        Updated
                      </th>
                      <td className="py-2.5 px-3.5 text-slate-700">{formatDateTime(lead.updatedAt)}</td>
                    </tr>

                    {lead.remarks && (
                      <tr>
                        <th className="py-2.5 px-3.5 bg-indigo-50/35 font-semibold text-slate-600 align-top whitespace-nowrap">
                          Remarks
                        </th>
                        <td
                          className="py-2.5 px-3.5 text-slate-700 whitespace-pre-wrap leading-relaxed"
                          colSpan={3}
                        >
                          {lead.remarks}
                        </td>
                      </tr>
                    )}
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Stage History Timeline */}
        {lead.history && lead.history.length > 0 && (
          <div className="bg-white border border-indigo-100/90 rounded-2xl shadow-[0_2px_12px_rgba(99,102,241,0.04)] overflow-hidden">
            <div className="px-3.5 py-2.5 bg-gradient-to-r from-indigo-50/60 via-slate-50/60 to-purple-50/40 border-b border-indigo-100/80 text-[11px] font-bold text-slate-700 flex items-center space-x-1.5">
              <Clock className="w-3.5 h-3.5 text-indigo-500" />
              <span>Stage History</span>
            </div>
            <div className="divide-y divide-indigo-50/90 bg-white">
              {lead.history.map((h, i) => (
                <div key={i} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center space-x-1.5 flex-wrap">
                    {h.from && (
                      <>
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full text-[10px] font-semibold">
                          {h.from}
                        </span>
                        <ArrowRight className="w-3 h-3 text-indigo-300" />
                      </>
                    )}
                    <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200/90 rounded-full text-[10px] font-semibold">
                      {h.to}
                    </span>
                    {h.by && <span className="text-[11px] text-slate-600">by {h.by}</span>}
                    {h.channel && (
                      <span className="text-[10px] text-slate-400 uppercase font-mono">({h.channel})</span>
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-slate-500 shrink-0">
                    {formatDateTime(h.at)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 w-full h-full bg-transparent p-2 flex flex-col space-y-2 overflow-hidden select-text animate-fade-in">
      {/* Floating Sub-Navigation Bar (matches Operations) */}
      <div className="flex items-center justify-between gap-2 soft-glass-card p-1 rounded-2xl text-[11px] font-semibold shrink-0 relative">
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
            <span>Create Lead</span>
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
            <span>Open Leads</span>
            {searchedPhone && (
              <span className="ml-0.5 px-1.5 py-0.2 bg-indigo-100 text-indigo-700 rounded-full text-[10px] font-bold">
                {openLeads.length}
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
            <span>Track Lead</span>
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
            <span>FunnelFlow Portal</span>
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

        {/* TAB 1: Create Lead (POST /api/integrations/leads) */}
        {activeTab === 'create' && (
          <form onSubmit={handleCreateSubmit} noValidate className="flex-1 min-h-0 flex flex-col">
            <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3 bg-slate-50/40">
              {/* Section 1: Contact Details */}
              <div className="bg-white border border-indigo-100/90 rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(99,102,241,0.04)] space-y-2.5">
                <div className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                  <UserPlus className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span>Contact Details</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      First Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      ref={firstNameRef}
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => {
                        setFirstName(e.target.value);
                        if (formErrors.firstName) setFormErrors((p) => ({ ...p, firstName: '' }));
                      }}
                      placeholder="First name"
                      className={`w-full text-xs px-3 py-2 bg-white border rounded-xl text-slate-800 placeholder:text-slate-400 transition-all focus:outline-hidden ${
                        formErrors.firstName
                          ? 'border-rose-400 bg-rose-50/20 focus:ring-2 focus:ring-rose-100 focus:border-rose-400'
                          : 'border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'
                      }`}
                    />
                    {formErrors.firstName && (
                      <p className="text-[11px] text-rose-600 mt-1">{formErrors.firstName}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Last Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      ref={lastNameRef}
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => {
                        setLastName(e.target.value);
                        if (formErrors.lastName) setFormErrors((p) => ({ ...p, lastName: '' }));
                      }}
                      placeholder="Last name"
                      className={`w-full text-xs px-3 py-2 bg-white border rounded-xl text-slate-800 placeholder:text-slate-400 transition-all focus:outline-hidden ${
                        formErrors.lastName
                          ? 'border-rose-400 bg-rose-50/20 focus:ring-2 focus:ring-rose-100 focus:border-rose-400'
                          : 'border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'
                      }`}
                    />
                    {formErrors.lastName && (
                      <p className="text-[11px] text-rose-600 mt-1">{formErrors.lastName}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Phone <span className="text-rose-500">*</span>
                    </label>
                    <input
                      ref={phoneRef}
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (formErrors.phone) setFormErrors((p) => ({ ...p, phone: '' }));
                      }}
                      placeholder="Phone number"
                      className={`w-full text-xs px-3 py-2 bg-white border rounded-xl font-mono text-slate-800 placeholder:text-slate-400 transition-all focus:outline-hidden ${
                        formErrors.phone
                          ? 'border-rose-400 bg-rose-50/20 focus:ring-2 focus:ring-rose-100 focus:border-rose-400'
                          : 'border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'
                      }`}
                    />
                    {formErrors.phone && (
                      <p className="text-[11px] text-rose-600 mt-1">{formErrors.phone}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Email <span className="text-rose-500">*</span>
                    </label>
                    <input
                      ref={emailRef}
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (formErrors.email) setFormErrors((p) => ({ ...p, email: '' }));
                      }}
                      placeholder="Email address"
                      className={`w-full text-xs px-3 py-2 bg-white border rounded-xl text-slate-800 placeholder:text-slate-400 transition-all focus:outline-hidden ${
                        formErrors.email
                          ? 'border-rose-400 bg-rose-50/20 focus:ring-2 focus:ring-rose-100 focus:border-rose-400'
                          : 'border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'
                      }`}
                    />
                    {formErrors.email && (
                      <p className="text-[11px] text-rose-600 mt-1">{formErrors.email}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 2: Routing & Vehicle Interest */}
              <div className="bg-white border border-indigo-100/90 rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(99,102,241,0.04)] space-y-2.5">
                <div className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-purple-600">
                  <Tag className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                  <span>Routing & Vehicle Interest</span>
                </div>

                {/* Row 1: Routing & Branch */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Department
                    </label>
                    <input
                      type="text"
                      value={department}
                      readOnly
                      className="w-full text-xs px-3 py-2 bg-indigo-50/40 border border-indigo-100 text-slate-600 font-medium rounded-xl cursor-not-allowed focus:outline-hidden"
                    />
                  </div>

                  <div ref={branchDropdownRef}>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Branch <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <button
                        ref={branchBtnRef}
                        type="button"
                        onClick={() => setIsBranchDropdownOpen((v) => !v)}
                        className={`w-full text-left text-xs pl-3 pr-8 py-2 bg-white border rounded-xl text-slate-800 cursor-pointer focus:outline-hidden truncate transition-all ${
                          formErrors.branch
                            ? 'border-rose-400 bg-rose-50/20 focus:ring-2 focus:ring-rose-100 focus:border-rose-400'
                            : 'border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'
                        }`}
                      >
                        {branch || <span className="text-slate-400">Select branch</span>}
                      </button>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-indigo-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-transform ${
                          isBranchDropdownOpen ? 'rotate-180' : ''
                        }`}
                      />
                      {isBranchDropdownOpen && (
                        <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-indigo-100/90 rounded-xl shadow-[0_12px_32px_rgba(79,70,229,0.14)] z-30 max-h-44 overflow-y-auto divide-y divide-indigo-50/80">
                          <button
                            type="button"
                            onClick={() => {
                              setBranch('');
                              setIsBranchDropdownOpen(false);
                            }}
                            className={`w-full text-left px-3 py-2 text-xs hover:bg-indigo-50/60 transition-colors cursor-pointer ${
                              !branch ? 'bg-indigo-50 font-semibold text-indigo-700' : 'text-slate-400'
                            }`}
                          >
                            Select branch
                          </button>
                          {branch && !uniqueBranches.some((b) => b.toLowerCase() === branch.toLowerCase()) && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsBranchDropdownOpen(false);
                                if (formErrors.branch) setFormErrors((p) => ({ ...p, branch: '' }));
                              }}
                              className="w-full text-left px-3 py-2 text-xs bg-indigo-50 font-semibold text-indigo-700 cursor-pointer"
                            >
                              {branch}
                            </button>
                          )}
                          {uniqueBranches.map((bName) => (
                            <button
                              key={bName}
                              type="button"
                              onClick={() => {
                                setBranch(bName);
                                setIsBranchDropdownOpen(false);
                                if (formErrors.branch) setFormErrors((p) => ({ ...p, branch: '' }));
                              }}
                              className={`w-full text-left px-3 py-2 text-xs hover:bg-indigo-50/60 transition-colors cursor-pointer truncate ${
                                branch.toLowerCase() === bName.toLowerCase()
                                  ? 'bg-indigo-50 font-semibold text-indigo-700'
                                  : 'text-slate-700'
                              }`}
                            >
                              {bName}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    {formErrors.branch && (
                      <p className="text-[11px] text-rose-600 mt-1">{formErrors.branch}</p>
                    )}
                  </div>
                </div>

                {/* Row 2: Vehicle, Condition, Deal Value */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div ref={modelDropdownRef}>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Model <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        ref={modelInputRef}
                        type="text"
                        required
                        value={model}
                        onFocus={() => availableModels.length > 0 && setIsModelDropdownOpen(true)}
                        onChange={(e) => {
                          setModel(e.target.value);
                          if (availableModels.length > 0) setIsModelDropdownOpen(true);
                          if (formErrors.model) setFormErrors((p) => ({ ...p, model: '' }));
                        }}
                        placeholder={availableModels.length > 0 ? 'Select or type vehicle model' : 'Vehicle model'}
                        className={`w-full text-xs pl-3 ${availableModels.length > 0 ? 'pr-8' : 'pr-3'} py-2 bg-white border rounded-xl text-slate-800 placeholder:text-slate-400 transition-all focus:outline-hidden ${
                          formErrors.model
                            ? 'border-rose-400 bg-rose-50/20 focus:ring-2 focus:ring-rose-100 focus:border-rose-400'
                            : 'border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'
                        }`}
                      />
                      {availableModels.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setIsModelDropdownOpen((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-indigo-400 hover:text-indigo-600 cursor-pointer"
                          title="Select vehicle model"
                        >
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform ${
                              isModelDropdownOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      )}
                      {isModelDropdownOpen && availableModels.length > 0 && (() => {
                        const q = model.trim().toLowerCase();
                        const isExact = availableModels.some((m) => m.toLowerCase() === q);
                        const filtered =
                          !q || isExact
                            ? availableModels
                            : availableModels.filter((m) => m.toLowerCase().includes(q));
                        if (filtered.length === 0) return null;
                        return (
                          <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-indigo-100/90 rounded-xl shadow-[0_12px_32px_rgba(79,70,229,0.14)] z-30 max-h-44 overflow-y-auto divide-y divide-indigo-50/80">
                            {filtered.slice(0, 80).map((mName) => (
                              <button
                                key={mName}
                                type="button"
                                onClick={() => {
                                  setModel(mName);
                                  setIsModelDropdownOpen(false);
                                  if (formErrors.model) setFormErrors((p) => ({ ...p, model: '' }));
                                }}
                                className={`w-full text-left px-3 py-2 text-xs hover:bg-indigo-50/60 transition-colors cursor-pointer truncate ${
                                  model.toLowerCase() === mName.toLowerCase()
                                    ? 'bg-indigo-50 font-semibold text-indigo-700'
                                    : 'text-slate-700'
                                }`}
                              >
                                {mName}
                              </button>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                    {formErrors.model && (
                      <p className="text-[11px] text-rose-600 mt-1">{formErrors.model}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      New / Used <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        ref={newUsedRef}
                        required
                        value={newUsed}
                        onChange={(e) => {
                          setNewUsed(e.target.value as FunnelFlowNewUsed | '');
                          if (formErrors.newUsed) setFormErrors((p) => ({ ...p, newUsed: '' }));
                        }}
                        className={`w-full text-xs pl-3 pr-8 py-2 bg-white border rounded-xl text-slate-800 appearance-none cursor-pointer focus:outline-hidden transition-all ${
                          formErrors.newUsed
                            ? 'border-rose-400 bg-rose-50/20 focus:ring-2 focus:ring-rose-100 focus:border-rose-400'
                            : 'border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'
                        }`}
                      >
                        <option value="">Select</option>
                        <option value="NEW">NEW</option>
                        <option value="USED">USED</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-indigo-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                    {formErrors.newUsed && (
                      <p className="text-[11px] text-rose-600 mt-1">{formErrors.newUsed}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Deal Value (AED) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      ref={dealValueRef}
                      type="number"
                      required
                      min="0.01"
                      step="0.01"
                      value={dealValue}
                      onChange={(e) => {
                        setDealValue(e.target.value);
                        if (formErrors.dealValue) setFormErrors((p) => ({ ...p, dealValue: '' }));
                      }}
                      placeholder="0.00"
                      className={`w-full text-xs px-3 py-2 bg-white border rounded-xl font-mono text-slate-800 placeholder:text-slate-400 transition-all focus:outline-hidden ${
                        formErrors.dealValue
                          ? 'border-rose-400 bg-rose-50/20 focus:ring-2 focus:ring-rose-100 focus:border-rose-400'
                          : 'border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'
                      }`}
                    />
                    {formErrors.dealValue && (
                      <p className="text-[11px] text-rose-600 mt-1">{formErrors.dealValue}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 3: Remarks */}
              <div className="bg-white border border-indigo-100/90 rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(99,102,241,0.04)] space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-600">
                    <FileText className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                    <span>Remarks <span className="text-rose-500">*</span></span>
                  </div>
                  {remarks.length > 0 && (
                    <span className="text-[10px] font-medium text-sky-600 bg-sky-50 px-1.5 py-0.5 rounded-full">
                      {remarks.length}/2000
                    </span>
                  )}
                </div>
                <textarea
                  ref={remarksRef}
                  rows={4}
                  required
                  maxLength={2000}
                  value={remarks}
                  onChange={(e) => {
                    setRemarks(e.target.value);
                    if (formErrors.remarks) setFormErrors((p) => ({ ...p, remarks: '' }));
                  }}
                  placeholder="Remarks"
                  className={`w-full min-h-[96px] text-xs px-3.5 py-2.5 bg-white border rounded-xl text-slate-800 placeholder:text-slate-400 transition-all focus:outline-hidden resize-y leading-relaxed ${
                    formErrors.remarks
                      ? 'border-rose-400 bg-rose-50/20 focus:ring-2 focus:ring-rose-100 focus:border-rose-400'
                      : 'border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'
                  }`}
                />
                {formErrors.remarks && (
                  <p className="text-[11px] text-rose-600">{formErrors.remarks}</p>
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
                  {createResult.success && createResult.data?.id && (
                    <div className="flex items-center space-x-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('lookup');
                          fetchLeadDetails(createResult.data!.id, 'id');
                        }}
                        className="px-3 py-1 rounded-xl bg-white hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold transition-all cursor-pointer"
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(createResult.data!.id, 'ff-created-lead')}
                        className="p-1.5 rounded-xl bg-white hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-all cursor-pointer"
                        title="Copy Lead ID"
                      >
                        {copiedKey === 'ff-created-lead' ? (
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
            <div className="px-5 py-3 border-t border-indigo-100/80 bg-gradient-to-r from-white via-indigo-50/20 to-fuchsia-50/25 flex items-center justify-between shrink-0">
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
                className="px-5 py-2 soft-btn-violet disabled:opacity-50 text-white rounded-xl text-xs font-semibold transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                {isSubmitting ? (
                  <span>Loading...</span>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Create Lead</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: Open Leads by Customer Phone (GET /api/integrations/leads?phone=...) */}
        {activeTab === 'open' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden relative bg-slate-50/40">
            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5">
              <div className="bg-white border border-indigo-100/90 rounded-2xl px-4 py-3 shadow-[0_2px_12px_rgba(99,102,241,0.04)] flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-xl bg-sky-50 border border-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                    <ListTodo className="w-3.5 h-3.5" />
                  </div>
                  <h3 className="text-xs font-bold text-slate-800">Open Leads by Phone</h3>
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
                    disabled={isLoadingOpenLeads}
                    className="flex items-center space-x-1.5 text-xs font-semibold text-white soft-btn-primary px-3.5 py-1.5 rounded-xl transition-all cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${isLoadingOpenLeads ? 'animate-spin' : ''}`} />
                    <span>{isLoadingOpenLeads ? 'Loading...' : 'Search'}</span>
                  </button>
                </form>
              </div>

              {!searchedPhone && !openLeadsError ? (
                <div className="bg-white border border-indigo-100/90 rounded-2xl p-6 text-center text-xs text-slate-500 shadow-[0_2px_12px_rgba(99,102,241,0.04)]">
                  Enter a customer phone number (at least 9 digits) to view open leads.
                </div>
              ) : isLoadingOpenLeads ? (
                <div className="bg-white border border-indigo-100/90 rounded-2xl p-6 text-center text-xs text-slate-500 shadow-[0_2px_12px_rgba(99,102,241,0.04)]">
                  Loading...
                </div>
              ) : openLeadsError ? (
                <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200/90 rounded-2xl px-4 py-3 flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{openLeadsError}</span>
                </div>
              ) : openLeads.length === 0 ? (
                <div className="bg-white border border-indigo-100/90 rounded-2xl p-6 text-center text-xs text-slate-500 shadow-[0_2px_12px_rgba(99,102,241,0.04)]">
                  No open leads found for <span className="font-mono font-semibold text-indigo-700">{searchedPhone}</span>.
                </div>
              ) : (() => {
                const hasStage = openLeads.some((l) => Boolean(l.stage?.trim() || l.outcome?.trim()));
                const hasPipeline = openLeads.some((l) => Boolean((l.pipeline || l.department)?.trim()));
                const hasAgent = openLeads.some((l) => Boolean(l.assignedAgent?.trim()));
                const hasScore = openLeads.some((l) => l.score !== undefined && l.score !== null && Number(l.score) > 0);
                const hasSource = openLeads.some((l) => Boolean(l.source?.trim()));
                const hasUpdated = openLeads.some((l) => Boolean(l.updatedAt || l.createdAt));

                return (
                <div className="bg-white border border-indigo-100/90 rounded-2xl shadow-[0_2px_12px_rgba(99,102,241,0.04)] overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-gradient-to-r from-indigo-50/60 via-slate-50/70 to-purple-50/40 border-b border-indigo-100/80 text-[11px] font-semibold text-indigo-900/60">
                          <th className="py-2.5 px-3.5 whitespace-nowrap">Reference / ID</th>
                          <th className="py-2.5 px-3.5 whitespace-nowrap">Contact</th>
                          {hasStage && <th className="py-2.5 px-3.5 whitespace-nowrap">Stage</th>}
                          {hasPipeline && <th className="py-2.5 px-3.5 whitespace-nowrap">Pipeline</th>}
                          {hasAgent && <th className="py-2.5 px-3.5 whitespace-nowrap">Assigned Agent</th>}
                          {hasScore && <th className="py-2.5 px-3.5 whitespace-nowrap">Score</th>}
                          {hasSource && <th className="py-2.5 px-3.5 whitespace-nowrap">Source</th>}
                          {hasUpdated && <th className="py-2.5 px-3.5 whitespace-nowrap">Updated</th>}
                          <th className="py-2.5 px-3.5 whitespace-nowrap text-right">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-indigo-50/90 bg-white">
                        {openLeads.map((lead) => {
                          const isSelected = drawerLeadId === lead.id;
                          return (
                            <tr
                              key={lead.id}
                              onClick={() => openLeadDetailsDrawer(lead.id)}
                              className={`transition-colors cursor-pointer ${
                                isSelected ? 'bg-indigo-50/60' : 'hover:bg-indigo-50/30'
                              }`}
                            >
                              <td className="py-2.5 px-3.5 whitespace-nowrap">
                                <div className="flex items-center space-x-1.5">
                                  <span className="font-mono font-bold text-indigo-600">
                                    {lead.referenceId || lead.id.slice(0, 8)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleCopy(lead.id, `ff-row-${lead.id}`);
                                    }}
                                    className="p-0.5 text-slate-400 hover:text-indigo-600 rounded transition-colors cursor-pointer"
                                    title="Copy Lead ID"
                                  >
                                    {copiedKey === `ff-row-${lead.id}` ? (
                                      <Check className="w-3 h-3 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                  </button>
                                </div>
                              </td>
                              <td className="py-2.5 px-3.5">
                                <div className="font-medium text-slate-800">{lead.contactName || '—'}</div>
                                {lead.contactPhone && (
                                  <div className="text-[10px] font-mono text-slate-500">{lead.contactPhone}</div>
                                )}
                              </td>
                              {hasStage && (
                                <td className="py-2.5 px-3.5 whitespace-nowrap">
                                  {lead.stage || lead.outcome ? (
                                    <span
                                      className={`inline-block font-semibold px-2.5 py-0.5 rounded-full border text-[11px] ${getStageBadgeClass(
                                        lead.stage,
                                        lead.closed,
                                        lead.outcome
                                      )}`}
                                    >
                                      {lead.stage || lead.outcome}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400">—</span>
                                  )}
                                </td>
                              )}
                              {hasPipeline && (
                                <td className="py-2.5 px-3.5 whitespace-nowrap text-slate-700">
                                  {lead.pipeline || lead.department || '—'}
                                </td>
                              )}
                              {hasAgent && (
                                <td className="py-2.5 px-3.5 whitespace-nowrap text-slate-700">
                                  {lead.assignedAgent || '—'}
                                </td>
                              )}
                              {hasScore && (
                                <td className="py-2.5 px-3.5 whitespace-nowrap font-mono font-semibold text-indigo-600">
                                  {lead.score !== undefined ? lead.score : '—'}
                                </td>
                              )}
                              {hasSource && (
                                <td className="py-2.5 px-3.5 whitespace-nowrap text-slate-600">
                                  {lead.source || '—'}
                                </td>
                              )}
                              {hasUpdated && (
                                <td className="py-2.5 px-3.5 whitespace-nowrap text-slate-500">
                                  {formatDateTime(lead.updatedAt || lead.createdAt)}
                                </td>
                              )}
                              <td className="py-2.5 px-3.5 whitespace-nowrap text-right">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openLeadDetailsDrawer(lead.id);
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
                );
              })()}
            </div>

            {/* Slide-Over Lead Details Drawer */}
            {drawerLeadId && (
              <div className="fixed inset-0 z-50 flex justify-end">
                <div
                  className="fixed inset-0 bg-slate-900/30 backdrop-blur-[2px]"
                  onClick={() => setDrawerLeadId(null)}
                />
                <div className="relative w-full max-w-lg h-full bg-white shadow-[0_20px_50px_rgba(79,70,229,0.16)] border-l border-indigo-100/90 flex flex-col animate-fade-in">
                  <div className="px-4 py-3 border-b border-indigo-100/80 bg-gradient-to-r from-indigo-50/90 via-purple-50/35 to-fuchsia-50/55 flex items-center justify-between shrink-0">
                    <div className="flex items-center space-x-2 min-w-0">
                      <span className="text-xs font-bold text-slate-800 shrink-0">Lead Details</span>
                      <span className="font-mono text-xs font-bold text-indigo-600 bg-white/80 border border-indigo-100 px-2 py-0.5 rounded-full truncate">
                        {drawerResult?.data?.referenceId || drawerLeadId}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(drawerLeadId, 'ff-drawer-id')}
                        className="p-1 text-slate-400 hover:text-indigo-600 rounded-lg transition-colors cursor-pointer shrink-0"
                        title="Copy Lead ID"
                      >
                        {copiedKey === 'ff-drawer-id' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDrawerLeadId(null)}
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
                      renderLeadDetails(drawerResult.data, true)
                    ) : (
                      <div className="text-xs text-rose-700 font-medium flex items-center space-x-2 bg-rose-50 border border-rose-200/90 rounded-2xl p-3.5">
                        <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                        <span>{drawerResult?.message || 'Unable to load lead details.'}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Track Lead (GET /by-id/{leadId} or GET /{referenceId}) */}
        {activeTab === 'lookup' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5 bg-slate-50/40">
            <form
              onSubmit={handleLookupSubmit}
              className="bg-white border border-indigo-100/90 rounded-2xl p-4 shadow-[0_2px_12px_rgba(99,102,241,0.04)] space-y-3"
            >
              <div className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-purple-600">
                <Search className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                <span>Track Lead</span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Search By
                  </label>
                  <div className="relative">
                    <select
                      value={lookupMode}
                      onChange={(e) => {
                        const nextMode = e.target.value as 'id' | 'referenceId';
                        const q = lookupQuery.trim().toLowerCase();
                        const matched = openLeads.find(
                          (l) =>
                            l.id.toLowerCase() === q ||
                            (l.referenceId && l.referenceId.toLowerCase() === q)
                        );
                        setLookupMode(nextMode);
                        if (matched) {
                          setLookupQuery(nextMode === 'id' ? matched.id : matched.referenceId || '');
                        } else {
                          setLookupQuery('');
                        }
                        if (lookupError) setLookupError(null);
                      }}
                      className="text-xs pl-3 pr-8 py-2.5 bg-white border border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 rounded-xl text-slate-800 font-medium appearance-none cursor-pointer focus:outline-hidden transition-all"
                    >
                      <option value="id">FunnelFlow Lead ID</option>
                      <option value="referenceId">Reference ID</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-indigo-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div className="flex-1 max-w-md" ref={leadDropdownRef}>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    {lookupMode === 'id' ? 'Lead ID' : 'Reference ID'}{' '}
                    <span className="text-rose-500">*</span>
                  </label>
                  {(() => {
                    const selectableLeads =
                      lookupMode === 'id'
                        ? openLeads
                        : openLeads.filter((l) => Boolean(l.referenceId));
                    const q = lookupQuery.trim().toLowerCase();
                    const isExactExisting = openLeads.some(
                      (l) =>
                        l.id.toLowerCase() === q ||
                        (l.referenceId && l.referenceId.toLowerCase() === q)
                    );
                    const filteredLeads =
                      !q || isExactExisting
                        ? selectableLeads
                        : selectableLeads.filter((l) => {
                            return (
                              l.id.toLowerCase().includes(q) ||
                              (l.referenceId || '').toLowerCase().includes(q) ||
                              (l.contactName || '').toLowerCase().includes(q) ||
                              (l.stage || '').toLowerCase().includes(q)
                            );
                          });

                    return (
                      <div className="relative">
                        <Tag className="w-3.5 h-3.5 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          required
                          value={lookupQuery}
                          onFocus={() => selectableLeads.length > 0 && setIsLeadDropdownOpen(true)}
                          onChange={(e) => {
                            setLookupQuery(e.target.value);
                            if (selectableLeads.length > 0) setIsLeadDropdownOpen(true);
                            if (lookupError) setLookupError(null);
                          }}
                          placeholder={
                            selectableLeads.length > 0
                              ? lookupMode === 'id'
                                ? 'Select or type Lead ID'
                                : 'Select or type Reference ID'
                              : lookupMode === 'id'
                              ? 'Lead ID'
                              : 'Reference ID'
                          }
                          className={`w-full text-xs pl-9 ${selectableLeads.length > 0 ? 'pr-8' : 'pr-3'} py-2.5 bg-white border rounded-xl font-mono text-slate-800 placeholder:text-slate-400 transition-all focus:outline-hidden ${
                            lookupError
                              ? 'border-amber-400 bg-amber-50/20 focus:ring-2 focus:ring-amber-200'
                              : 'border-slate-200/90 hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'
                          }`}
                        />
                        {selectableLeads.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setIsLeadDropdownOpen((v) => !v)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-indigo-400 hover:text-indigo-600 cursor-pointer"
                            title="Select from open leads"
                          >
                            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isLeadDropdownOpen ? 'rotate-180' : ''}`} />
                          </button>
                        )}

                        {isLeadDropdownOpen && filteredLeads.length > 0 && (
                          <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-indigo-100/90 rounded-xl shadow-[0_12px_32px_rgba(79,70,229,0.14)] z-30 max-h-60 overflow-y-auto divide-y divide-indigo-50/80">
                            {filteredLeads.map((l) => {
                              const targetVal = lookupMode === 'id' ? l.id : l.referenceId || l.id;
                              const secondaryId =
                                lookupMode === 'id'
                                  ? l.referenceId
                                    ? `Ref: ${l.referenceId}`
                                    : ''
                                  : `ID: ${l.id}`;
                              return (
                                <button
                                  key={l.id}
                                  type="button"
                                  onClick={() => {
                                    setLookupQuery(targetVal);
                                    setIsLeadDropdownOpen(false);
                                    fetchLeadDetails(targetVal, lookupMode);
                                  }}
                                  className="w-full text-left px-3.5 py-2.5 hover:bg-indigo-50/60 transition-colors cursor-pointer flex items-center justify-between gap-2"
                                >
                                  <div className="min-w-0">
                                    <div className="font-mono font-bold text-indigo-600 text-xs truncate">
                                      {targetVal}
                                    </div>
                                    <div className="text-[10px] text-slate-500 truncate mt-0.5 font-mono">
                                      {[secondaryId, l.contactName, l.pipeline || l.department]
                                        .filter(Boolean)
                                        .join(' • ')}
                                    </div>
                                  </div>
                                  {(l.stage || l.outcome) && (
                                    <span
                                      className={`shrink-0 font-semibold px-2 py-0.5 rounded-full border text-[10px] ${getStageBadgeClass(
                                        l.stage,
                                        l.closed,
                                        l.outcome
                                      )}`}
                                    >
                                      {l.stage || l.outcome}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <button
                  type="submit"
                  disabled={isFetchingLead}
                  className="px-4 py-2.5 soft-btn-primary disabled:opacity-50 text-white rounded-xl text-xs font-semibold transition-all flex items-center justify-center space-x-1.5 cursor-pointer shrink-0"
                >
                  {isFetchingLead ? (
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

            {isFetchingLead ? (
              <div className="bg-white border border-indigo-100/90 rounded-2xl p-6 text-center text-xs text-slate-500 shadow-[0_2px_12px_rgba(99,102,241,0.04)]">
                Loading...
              </div>
            ) : leadResult ? (
              detailData ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-xs font-bold text-slate-800">Lead Details</h3>
                    <button
                      type="button"
                      onClick={() => setLeadResult(null)}
                      className="text-xs font-semibold text-slate-500 hover:text-indigo-700 px-2.5 py-1 rounded-xl hover:bg-indigo-50 transition-colors cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                  {renderLeadDetails(detailData, false)}
                </div>
              ) : (
                <div className="text-xs text-rose-700 font-medium flex items-center space-x-2 bg-rose-50 border border-rose-200/90 rounded-2xl p-3.5">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{leadResult.message}</span>
                </div>
              )
            ) : (
              <div className="bg-white border border-indigo-100/90 rounded-2xl p-6 text-center text-xs text-slate-400 shadow-[0_2px_12px_rgba(99,102,241,0.04)]">
                Search any open or closed lead by FunnelFlow Lead ID or Reference ID to view full details and stage history.
              </div>
            )}
          </div>
        )}

        {/* TAB 4: FunnelFlow Portal Iframe */}
        <div className={`flex-1 min-h-0 flex flex-col ${activeTab === 'portal' ? '' : 'hidden'}`}>
          <iframe
            src={iframeSrc}
            title="Funnel Flow"
            className="w-full h-full flex-1 border-0"
          />
        </div>
      </div>
    </div>
  );
};
