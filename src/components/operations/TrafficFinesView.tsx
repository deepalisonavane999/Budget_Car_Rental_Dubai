import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, ShieldAlert, RotateCcw, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { apiService, TrafficFineItem } from '../../services/apiService';
import { Badge } from '../common/Badge';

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
      setFines([]);
      setFeedback('Unable to load traffic fines right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAgrDropdownOpen(false);
    await executeSearch(agreementNo, fromDate, toDate);
  };

  const handleReset = () => {
    setAgreementNo('');
    setFromDate('');
    setToDate('');
    setFines([]);
    setFeedback(null);
    setHasSearched(false);
    setCurrentPage(1);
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
    <div className="soft-glass-card rounded-2xl p-3 space-y-2.5 text-xs select-text">
      {/* Header & Search Filters */}
      <div className="flex flex-wrap items-center justify-between pb-2 border-b border-indigo-50 gap-2">
        <div className="flex items-center space-x-2">
          <div className="w-7 h-7 rounded-xl bg-rose-50 border border-rose-100 text-rose-500 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-3.5 h-3.5" />
          </div>
          <h3 className="font-bold text-slate-900 text-xs">Traffic Fines</h3>
        </div>

        <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-1.5">
          <div className="relative" ref={agrDropdownRef}>
            <Search className="w-3 h-3 text-slate-400 absolute left-2 top-2 pointer-events-none" />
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
              className={`pl-7 ${customerAgreements.length > 0 ? 'pr-7' : 'pr-2.5'} py-1 bg-slate-50 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-blue-500 font-mono w-44`}
            />
            {customerAgreements.length > 0 && (
              <button
                type="button"
                onClick={() => setIsAgrDropdownOpen((v) => !v)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Select customer agreement"
              >
                <ChevronDown className={`w-3 h-3 transition-transform ${isAgrDropdownOpen ? 'rotate-180' : ''}`} />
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
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-30 max-h-52 overflow-y-auto divide-y divide-slate-100">
                  {filtered.map((a) => (
                    <button
                      key={a.agreementNo}
                      type="button"
                      onClick={() => {
                        setAgreementNo(a.agreementNo);
                        setIsAgrDropdownOpen(false);
                        executeSearch(a.agreementNo, fromDate, toDate);
                      }}
                      className="w-full text-left px-2.5 py-1.5 hover:bg-blue-50/70 transition-colors cursor-pointer flex items-center justify-between gap-2"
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
                        <span className="shrink-0 text-[9px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {a.status}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              );
            })()}
          </div>

          <div className="flex items-center space-x-1">
            <span className="text-[10px] text-slate-500 font-medium">From:</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                if (feedback) setFeedback(null);
              }}
              className="px-2 py-1 bg-slate-50 border border-slate-300 rounded text-[11px] text-slate-700 focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center space-x-1">
            <span className="text-[10px] text-slate-500 font-medium">To:</span>
            <input
              type="date"
              min={fromDate || undefined}
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                if (feedback) setFeedback(null);
              }}
              className="px-2 py-1 bg-slate-50 border border-slate-300 rounded text-[11px] text-slate-700 focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {hasAnyFilter && (
            <button
              type="button"
              onClick={handleReset}
              disabled={loading}
              className="px-2 py-1 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-600 border border-slate-300 rounded text-xs font-medium flex items-center space-x-1 transition-colors cursor-pointer"
              title="Reset filters"
            >
              <RotateCcw className="w-3 h-3 text-slate-500" />
              <span>Reset</span>
            </button>
          )}

          <button
            type="submit"
            disabled={loading}
            className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded font-semibold text-xs transition-colors cursor-pointer"
          >
            {loading ? 'Loading...' : 'Lookup'}
          </button>
        </form>
      </div>

      {feedback && (
        <div className="p-2 bg-amber-50 border border-amber-200 text-amber-800 rounded text-xs">
          {feedback}
        </div>
      )}

      {fines.length > 0 ? (
        <div className="space-y-2.5">
          {/* Summary Bar */}
          <div className="grid grid-cols-3 gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px]">
            <div>
              <span className="text-[9px] text-slate-400 uppercase block">Total Fines</span>
              <strong className="font-mono text-slate-900">{fines.length}</strong>
            </div>
            <div>
              <span className="text-[9px] text-slate-400 uppercase block">Status Breakdown</span>
              <div className="flex items-center space-x-2 font-semibold">
                <span className="text-emerald-700">{summary.paidCount} Paid</span>
                <span className="text-slate-300">•</span>
                <span className="text-amber-700">{summary.unpaidCount} Unpaid</span>
              </div>
            </div>
            <div>
              <span className="text-[9px] text-slate-400 uppercase block">Total Amount</span>
              <strong className="font-mono text-rose-700">
                AED {summary.totalAmount.toFixed(2)}
              </strong>
            </div>
          </div>

          {/* Fines Table */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="max-h-[420px] overflow-auto">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead className="bg-slate-50 text-[10px] text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200 sticky top-0 z-10">
                  <tr>
                    <th className="py-1.5 px-2.5">Fine No.</th>
                    <th className="py-1.5 px-2.5">Date &amp; Time</th>
                    <th className="py-1.5 px-2.5">Authority</th>
                    <th className="py-1.5 px-2.5">Plate</th>
                    {hasLocation && <th className="py-1.5 px-2.5">Location</th>}
                    {hasDescription && <th className="py-1.5 px-2.5">Description</th>}
                    {hasBlackPoints && <th className="py-1.5 px-2.5 text-center">Points</th>}
                    <th className="py-1.5 px-2.5 text-right">Fine</th>
                    <th className="py-1.5 px-2.5 text-right">Surcharge</th>
                    <th className="py-1.5 px-2.5 text-right">Total</th>
                    <th className="py-1.5 px-2.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedFines.map((f, idx) => {
                    const plateDisplay = f.plateInfo || f.plateNo || '—';
                    const totalAmt =
                      f.amountWithSurcharge !== null && f.amountWithSurcharge !== undefined
                        ? Number(f.amountWithSurcharge)
                        : Number(f.amount || 0) + Number(f.surcharge || 0);

                    return (
                      <tr key={`${f.fineNo}-${idx}`} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-1.5 px-2.5 font-mono font-semibold text-slate-900 whitespace-nowrap">
                          {f.fineNo || '—'}
                        </td>
                        <td className="py-1.5 px-2.5 font-mono text-slate-700 whitespace-nowrap">
                          {formatDateTime(f.fineDateTime)}
                        </td>
                        <td className="py-1.5 px-2.5 text-slate-700">
                          {f.authority || f.server || '—'}
                        </td>
                        <td className="py-1.5 px-2.5 whitespace-nowrap">
                          <span className="font-mono font-semibold text-slate-800">{plateDisplay}</span>
                          {f.plateSource && (
                            <span className="text-[10px] text-slate-400 ml-1">({f.plateSource})</span>
                          )}
                        </td>
                        {hasLocation && (
                          <td className="py-1.5 px-2.5 text-slate-600 max-w-[160px] truncate" title={f.location || ''}>
                            {f.location || '—'}
                          </td>
                        )}
                        {hasDescription && (
                          <td className="py-1.5 px-2.5 text-slate-600 max-w-[200px] truncate" title={f.fineDescription || ''}>
                            {f.fineDescription || '—'}
                          </td>
                        )}
                        {hasBlackPoints && (
                          <td className="py-1.5 px-2.5 text-center font-mono text-slate-700">
                            {f.blackPoints ?? 0}
                          </td>
                        )}
                        <td className="py-1.5 px-2.5 font-mono text-slate-700 text-right whitespace-nowrap">
                          AED {Number(f.amount || 0).toFixed(2)}
                        </td>
                        <td className="py-1.5 px-2.5 font-mono text-slate-600 text-right whitespace-nowrap">
                          AED {Number(f.surcharge || 0).toFixed(2)}
                        </td>
                        <td className="py-1.5 px-2.5 font-mono font-bold text-slate-900 text-right whitespace-nowrap">
                          AED {totalAmt.toFixed(2)}
                        </td>
                        <td className="py-1.5 px-2.5 text-center whitespace-nowrap">
                          <Badge variant={f.isPaid ? 'green' : 'amber'} className="text-[9px] py-0 px-1.5">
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
              <div className="flex items-center justify-between px-3 py-1.5 bg-slate-50 border-t border-slate-200 text-[10px] text-slate-600">
                <span>
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(currentPage * PAGE_SIZE, fines.length)} of {fines.length} fines
                </span>
                <div className="flex items-center space-x-1.5">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="px-2 py-0.5 bg-white hover:bg-slate-100 disabled:opacity-40 border border-slate-300 rounded flex items-center space-x-0.5 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-3 h-3" />
                    <span>Prev</span>
                  </button>
                  <span className="font-mono font-semibold text-slate-700">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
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
      ) : (
        <div className="py-8 text-center text-slate-400 space-y-1">
          <ShieldAlert className="w-6 h-6 mx-auto text-slate-300" />
          <p>
            {hasSearched
              ? 'No traffic fines matched your search criteria.'
              : 'Search by Agreement and/or Date Range to view traffic fines.'}
          </p>
        </div>
      )}
    </div>
  );
};
