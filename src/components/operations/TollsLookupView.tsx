import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Search, Receipt, Car, ChevronDown } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { apiService, TollQueryResult } from '../../services/apiService';

interface TollsLookupViewProps {
  mode: 'salik' | 'darb';
}

interface CachedTollState {
  customerKey: string;
  plateQuery: string;
  searchedPlate: string;
  result: TollQueryResult | null;
  feedback: string | null;
}

const tollLookupCache: Partial<Record<'salik' | 'darb', CachedTollState>> = {};

export const TollsLookupView: React.FC<TollsLookupViewProps> = ({ mode }) => {
  const { customer, agreementResults } = useWorkspace();
  const customerKey = customer.id && customer.id !== '—' ? customer.id : customer.mobile || 'none';
  const cached = tollLookupCache[mode]?.customerKey === customerKey ? tollLookupCache[mode] : undefined;

  const [plateQuery, setPlateQuery] = useState(cached?.plateQuery ?? '');
  const [searchedPlate, setSearchedPlate] = useState(cached?.searchedPlate ?? '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TollQueryResult | null>(cached?.result ?? null);
  const [feedback, setFeedback] = useState<string | null>(cached?.feedback ?? null);
  const [isPlateDropdownOpen, setIsPlateDropdownOpen] = useState(false);
  const plateDropdownRef = useRef<HTMLDivElement>(null);

  const isSalik = mode === 'salik';
  const title = isSalik ? 'Salik Tolls' : 'Darb Tolls';

  const customerPlates = useMemo(() => {
    const seen = new Set<string>();
    const list: { plateNo: string; agreementNo: string; status: string }[] = [];
    for (const agr of agreementResults) {
      const p = ((agr as any).vehicle?.plateNo || (agr as any).plateNo || '').trim();
      if (p && p !== '—' && p !== '-' && !seen.has(p.toLowerCase())) {
        seen.add(p.toLowerCase());
        list.push({
          plateNo: p,
          agreementNo: agr.agreementNo || '',
          status: agr.agreementStatus || '',
        });
      }
    }
    return list;
  }, [agreementResults]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (plateDropdownRef.current && !plateDropdownRef.current.contains(e.target as Node)) {
        setIsPlateDropdownOpen(false);
      }
    };
    if (isPlateDropdownOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isPlateDropdownOpen]);

  // Persist current Salik/Darb lookup for this customer across tab switches
  useEffect(() => {
    tollLookupCache[mode] = {
      customerKey,
      plateQuery,
      searchedPlate,
      result,
      feedback,
    };
  }, [mode, customerKey, plateQuery, searchedPlate, result, feedback]);

  const executeLookup = async (plateVal: string) => {
    const trimmed = plateVal.trim();
    if (!trimmed) return;

    setLoading(true);
    setFeedback(null);
    setSearchedPlate(trimmed);
    try {
      const res = isSalik
        ? await apiService.getSalikTolls(trimmed)
        : await apiService.getDarbTolls(trimmed);

      if (res.success && res.result) {
        setResult(res.result);
        if (!res.result.tolls || res.result.tolls.length === 0) {
          setFeedback(`No ${title.toLowerCase()} found for plate "${trimmed}".`);
        }
      } else {
        setResult(null);
        setFeedback(res.error || `No ${title.toLowerCase()} found for plate "${trimmed}".`);
      }
    } catch {
      setResult(null);
      setFeedback(`Unable to load ${title.toLowerCase()} right now.`);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPlateDropdownOpen(false);
    await executeLookup(plateQuery);
  };

  const formatDateTime = (iso?: string | null) => {
    if (!iso) return '—';
    const [d, t] = iso.split('T');
    if (!d) return '—';
    return t ? `${d} ${t.slice(0, 5)}` : d;
  };

  const tolls = result?.tolls || [];
  const hasTagOrTxn = tolls.some(
    (t) => (t.plateTagNo && t.plateTagNo > 0) || (t.transactionId && t.transactionId > 0)
  );
  const hasGateInfo = tolls.some(
    (t) => Boolean(t.tollGateLocationEN?.trim() || t.tollGateDirectionEN?.trim())
  );

  return (
    <div className="soft-glass-card rounded-2xl p-3 space-y-2.5 text-xs select-text">
      {/* Header & Search */}
      <div className="flex flex-wrap items-center justify-between pb-2 border-b border-indigo-50 gap-2">
        <div className="flex items-center space-x-2">
          <div className={`w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 ${isSalik ? 'bg-sky-50 border-sky-100 text-sky-600' : 'bg-indigo-50 border-indigo-100 text-indigo-600'}`}>
            <Receipt className="w-3.5 h-3.5" />
          </div>
          <h3 className="font-bold text-slate-900 text-xs">{title}</h3>
        </div>

        <form onSubmit={handleSearch} className="flex items-center space-x-1.5">
          <div className="relative" ref={plateDropdownRef}>
            <Search className="w-3 h-3 text-slate-400 absolute left-2 top-2 pointer-events-none" />
            <input
              type="text"
              value={plateQuery}
              onFocus={() => customerPlates.length > 0 && setIsPlateDropdownOpen(true)}
              onChange={(e) => {
                setPlateQuery(e.target.value);
                if (customerPlates.length > 0) setIsPlateDropdownOpen(true);
              }}
              placeholder={customerPlates.length > 0 ? 'Select or type plate' : 'Plate number'}
              className={`pl-7 ${customerPlates.length > 0 ? 'pr-7' : 'pr-3'} py-1 bg-slate-50 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-blue-500 font-mono w-48`}
            />
            {customerPlates.length > 0 && (
              <button
                type="button"
                onClick={() => setIsPlateDropdownOpen((v) => !v)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Select customer rental plate"
              >
                <ChevronDown className={`w-3 h-3 transition-transform ${isPlateDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
            )}
            {isPlateDropdownOpen && customerPlates.length > 0 && (() => {
              const q = plateQuery.trim().toLowerCase();
              const isExact = customerPlates.some((item) => item.plateNo.toLowerCase() === q);
              const filtered =
                !q || isExact
                  ? customerPlates
                  : customerPlates.filter(
                      (item) =>
                        item.plateNo.toLowerCase().includes(q) ||
                        item.agreementNo.toLowerCase().includes(q)
                    );
              if (filtered.length === 0) return null;
              return (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-30 max-h-52 overflow-y-auto divide-y divide-slate-100">
                  {filtered.map((item) => (
                    <button
                      key={item.plateNo}
                      type="button"
                      onClick={() => {
                        setPlateQuery(item.plateNo);
                        setIsPlateDropdownOpen(false);
                        executeLookup(item.plateNo);
                      }}
                      className="w-full text-left px-2.5 py-1.5 hover:bg-blue-50/70 transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-mono font-bold text-slate-800 text-[11px] truncate">
                          {item.plateNo}
                        </div>
                        {item.agreementNo && (
                          <div className="font-mono text-[9px] text-slate-400 truncate">
                            {item.agreementNo}
                          </div>
                        )}
                      </div>
                      {item.status && (
                        <span className="shrink-0 text-[9px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {item.status}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              );
            })()}
          </div>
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

      {result && tolls.length > 0 ? (
        <div className="space-y-2.5">
          {/* Summary Bar */}
          <div className="grid grid-cols-3 gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px]">
            <div>
              <span className="text-[9px] text-slate-400 uppercase block">Plate No</span>
              <strong className="font-mono text-slate-900">{searchedPlate}</strong>
            </div>
            <div>
              <span className="text-[9px] text-slate-400 uppercase block">Total Trips</span>
              <strong className="font-mono text-slate-900">{result.count ?? tolls.length}</strong>
            </div>
            <div>
              <span className="text-[9px] text-slate-400 uppercase block">Total Amount</span>
              <strong className="font-mono text-blue-700">
                AED {Number(result.amount || 0).toFixed(2)}
              </strong>
            </div>
          </div>

          {/* Tolls Table */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="max-h-[420px] overflow-auto">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead className="bg-slate-50 text-[10px] text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200 sticky top-0 z-10">
                  <tr>
                    <th className="py-1.5 px-2.5">Trip Date &amp; Time</th>
                    <th className="py-1.5 px-2.5">Post Date</th>
                    <th className="py-1.5 px-2.5">Plate / State</th>
                    {hasTagOrTxn && <th className="py-1.5 px-2.5">Tag / Txn ID</th>}
                    {hasGateInfo && <th className="py-1.5 px-2.5">Gate / Direction</th>}
                    <th className="py-1.5 px-2.5 text-right">Toll</th>
                    <th className="py-1.5 px-2.5 text-right">Surcharge</th>
                    <th className="py-1.5 px-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tolls.map((t, idx) => {
                    const plateDisplay = [t.plateCode, t.plateNo].filter(Boolean).join(' ') || '—';
                    const gateDisplay =
                      [t.tollGateLocationEN, t.tollGateDirectionEN].filter(Boolean).join(' • ') || '—';
                    const tagOrTxn =
                      t.plateTagNo && t.plateTagNo > 0
                        ? String(t.plateTagNo)
                        : t.transactionId && t.transactionId > 0
                        ? String(t.transactionId)
                        : '—';
                    const totalAmt =
                      t.amountWithSurcharge !== null && t.amountWithSurcharge !== undefined
                        ? Number(t.amountWithSurcharge)
                        : Number(t.amount || 0) + Number(t.surcharge || 0);

                    return (
                      <tr key={t.id ?? idx} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-1.5 px-2.5 font-mono text-slate-800 whitespace-nowrap">
                          {formatDateTime(t.tripDateTime)}
                        </td>
                        <td className="py-1.5 px-2.5 font-mono text-slate-500 whitespace-nowrap">
                          {t.transactionPostDate ? t.transactionPostDate.split('T')[0] : '—'}
                        </td>
                        <td className="py-1.5 px-2.5">
                          <span className="font-mono font-semibold text-slate-800">{plateDisplay}</span>
                          {t.plateState && (
                            <span className="text-[10px] text-slate-400 ml-1">({t.plateState})</span>
                          )}
                        </td>
                        {hasTagOrTxn && (
                          <td className="py-1.5 px-2.5 font-mono text-slate-600">{tagOrTxn}</td>
                        )}
                        {hasGateInfo && (
                          <td className="py-1.5 px-2.5 text-slate-600">{gateDisplay}</td>
                        )}
                        <td className="py-1.5 px-2.5 font-mono text-slate-700 text-right whitespace-nowrap">
                          AED {Number(t.amount || 0).toFixed(2)}
                        </td>
                        <td className="py-1.5 px-2.5 font-mono text-slate-600 text-right whitespace-nowrap">
                          AED {Number(t.surcharge || 0).toFixed(2)}
                        </td>
                        <td className="py-1.5 px-2.5 font-mono font-bold text-slate-900 text-right whitespace-nowrap">
                          AED {totalAmt.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="py-8 text-center text-slate-400 space-y-1">
          <Car className="w-6 h-6 mx-auto text-slate-300" />
          <p>
            {searchedPlate
              ? `No ${title.toLowerCase()} records for plate ${searchedPlate}.`
              : `Enter a vehicle plate number to check ${title.toLowerCase()}.`}
          </p>
        </div>
      )}
    </div>
  );
};
