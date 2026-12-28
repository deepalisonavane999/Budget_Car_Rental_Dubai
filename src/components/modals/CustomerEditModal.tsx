import React, { useState, useEffect, useRef } from 'react';
import { X, Check, UserPlus, AlertCircle, User, CheckCircle2, Building2, MapPin } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { validatePhoneNumber } from '../../utils/phoneValidation';

export const CustomerEditModal: React.FC = () => {
  const {
    customer,
    customerMode,
    customerCards,
    locations,
    fetchLocations,
    createCustomerContact,
    updateCustomerContact,
    saveCustomerContactCards,
    isCustomerEditOpen,
    setIsCustomerEditOpen,
  } = useWorkspace();

  const numericCustomerId =
    customer.id && customer.id !== '—'
      ? parseInt(String(customer.id).replace(/\D/g, ''), 10)
      : 0;
  const isNewCustomerMode = customerMode !== 'existing' || !numericCustomerId;

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [locationId, setLocationId] = useState<string>('');
  const [nationality, setNationality] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<number>(1);
  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateVal, setStateVal] = useState('');
  const [country, setCountry] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [cardLast4, setCardLast4] = useState('');
  const [cardBank, setCardBank] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const firstNameRef = useRef<HTMLInputElement>(null);
  const lastNameRef = useRef<HTMLInputElement>(null);
  const dobRef = useRef<HTMLInputElement>(null);
  const mobileRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const locationRef = useRef<HTMLSelectElement>(null);
  const nationalityRef = useRef<HTMLInputElement>(null);
  const cityRef = useRef<HTMLInputElement>(null);

  const focusField = (ref: React.RefObject<HTMLElement | null>) => {
    const el = ref.current;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus();
    }
  };

  useEffect(() => {
    if (!isCustomerEditOpen) return;

    setErrorMsg(null);
    setFieldErrors({});
    if (locations.length === 0) {
      fetchLocations();
    }

    const cleanName = customer.name && customer.name !== '—' ? customer.name.trim() : '';
    const nameParts = cleanName ? cleanName.split(/\s+/) : [];

    setFirstName(customer.firstName || nameParts[0] || '');
    setLastName(customer.lastName || (nameParts.length > 1 ? nameParts.slice(1).join(' ') : ''));
    setMobile(customer.mobile && customer.mobile !== '—' ? customer.mobile : '');
    setEmail(customer.email && customer.email !== '—' ? customer.email : '');
    setLocationId(customer.locationId ? String(customer.locationId) : '');
    setNationality(customer.nationality || '');
    const parsedDob = customer.dateOfBirth ? customer.dateOfBirth.split('T')[0] : '';
    setDateOfBirth(parsedDob);
    setGender(customer.gender === 2 ? 2 : 1);
    setAddressLine1(customer.address?.addressLine1 || '');
    setCity(customer.address?.city || '');
    setStateVal(customer.address?.state || '');
    setCountry(customer.address?.country || '');
    setZipCode(customer.address?.zipCode || '');

    const cards = customer.contactCards ?? customerCards;
    if (!isNewCustomerMode && cards && cards[0]) {
      setCardLast4(cards[0].cardNoLastFourDigits || '');
      setCardBank(cards[0].bankName || '');
      setCardExpiry(cards[0].expiry?.split('T')[0] || '');
    } else {
      setCardLast4('');
      setCardBank('');
      setCardExpiry('');
    }
  }, [customer, customerCards, isCustomerEditOpen, isNewCustomerMode, locations.length, fetchLocations]);

  if (!isCustomerEditOpen) return null;

  const formatAgentError = (rawMsg?: string | null): { message: string; field?: 'email' | 'mobile' } => {
    const raw = (rawMsg || '').trim();
    const lower = raw.toLowerCase();

    if (lower.includes('email') && (lower.includes('exist') || lower.includes('duplicate') || lower.includes('already') || lower.includes('taken'))) {
      return { message: 'This email address already exists for another customer.', field: 'email' };
    }
    if ((lower.includes('mobile') || lower.includes('phone')) && (lower.includes('exist') || lower.includes('duplicate') || lower.includes('already') || lower.includes('taken'))) {
      return { message: 'This mobile number already exists for another customer.', field: 'mobile' };
    }
    if (lower.includes('email') && lower.includes('invalid')) {
      return { message: 'Please enter a valid email address.', field: 'email' };
    }
    if ((lower.includes('mobile') || lower.includes('phone')) && lower.includes('invalid')) {
      return { message: 'Please enter a valid mobile number.', field: 'mobile' };
    }
    if (lower.startsWith('http 5') || lower.includes('network') || lower.includes('failed to fetch') || lower.includes('timeout')) {
      return { message: 'Could not reach the system right now. Please try again.' };
    }

    const cleaned = raw
      .replace(/^failed to (create|update) (contact|customer)\s*[:\-–]\s*/i, '')
      .replace(/^(error|exception)\s*[:\-–]\s*/i, '')
      .trim();

    return {
      message: cleaned || 'Unable to save customer details right now. Please try again.',
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});

    const errors: Record<string, string> = {};
    let firstInvalidRef: React.RefObject<HTMLElement | null> | null = null;
    const setErr = (key: string, msg: string, ref: React.RefObject<HTMLElement | null>) => {
      errors[key] = msg;
      if (!firstInvalidRef) firstInvalidRef = ref;
    };

    if (!firstName.trim()) {
      setErr('firstName', 'First name is required.', firstNameRef);
    }
    if (!lastName.trim()) {
      setErr('lastName', 'Last name is required.', lastNameRef);
    }

    if (!dateOfBirth.trim()) {
      setErr('dateOfBirth', 'Date of birth is required.', dobRef);
    } else {
      const dobDate = new Date(`${dateOfBirth.trim()}T00:00:00`);
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const minAdultDate = new Date(now.getFullYear() - 18, now.getMonth(), now.getDate());
      if (Number.isNaN(dobDate.getTime()) || dobDate > todayStart) {
        setErr('dateOfBirth', 'Date of birth cannot be in the future.', dobRef);
      } else if (dobDate > minAdultDate) {
        setErr('dateOfBirth', 'Customer must be at least 18 years old.', dobRef);
      }
    }

    const mobileError = validatePhoneNumber(mobile, {
      required: true,
      requiredMessage: 'Mobile number is required.',
    });
    if (mobileError) {
      setErr('mobile', mobileError, mobileRef);
    }

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErr('email', 'Please enter a valid email address.', emailRef);
    }

    const parsedLocationId = Number(locationId);
    if (!parsedLocationId || parsedLocationId <= 0) {
      setErr('locationId', 'Please select a branch / location.', locationRef);
    }

    if (!nationality.trim()) {
      setErr('nationality', 'Nationality is required.', nationalityRef);
    }

    if (!city.trim()) {
      setErr('city', 'City is required.', cityRef);
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setErrorMsg(Object.values(errors)[0]);
      if (firstInvalidRef) {
        focusField(firstInvalidRef);
      }
      return;
    }

    const formattedDob = dateOfBirth.trim()
      ? dateOfBirth.includes('T')
        ? dateOfBirth.trim()
        : `${dateOfBirth.trim()}T00:00:00`
      : null;

    const basePayload = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      mobileNo: mobile.trim(),
      locationId: parsedLocationId,
      nationality: nationality.trim() || null,
      dateOfBirth: formattedDob,
      gender,
      address: {
        addressLine1: addressLine1.trim() || '',
        city: city.trim() || '',
        country: country.trim() || '',
        zipCode: zipCode.trim() || '',
        state: stateVal.trim() || '',
      },
    };

    setSaving(true);
    try {
      if (isNewCustomerMode) {
        const res = await createCustomerContact(basePayload);
        if (!res.success) {
          const friendly = formatAgentError(res.message);
          setErrorMsg(friendly.message);
          if (friendly.field === 'email') {
            setFieldErrors((prev) => ({ ...prev, email: friendly.message }));
            focusField(emailRef);
          } else if (friendly.field === 'mobile') {
            setFieldErrors((prev) => ({ ...prev, mobile: friendly.message }));
            focusField(mobileRef);
          }
          return;
        }
        setIsCustomerEditOpen(false);
      } else {
        const res = await updateCustomerContact({
          id: numericCustomerId,
          ...basePayload,
        });
        if (!res.success) {
          const friendly = formatAgentError(res.message);
          setErrorMsg(friendly.message);
          if (friendly.field === 'email') {
            setFieldErrors((prev) => ({ ...prev, email: friendly.message }));
            focusField(emailRef);
          } else if (friendly.field === 'mobile') {
            setFieldErrors((prev) => ({ ...prev, mobile: friendly.message }));
            focusField(mobileRef);
          }
          return;
        }

        if (cardLast4.trim()) {
          const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
          await saveCustomerContactCards([
            {
              id: customerCards[0]?.id ?? null,
              type: customerCards[0]?.type ?? 1,
              cardNoLastFourDigits: cardLast4,
              expiry: cardExpiry || '2030-12-31',
              nameOnCard: fullName,
              bankName: cardBank || null,
            },
          ]);
        }

        setIsCustomerEditOpen(false);
      }
    } catch (err: any) {
      setErrorMsg(formatAgentError(err?.message).message);
    } finally {
      setSaving(false);
    }
  };

  const baseInputCls =
    'w-full px-3 py-2 bg-white border rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 transition-all';
  const getInputCls = (field?: string) =>
    field && fieldErrors[field]
      ? `${baseInputCls} border-rose-400 bg-rose-50/20 focus:ring-rose-100 focus:border-rose-400`
      : `${baseInputCls} border-slate-200/90 hover:border-indigo-200 focus:ring-indigo-100 focus:border-indigo-400`;
  const inputCls = getInputCls();
  const maxAdultIso = (() => {
    const d = new Date();
    const y = d.getFullYear() - 18;
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  })();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 select-none">
      <div className="bg-white rounded-2xl shadow-[0_24px_60px_rgba(79,70,229,0.16)] border border-indigo-100/90 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-fade-in">
        {/* Soft Pastel Frosted Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-indigo-50/90 via-purple-50/35 to-sky-50/75 border-b border-indigo-100/80 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-[0_4px_12px_rgba(79,70,229,0.28)] shrink-0">
              {isNewCustomerMode ? (
                <UserPlus className="w-4 h-4" />
              ) : (
                <User className="w-4 h-4" />
              )}
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm tracking-tight leading-tight">
                {isNewCustomerMode ? 'Add New Customer' : 'Edit Customer Details'}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {isNewCustomerMode ? (
                  'Create a new customer profile'
                ) : (
                  <>
                    Customer Profile • Customer ID{' '}
                    <span className="font-mono font-semibold text-indigo-600">{numericCustomerId}</span>
                  </>
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsCustomerEditOpen(false)}
            className="w-8 h-8 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-100 text-slate-500 hover:text-indigo-700 flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form id="customer-edit-form" onSubmit={handleSubmit} noValidate className="p-4 space-y-3.5 text-xs overflow-y-auto flex-1 bg-slate-50/40">
          {/* Section 1: Personal Identity */}
          <div className="bg-white border border-indigo-100/90 rounded-2xl p-4 shadow-[0_2px_12px_rgba(99,102,241,0.04)] space-y-3">
            <div className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-600">
              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              <span>Personal Identity</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  First Name <span className="text-rose-500">*</span>
                </label>
                <input
                  ref={firstNameRef}
                  type="text"
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    if (fieldErrors.firstName) {
                      setFieldErrors((prev) => ({ ...prev, firstName: '' }));
                      setErrorMsg(null);
                    }
                  }}
                  placeholder="First name"
                  className={getInputCls('firstName')}
                  required
                />
                {fieldErrors.firstName && (
                  <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.firstName}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Last Name <span className="text-rose-500">*</span>
                </label>
                <input
                  ref={lastNameRef}
                  type="text"
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                    if (fieldErrors.lastName) {
                      setFieldErrors((prev) => ({ ...prev, lastName: '' }));
                      setErrorMsg(null);
                    }
                  }}
                  placeholder="Last name"
                  className={getInputCls('lastName')}
                  required
                />
                {fieldErrors.lastName && (
                  <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.lastName}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Date of Birth <span className="text-rose-500">*</span>
                </label>
                <input
                  ref={dobRef}
                  type="date"
                  max={maxAdultIso}
                  value={dateOfBirth}
                  onChange={(e) => {
                    setDateOfBirth(e.target.value);
                    if (fieldErrors.dateOfBirth) {
                      setFieldErrors((prev) => ({ ...prev, dateOfBirth: '' }));
                      setErrorMsg(null);
                    }
                  }}
                  className={getInputCls('dateOfBirth')}
                  required
                />
                {fieldErrors.dateOfBirth && (
                  <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.dateOfBirth}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Gender</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(Number(e.target.value))}
                  className={`${inputCls} cursor-pointer`}
                >
                  <option value={1}>Male</option>
                  <option value={2}>Female</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Contact & Branch Assignment */}
          <div className="bg-white border border-indigo-100/90 rounded-2xl p-4 shadow-[0_2px_12px_rgba(99,102,241,0.04)] space-y-3">
            <div className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-600">
              <Building2 className="w-3.5 h-3.5 text-sky-500 shrink-0" />
              <span>Contact &amp; Branch Assignment</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Mobile Number <span className="text-rose-500">*</span>
                </label>
                <input
                  ref={mobileRef}
                  type="text"
                  value={mobile}
                  onChange={(e) => {
                    setMobile(e.target.value);
                    if (fieldErrors.mobile) {
                      setFieldErrors((prev) => ({ ...prev, mobile: '' }));
                      setErrorMsg(null);
                    }
                  }}
                  placeholder="Mobile number"
                  className={`${getInputCls('mobile')} font-mono`}
                  required
                />
                {fieldErrors.mobile && (
                  <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.mobile}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <input
                  ref={emailRef}
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: '' }));
                      setErrorMsg(null);
                    }
                  }}
                  placeholder="Email address"
                  className={getInputCls('email')}
                  required
                />
                {fieldErrors.email && (
                  <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Branch / Location <span className="text-rose-500">*</span>
                </label>
                <select
                  ref={locationRef}
                  value={locationId}
                  onChange={(e) => {
                    setLocationId(e.target.value);
                    if (fieldErrors.locationId) {
                      setFieldErrors((prev) => ({ ...prev, locationId: '' }));
                      setErrorMsg(null);
                    }
                  }}
                  className={`${getInputCls('locationId')} cursor-pointer`}
                  required
                >
                  <option value="">Select branch</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.locationId && (
                  <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.locationId}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Nationality <span className="text-rose-500">*</span>
                </label>
                <input
                  ref={nationalityRef}
                  type="text"
                  value={nationality}
                  onChange={(e) => {
                    setNationality(e.target.value);
                    if (fieldErrors.nationality) {
                      setFieldErrors((prev) => ({ ...prev, nationality: '' }));
                      setErrorMsg(null);
                    }
                  }}
                  placeholder="Nationality"
                  className={getInputCls('nationality')}
                  required
                />
                {fieldErrors.nationality && (
                  <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.nationality}</p>
                )}
              </div>
            </div>
          </div>

          {/* Section 3: Address */}
          <div className="bg-white border border-indigo-100/90 rounded-2xl p-4 shadow-[0_2px_12px_rgba(99,102,241,0.04)] space-y-3">
            <div className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-purple-600">
              <MapPin className="w-3.5 h-3.5 text-purple-500 shrink-0" />
              <span>Address</span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Address Line 1</label>
              <input
                type="text"
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
                placeholder="Street address"
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  City <span className="text-rose-500">*</span>
                </label>
                <input
                  ref={cityRef}
                  type="text"
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    if (fieldErrors.city) {
                      setFieldErrors((prev) => ({ ...prev, city: '' }));
                      setErrorMsg(null);
                    }
                  }}
                  placeholder="City"
                  className={getInputCls('city')}
                  required
                />
                {fieldErrors.city && (
                  <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.city}</p>
                )}
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">State / Emirate</label>
                <input
                  type="text"
                  value={stateVal}
                  onChange={(e) => setStateVal(e.target.value)}
                  placeholder="State / Emirate"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Country</label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="Country"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Zip Code</label>
                <input
                  type="text"
                  value={zipCode}
                  onChange={(e) => setZipCode(e.target.value)}
                  placeholder="Zip code"
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>
          </div>
        </form>

        {/* Pinned Frosted Footer (with always-visible full-width error banner) */}
        <div className="px-5 py-3 bg-white border-t border-indigo-100/80 space-y-2.5 shrink-0 text-xs">
          {errorMsg && (
            <div className="px-3.5 py-2 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-start space-x-2 text-[11px] font-medium leading-snug">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
          <div className="flex items-center justify-end space-x-2">
            <button
              type="button"
              onClick={() => setIsCustomerEditOpen(false)}
              className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-700 font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="customer-edit-form"
              disabled={saving}
              className="px-5 py-2 soft-btn-primary disabled:opacity-60 text-white rounded-xl font-semibold flex items-center space-x-1.5 transition-all cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>
                {saving
                  ? 'Loading...'
                  : isNewCustomerMode
                  ? 'Add Customer'
                  : 'Save Changes'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
