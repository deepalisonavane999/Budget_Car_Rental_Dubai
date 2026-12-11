import React, { useState, useEffect } from 'react';
import { Search, Receipt, Car } from 'lucide-react';
import { apiService, TollQueryResult } from '../../services/apiService';

interface TollsLookupViewProps {
  mode: 'salik' | 'darb';
}

export const TollsLookupView: React.FC<TollsLookupViewProps> = ({ mode }) => {
  const [plateQuery, setPlateQuery] = useState('');
  const [searchedPlate, setSearchedPlate] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TollQueryResult | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isSalik = mode === 'salik';
  const title = isSalik ? 'Salik Tolls' : 'Darb Tolls';

  // Reset state when switching between Salik and Darb sub-tabs
  useEffect(() => {
    setPlateQuery('');
    setSearchedPlate('');
    setResult(null);
    setFeedback(null);
  }, [mode]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = plateQuery.trim();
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
    <div className="bg-white border border-slate-200 rounded p-3 shadow-2xs space-y-3 text-xs select-text">
      {/* Header & Search */}
      <div className="flex flex-wrap items-center justify-between pb-2 border-b border-slate-100 gap-2">
        <div className="flex items-center space-x-2">
          <Receipt className={`w-4 h-4 ${isSalik ? 'text-blue-600' : 'text-indigo-600'}`} />
          <h3 className="font-bold text-slate-900 text-xs">{title}</h3>
        </div>

        <form onSubmit={handleSearch} className="flex items-center space-x-1.5">
          <div className="relative">
            <Search className="w-3 h-3 text-slate-400 absolute left-2 top-2 pointer-events-none" />
            <input
              type="text"
              value={plateQuery}
              onChange={(e) => setPlateQuery(e.target.value)}
              placeholder="Plate number"
              className="pl-7 pr-3 py-1 bg-slate-50 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-blue-500 font-mono w-44"
            />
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
