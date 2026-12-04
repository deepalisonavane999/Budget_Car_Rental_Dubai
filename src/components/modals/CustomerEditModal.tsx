import React, { useState, useEffect } from 'react';
import { X, Check, CreditCard, UserPlus } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const CustomerEditModal: React.FC = () => {
  const {
    customer,
    customerMode,
    customerCards,
    updateCustomer,
    saveCustomerContactCards,
    isCustomerEditOpen,
    setIsCustomerEditOpen,
  } = useWorkspace();

  const isNewCustomerMode = customerMode !== 'existing';
  const hasExistingDraftName = Boolean(customer.name && customer.name !== '—');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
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

  useEffect(() => {
    if (!isCustomerEditOpen) return;

    const cleanName = customer.name && customer.name !== '—' ? customer.name.trim() : '';
    const nameParts = cleanName ? cleanName.split(/\s+/) : [];

    setFirstName(customer.firstName || nameParts[0] || '');
    setLastName(customer.lastName || (nameParts.length > 1 ? nameParts.slice(1).join(' ') : ''));
    setMobile(customer.mobile && customer.mobile !== '—' ? customer.mobile : '');
    setEmail(customer.email && customer.email !== '—' ? customer.email : '');
    setNationality(customer.nationality || '');
    setDateOfBirth(customer.dateOfBirth ? customer.dateOfBirth.split('T')[0] : '');
    setGender(customer.gender || 1);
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
  }, [customer, customerCards, isCustomerEditOpen, isNewCustomerMode]);

  if (!isCustomerEditOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
    updateCustomer({
      firstName: firstName.trim() || null,
      lastName: lastName.trim() || null,
      name: fullName || '—',
      avatarInitials: getInitials(fullName),
      mobile: mobile.trim() || '—',
      email: email.trim() || '—',
      nationality: nationality.trim() || null,
      dateOfBirth: dateOfBirth.trim() || null,
      gender,
      address: {
        ...customer.address,
        addressLine1: addressLine1.trim() || null,
        city: city.trim() || null,
        state: stateVal.trim() || null,
        country: country.trim() || null,
        zipCode: zipCode.trim() || null,
      },
    });

    if (!isNewCustomerMode && cardLast4.trim()) {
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

    setSaving(false);
    setIsCustomerEditOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-2xs p-4 select-none">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden animate-fade-in">
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {isNewCustomerMode && <UserPlus className="w-4 h-4 text-blue-600" />}
            <h3 className="font-bold text-slate-800 text-sm">
              {isNewCustomerMode
                ? hasExistingDraftName
                  ? 'Edit Customer Details'
                  : 'Add New Customer'
                : 'Edit Customer Details'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setIsCustomerEditOpen(false)}
            className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-2.5 text-xs">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-0.5">
                First Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="First name"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-0.5">
                Last Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Last name"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-0.5">
                Mobile Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="Mobile number"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md text-xs font-mono focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-0.5">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block font-semibold text-slate-700 mb-0.5">Nationality</label>
              <input
                type="text"
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                placeholder="Nationality"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-0.5">Date of Birth</label>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full px-2 py-1.5 border border-slate-300 rounded-md text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-0.5">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(Number(e.target.value))}
                className="w-full px-2 py-1.5 border border-slate-300 rounded-md text-xs bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value={1}>Male</option>
                <option value={2}>Female</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-0.5">Address</label>
            <input
              type="text"
              value={addressLine1}
              onChange={(e) => setAddressLine1(e.target.value)}
              placeholder="Street address"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-0.5">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-0.5">State / Emirate</label>
              <input
                type="text"
                value={stateVal}
                onChange={(e) => setStateVal(e.target.value)}
                placeholder="State / Emirate"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-0.5">Country</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Country"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-0.5">Zip Code</label>
              <input
                type="text"
                value={zipCode}
                onChange={(e) => setZipCode(e.target.value)}
                placeholder="Zip code"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md text-xs font-mono focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Payment Card section (Existing customers only — requires contactId) */}
          {!isNewCustomerMode && (
            <div className="p-2.5 bg-slate-50 rounded-md border border-slate-200 space-y-2">
              <div className="flex items-center space-x-1.5 text-[11px] font-bold text-slate-700">
                <CreditCard className="w-3.5 h-3.5 text-blue-600" />
                <span>Payment Card</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Last 4 Digits</label>
                  <input
                    type="text"
                    maxLength={4}
                    value={cardLast4}
                    onChange={(e) => setCardLast4(e.target.value)}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-[11px] font-mono bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Bank Name</label>
                  <input
                    type="text"
                    value={cardBank}
                    onChange={(e) => setCardBank(e.target.value)}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-[11px] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Expiry</label>
                  <input
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    placeholder="YYYY-MM-DD"
                    className="w-full px-2 py-1 border border-slate-300 rounded text-[11px] font-mono bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end space-x-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCustomerEditOpen(false)}
              className="px-3.5 py-1.5 border border-slate-300 hover:bg-slate-50 rounded-md text-slate-700 font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-60 text-white rounded-md font-semibold flex items-center space-x-1.5 shadow-xs cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>
                {saving
                  ? 'Loading...'
                  : isNewCustomerMode
                  ? hasExistingDraftName
                    ? 'Save Customer'
                    : 'Add Customer'
                  : 'Save Changes'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
