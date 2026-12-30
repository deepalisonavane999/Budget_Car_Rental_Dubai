import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, ShieldAlert, RotateCcw, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { apiService, TrafficFineItem } from '../../services/apiService';
import { Badge } from '../common/Badge';
import { useDebouncedCallback } from '../../hooks/useDebounce';

const PAGE_SIZE = 25;

export const TrafficFinesView: React.FC = () => {
  const { customer, agreementResults } = useWorkspace();
  const activeCustomerId =
    customer.id && customer.id !== '—'
      ? parseInt(String(customer.id).replace(/\D/g, ''), 10) || undefined
      : undefined;
  const [agreementNo, setAgreementNo] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [fines, setFines] = useState<TrafficFineItem[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [isAgrDropdownOpen, setIsAgrDropdownOpen] = useState(false);
  const agrDropdownRef = useRef<HTMLDivElement>(null);
  const requestSeqRef = useRef(0);

  const customerAgreements = useMemo(() => {
    const seen = new Set<string>();
    const list: { agreementNo: string; plateNo: string; status: string }[] = [];
    for (const agr of agreementResults) {
      const aNo = (agr.agreementNo || '').trim();
      if (aNo && !seen.has(aNo.toLowerCase())) {
        seen.add(aNo.toLowerCase());
        list.push({
          agreementNo: aNo,
          plateNo: ((agr as any).vehicle?.plateNo || (agr as any).plateNo || '').trim(),
          status: agr.agreementStatus || '',
        });
      }
    }
    return list;
  }, [agreementResults]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (agrDropdownRef.current && !agrDropdownRef.current.contains(e.target as Node)) {
        setIsAgrDropdownOpen(false);
      }
    };
    if (isAgrDropdownOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isAgrDropdownOpen]);

  const executeSearch = async (agrVal: string, fromVal: string, toVal: string) => {
    const trimmedAgr = agrVal.trim();

    if (!trimmedAgr && !fromVal && !toVal) {
      setFeedback('Enter an Agreement or select a date range to search.');
      return;
    }

    if (fromVal && toVal && toVal < fromVal) {
      setFeedback('To Date must be on or after From Date.');
      return;
    }

    if (!trimmedAgr && !activeCustomerId) {
      setFeedback('Enter an Agreement No. to search traffic fines.');
      return;
    }

    const seq = ++requestSeqRef.current;
    setLoading(true);
    setFeedback(null);
    setHasSearched(true);
    setCurrentPage(1);

    try {
      const res = await apiService.getTrafficFines({
        agreementNo: trimmedAgr || undefined,
        customerId: !trimmedAgr ? activeCustomerId : undefined,
        fromDate: fromVal ? `${fromVal}T00:00:00` : undefined,
        toDate: toVal ? `${toVal}T23:59:59` : undefined,
      });
      if (seq !== requestSeqRef.current) return;

      if (res.success && res.result?.items) {
        setFines(res.result.items);
        if (res.result.items.length === 0) {
          setFeedback('No traffic fines found for the selected criteria.');
        }
      } else {
        setFines([]);
        setFeedback(res.error || 'No traffic fines found.');
      }
    } catch {
      if (seq !== requestSeqRef.current) return;
      setFines([]);
      setFeedback('Unable to load traffic fines right now.');
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  };

  const debouncedExecuteSearch = useDebouncedCallback(
    (agrVal: string, fromVal: string, toVal: string) => {
      executeSearch(agrVal, fromVal, toVal);
    },
    250
  );

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    debouncedExecuteSearch.cancel();
    setIsAgrDropdownOpen(false);
    await executeSearch(agreementNo, fromDate, toDate);
  };

  const handleReset = () => {
    debouncedExecuteSearch.cancel();
    requestSeqRef.current++;
    setAgreementNo('');
    setFromDate('');
    setToDate('');
    setFines([]);
    setFeedback(null);
    setHasSearched(false);
    setCurrentPage(1);
    setLoading(false);
  };

  const formatDateTime = (iso?: string | null) => {
    if (!iso) return '—';
    const [d, t] = iso.split('T');
    if (!d) return '—';
    return t ? `${d} ${t.slice(0, 5)}` : d;
  };

  const summary = useMemo(() => {
    const totalAmount = fines.reduce(
      (sum, f) =>
        sum +
        Number(
          f.amountWithSurcharge !== null && f.amountWithSurcharge !== undefined
            ? f.amountWithSurcharge
            : Number(f.amount || 0) + Number(f.surcharge || 0)
        ),
      0
    );
    const paidCount = fines.filter((f) => f.isPaid).length;
    const unpaidCount = fines.length - paidCount;
    return { totalAmount, paidCount, unpaidCount };
  }, [fines]);

  const totalPages = Math.max(1, Math.ceil(fines.length / PAGE_SIZE));
  const paginatedFines = useMemo(
    () => fines.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [fines, currentPage]
  );

  const hasLocation = fines.some((f) => Boolean(f.location?.trim()));
  const hasDescription = fines.some((f) => Boolean(f.fineDescription?.trim()));
  const hasBlackPoints = fines.some((f) => Number(f.blackPoints || 0) > 0);
  const hasAnyFilter = Boolean(agreementNo.trim() || fromDate || toDate);

  return (
    <div className="space-y-3 text-xs select-text animate-fade-in">
      {/* Pastel Search & Filter Bar */}
      <form
        onSubmit={handleSearch}
        className="relative z-30 bg-gradient-to-r from-indigo-50/60 via-white to-rose-50/35 border border-indigo-100/90 rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
      >
        <div className="flex items-center space-x-2">
          <div className="w-7 h-7 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-3.5 h-3.5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-xs leading-tight">Traffic Fines</h3>
            <span className="text-[10px] text-slate-400">Lookup by Agreement or Date Range</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative" ref={agrDropdownRef}>
            <Search className="w-3.5 h-3.5 text-indigo-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={agreementNo}
              onFocus={() => customerAgreements.length > 0 && setIsAgrDropdownOpen(true)}
              onChange={(e) => {
                setAgreementNo(e.target.value);
                if (customerAgreements.length > 0) setIsAgrDropdownOpen(true);
                if (feedback) setFeedback(null);
              }}
              placeholder={customerAgreements.length > 0 ? 'Select or type agreement' : 'Agreement'}
              className={`pl-8 ${customerAgreements.length > 0 ? 'pr-7' : 'pr-3'} py-1.5 bg-white border border-indigo-200/80 hover:border-indigo-300 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 font-mono w-48 transition-all focus:outline-hidden`}
            />
            {customerAgreements.length > 0 && (
              <button
                type="button"
                onClick={() => setIsAgrDropdownOpen((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-indigo-400 hover:text-indigo-600 cursor-pointer"
                title="Select customer agreement"
              >
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isAgrDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
            )}
            {isAgrDropdownOpen && customerAgreements.length > 0 && (() => {
              const q = agreementNo.trim().toLowerCase();
              const isExact = customerAgreements.some((a) => a.agreementNo.toLowerCase() === q);
              const filtered =
                !q || isExact
                  ? customerAgreements
                  : customerAgreements.filter(
                      (a) =>
                        a.agreementNo.toLowerCase().includes(q) ||
                        a.plateNo.toLowerCase().includes(q)
                    );
              if (filtered.length === 0) return null;
              return (
                <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-indigo-100/90 rounded-xl shadow-[0_12px_32px_rgba(79,70,229,0.14)] z-50 max-h-52 overflow-y-auto divide-y divide-indigo-50/80">
                  {filtered.map((a) => (
                    <button
                      key={a.agreementNo}
                      type="button"
                      onClick={() => {
                        setAgreementNo(a.agreementNo);
                        setIsAgrDropdownOpen(false);
                        debouncedExecuteSearch.run(a.agreementNo, fromDate, toDate);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-indigo-50/60 transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-mono font-bold text-slate-800 text-[11px] truncate">
                          {a.agreementNo}
                        </div>
                        {a.plateNo && (
                          <div className="font-mono text-[9px] text-slate-400 truncate">
                            {a.plateNo}
                          </div>
                        )}
                      </div>
                      {a.status && (
                        <span className="shrink-0 text-[9px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                          {a.status}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              );
            })()}
          </div>

          <div className="flex items-center space-x-1.5">
            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">From</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                if (feedback) setFeedback(null);
              }}
              className="px-2.5 py-1.5 bg-white border border-indigo-200/80 hover:border-indigo-300 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 rounded-xl text-[11px] text-slate-700 transition-all focus:outline-hidden"
            />
          </div>

          <div className="flex items-center space-x-1.5">
            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">To</span>
            <input
              type="date"
              min={fromDate || undefined}
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                if (feedback) setFeedback(null);
              }}
              className="px-2.5 py-1.5 bg-white border border-indigo-200/80 hover:border-indigo-300 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 rounded-xl text-[11px] text-slate-700 transition-all focus:outline-hidden"
            />
          </div>

          {hasAnyFilter && (
            <button
              type="button"
              onClick={handleReset}
              disabled={loading}
              className="px-2.5 py-1.5 bg-white hover:bg-indigo-50/60 disabled:opacity-50 text-slate-600 border border-indigo-200/80 rounded-xl text-xs font-semibold flex items-center space-x-1 transition-colors cursor-pointer"
              title="Reset filters"
            >
              <RotateCcw className="w-3 h-3 text-slate-500" />
              <span>Reset</span>
            </button>
          )}

          <button
            type="submit"
            disabled={loading}
            className="px-3.5 py-1.5 soft-btn-primary disabled:opacity-50 text-white rounded-xl font-semibold text-xs transition-all cursor-pointer"
          >
            {loading ? 'Loading...' : 'Lookup'}
          </button>
        </div>
      </form>

      {feedback && (
        <div className="px-3.5 py-2 bg-amber-50/90 border border-amber-200/90 text-amber-800 rounded-xl text-xs font-medium">
          {feedback}
        </div>
      )}

      {fines.length > 0 ? (
        <div className="space-y-3">
          {/* Pastel KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="bg-gradient-to-r from-white to-indigo-50/50 border border-indigo-100/90 border-l-4 border-l-indigo-500 rounded-2xl px-3.5 py-2.5 shadow-[0_2px_10px_rgba(99,102,241,0.04)]">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Total Fines
              </span>
              <strong className="font-mono text-base font-extrabold text-indigo-700 mt-0.5 block">
                {fines.length}
              </strong>
            </div>
            <div className="bg-gradient-to-r from-white to-emerald-50/40 border border-indigo-100/90 border-l-4 border-l-emerald-500 rounded-2xl px-3.5 py-2.5 shadow-[0_2px_10px_rgba(99,102,241,0.04)]">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Status Breakdown
              </span>
              <div className="flex items-center space-x-2 mt-1">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                  {summary.paidCount} Paid
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200/80">
                  {summary.unpaidCount} Unpaid
                </span>
              </div>
            </div>
            <div className="bg-gradient-to-r from-white to-rose-50/50 border border-rose-100/90 border-l-4 border-l-rose-500 rounded-2xl px-3.5 py-2.5 shadow-[0_2px_10px_rgba(244,63,94,0.05)]">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Total Amount
              </span>
              <strong className="font-mono text-base font-extrabold text-rose-700 mt-0.5 block">
                AED {summary.totalAmount.toFixed(2)}
              </strong>
            </div>
          </div>

          {/* Pastel-Glass Fines Table */}
          <div className="bg-white border border-indigo-100/90 rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(99,102,241,0.04)]">
            <div className="max-h-[420px] overflow-auto">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead className="bg-indigo-50/50 text-[10px] text-indigo-900/65 font-bold uppercase tracking-wider border-b border-indigo-100/80 sticky top-0 z-10">
                  <tr>
                    <th className="py-2.5 px-3">Fine No.</th>
                    <th className="py-2.5 px-3">Date &amp; Time</th>
                    <th className="py-2.5 px-3">Authority</th>
                    <th className="py-2.5 px-3">Plate</th>
                    {hasLocation && <th className="py-2.5 px-3">Location</th>}
                    {hasDescription && <th className="py-2.5 px-3">Description</th>}
                    {hasBlackPoints && <th className="py-2.5 px-3 text-center">Points</th>}
                    <th className="py-2.5 px-3 text-right">Fine</th>
                    <th className="py-2.5 px-3 text-right">Surcharge</th>
                    <th className="py-2.5 px-3 text-right">Total</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo-50/80">
                  {paginatedFines.map((f, idx) => {
                    const plateDisplay = f.plateInfo || f.plateNo || '—';
                    const totalAmt =
                      f.amountWithSurcharge !== null && f.amountWithSurcharge !== undefined
                        ? Number(f.amountWithSurcharge)
                        : Number(f.amount || 0) + Number(f.surcharge || 0);

                    return (
                      <tr key={`${f.fineNo}-${idx}`} className="hover:bg-indigo-50/30 transition-colors">
                        <td className="py-2.5 px-3 font-mono font-bold text-indigo-700 whitespace-nowrap">
                          {f.fineNo || '—'}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                          {formatDateTime(f.fineDateTime)}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-slate-800">
                          {f.authority || f.server || '—'}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="font-mono font-semibold text-slate-800 bg-indigo-50/60 border border-indigo-100 px-2 py-0.5 rounded-lg">
                            {plateDisplay}
                          </span>
                          {f.plateSource && (
                            <span className="text-[10px] text-slate-400 ml-1.5">({f.plateSource})</span>
                          )}
                        </td>
                        {hasLocation && (
                          <td className="py-2.5 px-3 text-slate-600 max-w-[160px] truncate" title={f.location || ''}>
                            {f.location || '—'}
                          </td>
                        )}
                        {hasDescription && (
                          <td className="py-2.5 px-3 text-slate-600 max-w-[200px] truncate" title={f.fineDescription || ''}>
                            {f.fineDescription || '—'}
                          </td>
                        )}
                        {hasBlackPoints && (
                          <td className="py-2.5 px-3 text-center font-mono text-slate-700">
                            {f.blackPoints ?? 0}
                          </td>
                        )}
                        <td className="py-2.5 px-3 font-mono text-slate-700 text-right whitespace-nowrap">
                          AED {Number(f.amount || 0).toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-500 text-right whitespace-nowrap">
                          AED {Number(f.surcharge || 0).toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-rose-700 text-right whitespace-nowrap">
                          AED {totalAmt.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          <Badge variant={f.isPaid ? 'green' : 'amber'} dot className="text-[10px] py-0.5 px-2">
                            {f.isPaid ? 'Paid' : 'Unpaid'}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between px-3.5 py-2 bg-indigo-50/35 border-t border-indigo-100/80 text-[10px] text-slate-600">
                <span>
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(currentPage * PAGE_SIZE, fines.length)} of {fines.length} fines
                </span>
                <div className="flex items-center space-x-1.5">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="px-2.5 py-1 bg-white hover:bg-indigo-50 disabled:opacity-40 border border-indigo-200/80 rounded-lg flex items-center space-x-0.5 cursor-pointer disabled:cursor-not-allowed font-semibold text-slate-700"
                  >
                    <ChevronLeft className="w-3 h-3" />
                    <span>Prev</span>
                  </button>
                  <span className="font-mono font-bold text-indigo-700 px-1.5">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1 bg-white hover:bg-indigo-50 disabled:opacity-40 border border-indigo-200/80 rounded-lg flex items-center space-x-0.5 cursor-pointer disabled:cursor-not-allowed font-semibold text-slate-700"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="py-10 text-center bg-gradient-to-b from-indigo-50/25 to-white border border-dashed border-indigo-200/80 rounded-2xl space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-rose-50 border border-rose-100 text-rose-400 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <p className="text-xs font-medium text-slate-500">
            {hasSearched
              ? 'No traffic fines matched your search criteria.'
              : 'Select an agreement or date range above to view traffic fines.'}
          </p>
        </div>
      )}
    </div>
  );
};
