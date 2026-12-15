import React, { useState, useEffect, useRef } from 'react';
import {
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  MapPin,
  Copy,
  Check,
  UserPlus,
  Plus,
  Search,
  Pencil,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';

const formatDob = (dob?: string | null): string => {
  if (!dob) return '—';
  const datePart = dob.split('T')[0];
  return datePart || '—';
};

const formatExpiry = (exp?: string | null): string => {
  if (!exp) return '';
  const d = new Date(exp);
  if (Number.isNaN(d.getTime())) return exp.slice(0, 7);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  return `${mm}/${yy}`;
};

const formatGender = (gender?: number | null): string => {
  if (gender === 1) return 'Male';
  if (gender === 2) return 'Female';
  return '—';
};

const formatCategory = (category?: number | null): string => {
  if (category === 1) return 'Individual';
  if (category === 2) return 'Corporate';
  if (category !== null && category !== undefined) return `Category ${category}`;
  return '—';
};

const MIN_SIDEBAR_WIDTH = 200;
const MAX_SIDEBAR_WIDTH = 440;
const DEFAULT_SIDEBAR_WIDTH = 256;
const SIDEBAR_WIDTH_STORAGE_KEY = 'budget_customer_sidebar_width';

export const CustomerSidebar: React.FC = () => {
  const {
    customer,
    customerMode,
    isLoadingCustomer,
    customerCards,
    isLeftSidebarOpen,
    toggleLeftSidebar,
    setIsDocDrawerOpen,
    setIsCustomerEditOpen,
    setActiveNavTab,
  } = useWorkspace();
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    if (typeof window === 'undefined') return DEFAULT_SIDEBAR_WIDTH;
    const saved = Number(localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY));
    if (!Number.isNaN(saved) && saved >= MIN_SIDEBAR_WIDTH && saved <= MAX_SIDEBAR_WIDTH) {
      return saved;
    }
    return DEFAULT_SIDEBAR_WIDTH;
  });
  const [isResizing, setIsResizing] = useState(false);
  const widthRef = useRef<number>(sidebarWidth);
  widthRef.current = sidebarWidth;

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const handleChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const clamped = Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, e.clientX));
      setSidebarWidth(clamped);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      try {
        localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(widthRef.current));
      } catch {
        // ignore storage errors
      }
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  const startResizing = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  };

  const resetWidth = () => {
    setSidebarWidth(DEFAULT_SIDEBAR_WIDTH);
    try {
      localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(DEFAULT_SIDEBAR_WIDTH));
    } catch {
      // ignore
    }
  };

  const copyToClipboard = (text: string | null | undefined, fieldName: string) => {
    if (!text || text === '—') return;
    navigator.clipboard.writeText(String(text).trim());
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Collapsed Sleek Mini-Rail View
  if (!isLeftSidebarOpen) {
    return (
      <aside
        onClick={toggleLeftSidebar}
        className="w-9 bg-white/95 backdrop-blur-md border-r border-indigo-100/80 flex flex-col items-center py-2.5 space-y-2.5 shrink-0 select-none cursor-pointer hover:bg-indigo-50/40 transition-colors z-10"
        title="Click to expand Customer Details"
      >
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleLeftSidebar();
          }}
          className="p-1 rounded-lg text-indigo-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
          title="Expand Customer Details"
        >
          <ChevronRight className="w-3.5 h-3.5 text-indigo-600" />
        </button>

        <div
          className={`w-6 h-6 rounded-full text-white font-bold text-[9px] flex items-center justify-center shrink-0 shadow-xs ${
            customerMode === 'new'
              ? 'bg-gradient-to-br from-amber-400 to-orange-500'
              : 'bg-gradient-to-br from-indigo-500 to-purple-500'
          }`}
        >
          {customerMode === 'new' ? 'NC' : customer.avatarInitials}
        </div>

        <div className="flex-1 flex items-center justify-center py-2">
          <span className="text-[9px] font-bold text-indigo-400 tracking-wider uppercase [writing-mode:vertical-lr] rotate-180 select-none">
            Customer Details
          </span>
        </div>
      </aside>
    );
  }

  const cards = customer.contactCards ?? customerCards ?? [];
  const addr = customer.address;
  const formattedAddress = addr
    ? [addr.addressLine1, addr.city, addr.state, addr.country, addr.zipCode]
        .map((v) => (v || '').trim().replace(/,+$/, ''))
        .filter(Boolean)
        .join(', ')
    : '';

  const docsCount = customer.identityDocuments?.length ?? 0;

  const rawMobile = customer.mobile || '';
  const rawEmail = customer.email || '';

  const displayMobile =
    rawMobile && !rawMobile.includes('@')
      ? rawMobile
      : rawEmail && !rawEmail.includes('@') && /^\+?[\d\s-]{6,}$/.test(rawEmail.trim())
      ? rawEmail
      : '—';

  const displayEmail =
    rawEmail && rawEmail.includes('@')
      ? rawEmail
      : rawMobile && rawMobile.includes('@')
      ? rawMobile
      : '—';

  return (
    <>
      {/* Mobile / Narrow Screen Backdrop */}
      <div
        onClick={toggleLeftSidebar}
        className="md:hidden fixed inset-0 bg-slate-900/30 backdrop-blur-[1px] z-30"
        aria-hidden="true"
      />

      <aside
        style={isDesktop ? { width: `${sidebarWidth}px` } : undefined}
        className={`fixed inset-y-0 left-0 z-40 w-72 max-w-[85vw] md:relative md:inset-auto md:z-10 bg-white/95 backdrop-blur-md border-r border-indigo-100/80 flex flex-col justify-start shrink-0 select-text shadow-[4px_0_24px_rgba(99,102,241,0.06)] ${
          isResizing ? 'transition-none' : 'transition-[width] duration-150 ease-out'
        }`}
      >
        <div className="flex-1 overflow-y-auto p-2.5 space-y-2 w-full">
          {/* Header */}
          <div className="flex items-center justify-between pb-2 border-b border-indigo-50 select-none">
            <div className="flex items-center space-x-2 min-w-0">
              <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
              <h2 className="text-xs font-bold text-slate-800 tracking-tight truncate">Customer Details</h2>
            </div>

            <div className="flex items-center space-x-1 shrink-0">
              {!isLoadingCustomer &&
                (customerMode === 'existing' ||
                  (customerMode === 'new' && Boolean(customer.name && customer.name !== '—'))) && (
                  <button
                    type="button"
                    onClick={() => setIsCustomerEditOpen(true)}
                    className="px-2 py-0.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 text-indigo-700 text-[10px] font-semibold flex items-center space-x-1 transition-colors cursor-pointer"
                    title="Edit Customer Details"
                  >
                    <Pencil className="w-2.5 h-2.5" />
                    <span>Edit</span>
                  </button>
                )}
              <button
                onClick={toggleLeftSidebar}
                className="p-1 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-indigo-50/70 transition-colors cursor-pointer shrink-0"
                title="Collapse Sidebar"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {isLoadingCustomer ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Loading...
            </div>
          ) : customerMode === 'new' && (!customer.name || customer.name === '—') ? (
            /* Option 1: Clean Minimalist New Customer Card */
            <div className="pt-4 pb-2 space-y-4">
              <div className="text-center space-y-2">
                <div className="w-11 h-11 mx-auto rounded-full bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center select-none">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">New Customer</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">No profile found</p>
                </div>
              </div>

              {(displayMobile !== '—' || displayEmail !== '—') && (
                <div className="space-y-1 text-[11px] bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-2">
                  {displayMobile !== '—' && (
                    <div className="flex justify-between items-center gap-2 py-0.5 group min-w-0">
                      <span className="text-slate-400 select-none shrink-0 text-[10px]">Mobile</span>
                      <div className="flex items-center justify-end space-x-1 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => copyToClipboard(displayMobile, 'mobile')}
                          className="hidden group-hover:inline-flex p-0.5 text-slate-400 hover:text-blue-600 cursor-pointer shrink-0"
                          title="Copy Mobile Number"
                        >
                          {copiedField === 'mobile' ? (
                            <Check className="w-2.5 h-2.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-2.5 h-2.5" />
                          )}
                        </button>
                        <span
                          onClick={() => copyToClipboard(displayMobile, 'mobile')}
                          className="font-semibold text-slate-800 font-mono truncate cursor-pointer hover:text-blue-600"
                          title={`${displayMobile} (Click to copy)`}
                        >
                          {displayMobile}
                        </span>
                      </div>
                    </div>
                  )}

                  {displayEmail !== '—' && (
                    <div className="flex justify-between items-center gap-2 py-0.5 group min-w-0">
                      <span className="text-slate-400 select-none shrink-0 text-[10px]">Email</span>
                      <div className="flex items-center justify-end space-x-1 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => copyToClipboard(displayEmail, 'email')}
                          className="hidden group-hover:inline-flex p-0.5 text-slate-400 hover:text-blue-600 cursor-pointer shrink-0"
                          title="Copy Email"
                        >
                          {copiedField === 'email' ? (
                            <Check className="w-2.5 h-2.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-2.5 h-2.5" />
                          )}
                        </button>
                        <span
                          onClick={() => copyToClipboard(displayEmail, 'email')}
                          className="font-medium text-slate-800 truncate cursor-pointer hover:text-blue-600"
                          title={`${displayEmail} (Click to copy)`}
                        >
                          {displayEmail}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsCustomerEditOpen(true)}
                className="w-full py-2 px-3 soft-btn-primary text-white rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add New Customer</span>
              </button>
            </div>
          ) : customerMode === 'new' ? (
            /* New Customer with Details Added */
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50/85 border border-slate-200/80">
                <div className="flex items-center space-x-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-indigo-100/90 border border-indigo-200/80 text-indigo-700 font-bold text-[11px] flex items-center justify-center shrink-0 select-none">
                    {customer.avatarInitials}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold text-slate-900 leading-snug truncate">
                      {customer.name}
                    </h3>
                    <span className="text-[10px] text-slate-500 font-medium">New Customer</span>
                  </div>
                </div>
              </div>

              <div className="space-y-1 text-[11px]">
                {displayMobile !== '—' && (
                  <div className="flex justify-between items-center gap-2 py-1 border-b border-slate-100/80 min-w-0">
                    <span className="text-slate-400 shrink-0 text-[10px]">Mobile</span>
                    <span className="font-semibold text-slate-800 font-mono truncate">{displayMobile}</span>
                  </div>
                )}
                {displayEmail !== '—' && (
                  <div className="flex justify-between items-center gap-2 py-1 border-b border-slate-100/80 min-w-0">
                    <span className="text-slate-400 shrink-0 text-[10px]">Email</span>
                    <span className="font-medium text-slate-800 truncate">{displayEmail}</span>
                  </div>
                )}
                {customer.nationality && (
                  <div className="flex justify-between items-center gap-2 py-1 border-b border-slate-100/80 min-w-0">
                    <span className="text-slate-400 shrink-0 text-[10px]">Nationality</span>
                    <span className="font-medium text-slate-800 truncate">{customer.nationality}</span>
                  </div>
                )}
                {(formatDob(customer.dateOfBirth) !== '—' || formatGender(customer.gender) !== '—') && (
                  <div className="flex justify-between items-center gap-2 py-1 border-b border-slate-100/80 min-w-0">
                    <span className="text-slate-400 shrink-0 text-[10px]">DOB / Gender</span>
                    <span className="font-medium text-slate-800 truncate">
                      {[
                        formatDob(customer.dateOfBirth) !== '—' ? formatDob(customer.dateOfBirth) : '',
                        formatGender(customer.gender) !== '—' ? formatGender(customer.gender) : '',
                      ]
                        .filter(Boolean)
                        .join(' • ')}
                    </span>
                  </div>
                )}
                {formattedAddress && (
                  <div className="py-1 border-b border-slate-100/80">
                    <span className="text-slate-400 text-[9px] flex items-center space-x-1">
                      <MapPin className="w-2.5 h-2.5 shrink-0" />
                      <span>Address</span>
                    </span>
                    <p className="text-[11px] font-medium text-slate-700 leading-snug break-words mt-0.5">
                      {formattedAddress}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : customerMode === 'idle' ? (
            /* Idle State (Before Any Lookup) */
            <div className="py-6 px-2 text-center space-y-3">
              <div className="w-10 h-10 mx-auto rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-100 text-indigo-500 flex items-center justify-center">
                <Search className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xs font-bold text-slate-800">No Customer Loaded</h3>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Search a customer by mobile number or email in the top bar to load their profile and history.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCustomerEditOpen(true)}
                className="w-full py-2 px-3 soft-btn-primary text-white rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add New Customer</span>
              </button>
            </div>
          ) : (
          <>
          {/* Profile Header Card */}
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50/85 border border-slate-200/80">
            <div className="flex items-center space-x-2.5 min-w-0 flex-1">
              <div className="w-8 h-8 rounded-full bg-indigo-100/90 border border-indigo-200/80 text-indigo-700 font-bold text-[11px] flex items-center justify-center shrink-0 select-none">
                {customer.avatarInitials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center space-x-1 group min-w-0">
                  <h3
                    className="text-xs font-bold text-slate-900 leading-snug truncate select-text cursor-pointer hover:text-indigo-700 transition-colors"
                    title={`${customer.name || ''} (Click to copy)`}
                    onClick={() => copyToClipboard(customer.name, 'name')}
                  >
                    {customer.name || '—'}
                  </h3>
                  {customer.name && customer.name !== '—' && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(customer.name, 'name')}
                      className="hidden group-hover:inline-flex p-0.5 text-slate-400 hover:text-indigo-600 transition-opacity cursor-pointer shrink-0"
                      title="Copy Name"
                    >
                      {copiedField === 'name' ? (
                        <Check className="w-2.5 h-2.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-2.5 h-2.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Core Profile Fields */}
          <div className="space-y-1 text-[11px]">
            {customer.id && customer.id !== '—' && (
              <div className="flex justify-between items-center gap-2 py-1 border-b border-slate-100/80 group min-w-0">
                <span className="text-slate-400 select-none shrink-0 text-[10px]">Customer ID</span>
                <div className="flex items-center justify-end space-x-1 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => copyToClipboard(customer.id, 'id')}
                    className="hidden group-hover:inline-flex p-0.5 text-slate-400 hover:text-blue-600 cursor-pointer shrink-0"
                    title="Copy Customer ID"
                  >
                    {copiedField === 'id' ? (
                      <Check className="w-2.5 h-2.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-2.5 h-2.5" />
                    )}
                  </button>
                  <span
                    onClick={() => copyToClipboard(customer.id, 'id')}
                    className="font-semibold text-slate-800 font-mono truncate select-text cursor-pointer hover:text-blue-600 transition-colors"
                    title={`${customer.id} (Click to copy)`}
                  >
                    {customer.id}
                  </span>
                </div>
              </div>
            )}

            {displayMobile && displayMobile !== '—' && (
              <div className="flex justify-between items-center gap-2 py-1 border-b border-slate-100/80 group min-w-0">
                <span className="text-slate-400 select-none shrink-0 text-[10px]">Mobile</span>
                <div className="flex items-center justify-end space-x-1 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => copyToClipboard(displayMobile, 'mobile')}
                    className="hidden group-hover:inline-flex p-0.5 text-slate-400 hover:text-blue-600 cursor-pointer shrink-0"
                    title="Copy Mobile Number"
                  >
                    {copiedField === 'mobile' ? (
                      <Check className="w-2.5 h-2.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-2.5 h-2.5" />
                    )}
                  </button>
                  <span
                    onClick={() => copyToClipboard(displayMobile, 'mobile')}
                    className="font-semibold text-slate-800 font-mono truncate select-text cursor-pointer hover:text-blue-600 transition-colors"
                    title={`${displayMobile} (Click to copy)`}
                  >
                    {displayMobile}
                  </span>
                </div>
              </div>
            )}

            {displayEmail && displayEmail !== '—' && (
              <div className="flex justify-between items-center gap-2 py-1 border-b border-slate-100/80 group min-w-0">
                <span className="text-slate-400 select-none shrink-0 text-[10px]">Email</span>
                <div className="flex items-center justify-end space-x-1 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => copyToClipboard(displayEmail, 'email')}
                    className="hidden group-hover:inline-flex p-0.5 text-slate-400 hover:text-blue-600 cursor-pointer shrink-0"
                    title="Copy Email"
                  >
                    {copiedField === 'email' ? (
                      <Check className="w-2.5 h-2.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-2.5 h-2.5" />
                    )}
                  </button>
                  <span
                    onClick={() => copyToClipboard(displayEmail, 'email')}
                    className="font-medium text-slate-800 truncate select-text cursor-pointer hover:text-blue-600 transition-colors"
                    title={`${displayEmail} (Click to copy)`}
                  >
                    {displayEmail}
                  </span>
                </div>
              </div>
            )}

            {formatCategory(customer.contactCategory) !== '—' && (
              <div className="flex justify-between items-center gap-2 py-1.5 border-b border-indigo-50/90 min-w-0">
                <span className="text-slate-400 select-none shrink-0 text-[10px]">Category</span>
                <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200/80 text-[10px] font-semibold truncate select-text">
                  {formatCategory(customer.contactCategory)}
                </span>
              </div>
            )}

            {(customer.locationName || customer.locationId) && (
              <div className="flex justify-between items-center gap-2 py-1 border-b border-slate-100/80 group min-w-0">
                <span className="text-slate-400 select-none shrink-0 text-[10px]">Location</span>
                <div className="flex items-center justify-end space-x-1 min-w-0 flex-1">
                  {customer.locationName && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(customer.locationName || '', 'loc')}
                      className="hidden group-hover:inline-flex p-0.5 text-slate-400 hover:text-blue-600 cursor-pointer shrink-0"
                      title="Copy Location"
                    >
                      {copiedField === 'loc' ? (
                        <Check className="w-2.5 h-2.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-2.5 h-2.5" />
                      )}
                    </button>
                  )}
                  <span
                    onClick={() => copyToClipboard(customer.locationName || (customer.locationId ? `ID ${customer.locationId}` : ''), 'loc')}
                    className="font-medium text-slate-800 truncate select-text cursor-pointer hover:text-blue-600 transition-colors"
                    title={`${customer.locationName || `ID ${customer.locationId}`} (Click to copy)`}
                  >
                    {customer.locationName || String(customer.locationId)}
                  </span>
                </div>
              </div>
            )}

            {(() => {
              const dobVal = formatDob(customer.dateOfBirth);
              const genderVal = formatGender(customer.gender);
              const dobGenderText = [
                dobVal !== '—' ? dobVal : '',
                genderVal !== '—' ? genderVal : '',
              ]
                .filter(Boolean)
                .join(' • ');
              const hasNat = Boolean(customer.nationality && customer.nationality !== '—');
              if (!hasNat && !dobGenderText) return null;
              return (
                <div className={`grid ${hasNat && dobGenderText ? 'grid-cols-2' : 'grid-cols-1'} gap-2 py-1 border-b border-slate-100/80`}>
                  {hasNat && (
                    <div className="min-w-0">
                      <span className="text-slate-400 block text-[9px] select-none">Nationality</span>
                      <span className="font-medium text-slate-800 truncate block select-text">
                        {customer.nationality}
                      </span>
                    </div>
                  )}
                  {dobGenderText && (
                    <div className={`${hasNat ? 'text-right' : ''} min-w-0`}>
                      <span className="text-slate-400 block text-[9px] select-none">DOB / Gender</span>
                      <span className="font-medium text-slate-800 truncate block select-text">
                        {dobGenderText}
                      </span>
                    </div>
                  )}
                </div>
              );
            })()}

            {docsCount > 0 && (
              <div className="flex justify-between items-center gap-2 py-1.5 border-b border-indigo-50/90">
                <span className="text-slate-400 select-none text-[10px]">Identity Docs</span>
                <button
                  type="button"
                  onClick={() => setIsDocDrawerOpen(true)}
                  className="px-2.5 py-0.5 rounded-full bg-sky-50 hover:bg-sky-100/80 border border-sky-200/90 text-[10px] font-semibold text-sky-700 flex items-center space-x-1 cursor-pointer shrink-0 transition-colors"
                  title="Click to view identity documents"
                >
                  <span>{docsCount} {docsCount === 1 ? 'Doc' : 'Docs'}</span>
                  <ExternalLink className="w-2.5 h-2.5 text-sky-600" />
                </button>
              </div>
            )}

            {/* Address */}
            {formattedAddress && formattedAddress !== '—' && (
              <div className="py-1.5 border-b border-indigo-50/90 group">
                <div className="flex items-center justify-between text-slate-400 text-[9px]">
                  <div className="flex items-center space-x-1 select-none">
                    <MapPin className="w-2.5 h-2.5 text-rose-400 shrink-0" />
                    <span>Address</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(formattedAddress, 'addr')}
                    className="hidden group-hover:inline-flex p-0.5 text-slate-400 hover:text-indigo-600 cursor-pointer shrink-0"
                    title="Copy Address"
                  >
                    {copiedField === 'addr' ? (
                      <Check className="w-2.5 h-2.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-2.5 h-2.5" />
                    )}
                  </button>
                </div>
                <p
                  onClick={() => copyToClipboard(formattedAddress, 'addr')}
                  className="text-[11px] font-medium text-slate-700 leading-snug break-words mt-0.5 select-text cursor-pointer hover:text-indigo-600 transition-colors"
                  title={`${formattedAddress} (Click to copy)`}
                >
                  {formattedAddress}
                </p>
              </div>
            )}

            {/* Contact Cards */}
            {cards.length > 0 && (
              <div className="py-1.5 border-b border-indigo-50/90">
                <div className="flex items-center justify-between text-slate-400 text-[9px] mb-1.5">
                  <span className="flex items-center space-x-1">
                    <CreditCard className="w-3 h-3 text-indigo-400 shrink-0" />
                    <span>Saved Cards</span>
                  </span>
                  <span className="px-1.5 py-0.2 rounded-full bg-indigo-50 text-indigo-600 font-bold text-[9px]">
                    {cards.length}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {cards.map((card, idx) => (
                    <div
                      key={card.id ?? idx}
                      className="flex items-center justify-between gap-1.5 bg-gradient-to-r from-indigo-50/60 to-sky-50/50 border border-indigo-200/70 rounded-xl px-2.5 py-1.5 text-[10px]"
                    >
                      <div className="min-w-0 truncate">
                        <span className="font-mono font-bold text-slate-800">
                          •••• {card.cardNoLastFourDigits}
                        </span>
                        <span className="text-indigo-600/80 ml-1.5 font-medium truncate">
                          {card.bankName || card.nameOnCard || ''}
                        </span>
                      </div>
                      <div className="flex items-center shrink-0">
                        <span className="font-mono font-semibold text-indigo-700 bg-white border border-indigo-100 rounded-md px-1.5 py-0.5 text-[9px]">
                          {formatExpiry(card.expiry)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Rentals */}
            {customer.activeRentalNo && (
              <div className="flex justify-between items-center gap-2 py-1.5 border-b border-indigo-50/90 min-w-0">
                <span className="text-slate-400 shrink-0 text-[10px]">Active Rental</span>
                <button
                  onClick={() => setActiveNavTab('rentals')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200/90 font-mono font-semibold text-[10px] text-emerald-700 truncate cursor-pointer transition-colors"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>{customer.activeRentalNo}</span>
                </button>
              </div>
            )}

            {customer.previousRentalNo && (
              <div className="flex justify-between items-center gap-2 py-1.5 border-b border-indigo-50/90 min-w-0">
                <span className="text-slate-400 shrink-0 text-[10px]">Previous Rental</span>
                <button
                  onClick={() => setActiveNavTab('billing')}
                  className="px-2.5 py-0.5 rounded-full bg-slate-100/90 hover:bg-indigo-50 border border-slate-200/80 hover:border-indigo-200 font-mono font-semibold text-[10px] text-slate-700 hover:text-indigo-700 truncate cursor-pointer transition-colors"
                >
                  {customer.previousRentalNo}
                </button>
              </div>
            )}
          </div>
          </>
          )}
        </div>

        {/* Draggable Resize Handle (Desktop) */}
        <div
          onMouseDown={startResizing}
          onDoubleClick={resetWidth}
          title="Drag to resize sidebar (double-click to reset)"
          className={`hidden md:block absolute top-0 right-0 w-1.5 h-full cursor-col-resize z-20 transition-colors ${
            isResizing ? 'bg-blue-500/70' : 'hover:bg-blue-400/50 bg-transparent'
          }`}
        />
      </aside>
    </>
  );
};
