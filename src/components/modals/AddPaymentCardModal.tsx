import React, { useState, useEffect } from 'react';
import {
  X,
  CreditCard,
  ShieldCheck,
  Edit2,
  CheckCircle2,
  Loader2,
  ArrowLeft,
  Building,
  User,
  Calendar,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';

export const AddPaymentCardModal: React.FC = () => {
  const {
    customer,
    customerCards,
    saveCustomerContactCards,
    isAddCardOpen,
    setIsAddCardOpen,
    editingCard,
  } = useWorkspace();

  const [activeTab, setActiveTab] = useState<'view' | 'edit'>('view');
  const [cardNumber, setCardNumber] = useState('');
  const [nameOnCard, setNameOnCard] = useState('');
  const [expiryMonth, setExpiryMonth] = useState('12');
  const [expiryYear, setExpiryYear] = useState('2029');
  const [bankName, setBankName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    if (editingCard) {
      setNameOnCard(editingCard.nameOnCard || customer.name || '');
      setBankName(editingCard.bankName || '');
      setCardNumber(editingCard.cardNo || '');
      if (editingCard.expiry) {
        const d = new Date(editingCard.expiry);
        if (!Number.isNaN(d.getTime())) {
          setExpiryMonth(String(d.getMonth() + 1).padStart(2, '0'));
          setExpiryYear(String(d.getFullYear()));
        } else {
          const parts = editingCard.expiry.split('-');
          if (parts.length >= 2) {
            setExpiryYear(parts[0]);
            setExpiryMonth(parts[1]);
          }
        }
      }
      setActiveTab('view');
      setFeedback(null);
    }
  }, [editingCard, isAddCardOpen, customer.name]);

  if (!isAddCardOpen || !editingCard) return null;

  const handleCardNumberChange = (val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, 16);
    const formatted = clean.replace(/(\d{4})/g, '$1 ').trim();
    setCardNumber(formatted);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawNumber = cardNumber.replace(/\s+/g, '');
    if (rawNumber && rawNumber.length < 15) {
      setFeedback({
        success: false,
        message: 'If updating card number, please enter 15 or 16 digits.',
      });
      return;
    }
    if (!nameOnCard.trim()) {
      setFeedback({
        success: false,
        message: 'Please enter the cardholder name.',
      });
      return;
    }

    setFeedback(null);
    setIsSubmitting(true);

    const lastFour = rawNumber ? rawNumber.slice(-4) : editingCard.cardNoLastFourDigits;
    const expiryDate = `${expiryYear}-${expiryMonth.padStart(2, '0')}-23`;

    const updatedCard = {
      ...editingCard,
      id: editingCard.id,
      type: editingCard.type ?? 1,
      cardNoLastFourDigits: lastFour,
      expiry: expiryDate,
      nameOnCard: nameOnCard.trim(),
      bankName: bankName.trim() || editingCard.bankName || 'Issuing Bank',
      cardNo: rawNumber || editingCard.cardNo || `400000000000${lastFour}`,
    };

    const updatedList = customerCards.map((c) =>
      c.id === editingCard.id ? updatedCard : c
    );

    // Calls UpdateCustomerContactCards in ERP
    await saveCustomerContactCards(updatedList);
    setIsSubmitting(false);

    setFeedback({
      success: true,
      message: 'Card details saved successfully',
    });
    setTimeout(() => {
      setActiveTab('view');
      setFeedback(null);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-2xs p-4 select-text animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-blue-700 to-indigo-700 text-white flex items-center justify-between shadow-xs shrink-0">
          <div className="flex items-center space-x-2">
            <CreditCard className="w-4 h-4 text-white" />
            <h3 className="font-bold text-sm tracking-tight">
              {activeTab === 'view' ? 'Card Details' : 'Update Card Details'}
            </h3>
            <span className="text-[10px] font-mono bg-white/20 text-white px-2 py-0.5 rounded font-medium">
              Card ID #{editingCard.id ?? '—'}
            </span>
          </div>
          <button
            onClick={() => setIsAddCardOpen(false)}
            className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status / Feedback Banner */}
        {feedback && feedback.success && (
          <div className="mx-5 mt-3 p-2.5 rounded-xl border flex items-center space-x-2 text-xs animate-fade-in bg-emerald-50 border-emerald-200 text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold text-[11px]">{feedback.message}</span>
          </div>
        )}

        {/* Mode 1: VIEW CARD (Default) */}
        {activeTab === 'view' ? (
          <div className="p-5 space-y-4">
            {/* Card Metadata Details Table */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs space-y-3">
              <div className="flex justify-between items-center text-slate-600">
                <span className="text-slate-400 flex items-center space-x-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-blue-600" />
                  <span>Card Number:</span>
                </span>
                <span className="font-mono font-bold text-slate-900 tracking-wider">
                  •••• •••• •••• {editingCard.cardNoLastFourDigits}
                </span>
              </div>

              <div className="flex justify-between items-center text-slate-600">
                <span className="text-slate-400 flex items-center space-x-1.5">
                  <User className="w-3.5 h-3.5 text-blue-600" />
                  <span>Cardholder:</span>
                </span>
                <span className="font-semibold text-slate-900">{nameOnCard || customer.name || '—'}</span>
              </div>

              <div className="flex justify-between items-center text-slate-600">
                <span className="text-slate-400 flex items-center space-x-1.5">
                  <Building className="w-3.5 h-3.5 text-blue-600" />
                  <span>Issuing Bank:</span>
                </span>
                <span className="font-semibold text-slate-900">{bankName || editingCard.bankName || '—'}</span>
              </div>

              <div className="flex justify-between items-center text-slate-600">
                <span className="text-slate-400 flex items-center space-x-1.5">
                  <Calendar className="w-3.5 h-3.5 text-blue-600" />
                  <span>Expiry Date:</span>
                </span>
                <span className="font-mono font-bold text-slate-900">
                  {editingCard.expiry ? editingCard.expiry.split('T')[0] : `${expiryYear}-${expiryMonth}-23`}
                </span>
              </div>
            </div>

            {/* Footer Action Buttons */}
            <div className="flex items-center justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveTab('edit')}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center space-x-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Update Card</span>
              </button>
            </div>
          </div>
        ) : (
          /* Mode 2: UPDATE CARD FORM (Calls UpdateCustomerContactCards) */
          <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
            {/* Cardholder Name */}
            <div>
              <label className="block font-bold text-slate-700 uppercase text-[10px] tracking-wide mb-1">
                Name on Card <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={nameOnCard}
                onChange={(e) => setNameOnCard(e.target.value)}
                placeholder="Full name as printed on card"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold focus:ring-2 focus:ring-blue-100 focus:border-blue-500 uppercase"
                required
              />
            </div>

            {/* Expiry & Bank */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] tracking-wide mb-1">
                  Expiry Month / Year <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={expiryMonth}
                    onChange={(e) => setExpiryMonth(e.target.value)}
                    className="px-2 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold bg-slate-50 focus:ring-2 focus:ring-blue-100 focus:border-blue-500 cursor-pointer"
                  >
                    {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                  <select
                    value={expiryYear}
                    onChange={(e) => setExpiryYear(e.target.value)}
                    className="px-2 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold bg-slate-50 focus:ring-2 focus:ring-blue-100 focus:border-blue-500 cursor-pointer"
                  >
                    {['2026', '2027', '2028', '2029', '2030', '2031', '2032', '2033', '2034'].map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] tracking-wide mb-1">
                  Issuing Bank
                </label>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="e.g. Emirates NBD, HBL, UBL"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Optional Card Number update */}
            <div>
              <label className="block font-bold text-slate-700 uppercase text-[10px] tracking-wide mb-1">
                New Card Number <span className="text-slate-400 font-normal lowercase">(optional — leave blank to keep •••• {editingCard.cardNoLastFourDigits})</span>
              </label>
              <input
                type="text"
                value={cardNumber}
                onChange={(e) => handleCardNumberChange(e.target.value)}
                placeholder={`•••• •••• •••• ${editingCard.cardNoLastFourDigits}`}
                maxLength={19}
                className="w-full px-3 py-1.5 font-mono border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-100 focus:border-blue-500 tracking-wider"
              />
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex items-center justify-between border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveTab('view')}
                className="px-3.5 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold flex items-center space-x-1 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to View</span>
              </button>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setIsAddCardOpen(false)}
                  className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg text-xs font-bold flex items-center space-x-1.5 shadow-xs transition-all cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Updating in ERP...</span>
                    </>
                  ) : (
                    <span>Save &amp; Update Card</span>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
