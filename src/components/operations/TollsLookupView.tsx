import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Search, Receipt, Car, ChevronDown, MapPin } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { apiService, TollQueryResult, TollRecordItem } from '../../services/apiService';
import { useDebouncedCallback } from '../../hooks/useDebounce';

interface TollsLookupViewProps {
  mode: 'salik' | 'darb';
}

interface CachedTollState {
  customerKey: string;
  plateQuery: string;
  searchedPlate: string;
  result: TollQueryResult | null;
  feedback: string | null;
  selectedIdx: number;
}

const tollLookupCache: Partial<Record<'salik' | 'darb', CachedTollState>> = {};

const formatPlate = (code?: string | null, no?: string | null): string => {
  const cleanCode = (code || '').trim();
  const cleanNo = (no || '').trim();
  if (!cleanCode) return cleanNo || '—';
  if (!cleanNo) return cleanCode;
  if (cleanNo.toLowerCase().startsWith(cleanCode.toLowerCase())) {
    return cleanNo;
  }
  return `${cleanCode} ${cleanNo}`;
};

const formatDateTimeFull = (iso?: string | null): string => {
  if (!iso) return '—';
  const [d, t] = iso.split('T');
  if (!d) return '—';
  return t ? `${d} ${t.slice(0, 5)}` : d;
};

const formatTimeAndShortDate = (iso?: string | null): { time: string; date: string } => {
  if (!iso) return { time: '—', date: '' };
  const [d, t] = iso.split('T');
  const time = t ? t.slice(0, 5) : '—';
  if (!d) return { time, date: '' };
  const parsed = new Date(`${d}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return { time, date: d };
  const date = parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return { time, date };
};

const TollTagShape: React.FC<{ value: string; tone?: 'purple' | 'indigo' }> = ({
  value,
  tone = 'purple',
}) => {
  const borderBgCls = tone === 'indigo' ? 'bg-sky-300/90' : 'bg-indigo-300/90';
  const pillCls =
    tone === 'indigo'
      ? 'from-sky-50 to-indigo-100/90 text-indigo-800'
      : 'from-indigo-50 to-purple-100/90 text-indigo-800';
  const dotRingCls = tone === 'indigo' ? 'ring-sky-400' : 'ring-indigo-400';
  const tagClip = 'polygon(0% 0%, calc(100% - 9px) 0%, 100% 50%, calc(100% - 9px) 100%, 0% 100%)';

  return (
    <span
      className={`inline-flex p-[1px] rounded-l-[7px] shrink-0 ${borderBgCls}`}
      style={{ clipPath: tagClip }}
      title={`Tag / TXN ID: ${value}`}
    >
      <span
        className={`inline-flex items-center gap-1.5 pl-2.5 pr-4 py-0.5 rounded-l-[6px] bg-gradient-to-r font-mono text-[10px] font-bold whitespace-nowrap select-text ${pillCls}`}
        style={{ clipPath: tagClip }}
      >
        <span>{value}</span>
        <span className={`w-1.5 h-1.5 rounded-full bg-white ring-1 shrink-0 ${dotRingCls}`} />
      </span>
    </span>
  );
};

export const TollsLookupView: React.FC<TollsLookupViewProps> = ({ mode }) => {
  const { customer, agreementResults } = useWorkspace();
  const customerKey = customer.id && customer.id !== '—' ? customer.id : customer.mobile || 'none';
  const cached = tollLookupCache[mode]?.customerKey === customerKey ? tollLookupCache[mode] : undefined;

  const [plateQuery, setPlateQuery] = useState(cached?.plateQuery ?? '');
  const [searchedPlate, setSearchedPlate] = useState(cached?.searchedPlate ?? '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TollQueryResult | null>(cached?.result ?? null);
  const [feedback, setFeedback] = useState<string | null>(cached?.feedback ?? null);
  const [selectedIdx, setSelectedIdx] = useState<number>(cached?.selectedIdx ?? 0);
  const [isPlateDropdownOpen, setIsPlateDropdownOpen] = useState(false);
  const plateDropdownRef = useRef<HTMLDivElement>(null);
  const requestSeqRef = useRef(0);

  const isSalik = mode === 'salik';
  const title = isSalik ? 'Salik Tolls' : 'Darb Tolls';

  const customerPlates = useMemo(() => {
    const seen = new Set<string>();
    const list: {
      plateNo: string;
      agreementNo: string;
      status: string;
      vehicleLabel: string;
    }[] = [];
    for (const agr of agreementResults) {
      const p = ((agr as any).vehicle?.plateNo || (agr as any).plateNo || '').trim();
      if (p && p !== '—' && p !== '-' && !seen.has(p.toLowerCase())) {
        seen.add(p.toLowerCase());
        const groupName = agr.vehicleGroup?.name ? `Group ${agr.vehicleGroup.name}` : '';
        const modelLabel = [agr.vehicle?.make, agr.vehicle?.model].filter(Boolean).join(' ').trim();
        list.push({
          plateNo: p,
          agreementNo: agr.agreementNo || '',
          status: agr.agreementStatus || '',
          vehicleLabel: [groupName, modelLabel].filter(Boolean).join(' • '),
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
      selectedIdx,
    };
  }, [mode, customerKey, plateQuery, searchedPlate, result, feedback, selectedIdx]);

  const executeLookup = async (plateVal: string) => {
    const trimmed = plateVal.trim();
    if (!trimmed) return;

    const seq = ++requestSeqRef.current;
    setLoading(true);
    setFeedback(null);
    setSearchedPlate(trimmed);
    setSelectedIdx(0);
    try {
      const res = isSalik
        ? await apiService.getSalikTolls(trimmed)
        : await apiService.getDarbTolls(trimmed);
      if (seq !== requestSeqRef.current) return;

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
      if (seq !== requestSeqRef.current) return;
      setResult(null);
      setFeedback(`Unable to load ${title.toLowerCase()} right now.`);
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  };

  const debouncedLookup = useDebouncedCallback((plateVal: string) => {
    executeLookup(plateVal);
  }, 250);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    debouncedLookup.cancel();
    setIsPlateDropdownOpen(false);
    await executeLookup(plateQuery);
  };

  const tolls = result?.tolls || [];
  const safeSelectedIdx = selectedIdx < tolls.length ? selectedIdx : 0;
  const activeToll: TollRecordItem | null = tolls.length > 0 ? tolls[safeSelectedIdx] : null;

  const primaryPlateState = useMemo(() => {
    const firstWithState = tolls.find((t) => Boolean(t.plateState?.trim()));
    return firstWithState?.plateState?.trim() || '';
  }, [tolls]);

  const uniqueGatesCount = useMemo(() => {
    const set = new Set<string>();
    for (const t of tolls) {
      const gate = (t.tollGateLocationEN || '').trim();
      if (gate) set.add(gate.toLowerCase());
    }
    return set.size;
  }, [tolls]);

  const matchedCustomerVehicle = useMemo(() => {
    const normSearched = searchedPlate.replace(/[\s-]+/g, '').toLowerCase();
    if (!normSearched) return '';
    const found = customerPlates.find(
      (item) => item.plateNo.replace(/[\s-]+/g, '').toLowerCase() === normSearched
    );
    return found?.vehicleLabel || '';
  }, [customerPlates, searchedPlate]);

  const getTagOrTxn = (t: TollRecordItem): string => {
    if (t.plateTagNo && t.plateTagNo > 0) return String(t.plateTagNo);
    if (t.transactionId && t.transactionId > 0) return String(t.transactionId);
    return '';
  };

  const getTotalAmt = (t: TollRecordItem): number =>
    t.amountWithSurcharge !== null && t.amountWithSurcharge !== undefined
      ? Number(t.amountWithSurcharge)
      : Number(t.amount || 0) + Number(t.surcharge || 0);

  return (
    <div className="space-y-3 text-xs select-text animate-fade-in">
      {/* Frosted Pastel-Glass Summary + Search Header Bar */}
      <form
        onSubmit={handleSearch}
        className={`relative z-30 bg-gradient-to-r ${
          isSalik
            ? 'from-indigo-50/85 via-white/90 to-amber-50/60'
            : 'from-indigo-50/85 via-white/90 to-sky-50/65'
        } backdrop-blur-md border border-indigo-200/75 rounded-2xl px-4 py-3 shadow-[0_6px_22px_-6px_rgba(99,102,241,0.12)] flex flex-wrap items-center justify-between gap-4`}
      >
        {result && tolls.length > 0 ? (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <div className="flex items-center space-x-2.5">
              <div
                className={`w-9 h-9 rounded-xl bg-gradient-to-br ${
                  isSalik
                    ? 'from-amber-400 to-orange-500 shadow-[0_4px_12px_rgba(245,158,11,0.28)]'
                    : 'from-sky-500 to-indigo-600 shadow-[0_4px_12px_rgba(79,70,229,0.28)]'
                } text-white flex items-center justify-center shrink-0`}
              >
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <div className="font-mono font-extrabold text-sm text-slate-900 leading-tight">
                  {searchedPlate}
                </div>
                <span className="inline-block mt-0.5 text-[10px] font-semibold text-indigo-600 bg-indigo-50/90 border border-indigo-100 px-1.5 py-0.2 rounded-md">
                  {primaryPlateState ? `UAE • ${primaryPlateState}` : title}
                </span>
              </div>
            </div>

            <div className="border-l border-indigo-200/70 pl-5">
              <div
                className={`font-mono font-extrabold text-base leading-tight ${
                  isSalik ? 'text-amber-600' : 'text-sky-600'
                }`}
              >
                {result.count ?? tolls.length}
              </div>
              <span className="text-[10px] text-slate-500 font-medium block mt-0.5">
                Total Trips
              </span>
            </div>

            <div className="border-l border-indigo-200/70 pl-5">
              <div className="font-mono font-extrabold text-base bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent leading-tight">
                AED {Number(result.amount || 0).toFixed(2)}
              </div>
              <span className="text-[10px] text-slate-500 font-medium block mt-0.5">
                Total Amount
              </span>
            </div>

            {uniqueGatesCount > 0 && (
              <div className="border-l border-indigo-200/70 pl-5">
                <div className="font-mono font-extrabold text-base text-purple-600 leading-tight">
                  {uniqueGatesCount}
                </div>
                <span className="text-[10px] text-slate-500 font-medium block mt-0.5">
                  Toll Gates Visited
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center space-x-2.5">
            <div
              className={`w-8 h-8 rounded-xl bg-gradient-to-br ${
                isSalik
                  ? 'from-amber-400 to-orange-500 shadow-[0_4px_10px_rgba(245,158,11,0.25)]'
                  : 'from-sky-500 to-indigo-600 shadow-[0_4px_10px_rgba(79,70,229,0.25)]'
              } text-white flex items-center justify-center shrink-0`}
            >
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-xs leading-tight">{title}</h3>
              <span className="text-[10px] text-slate-500">Lookup by Vehicle Plate No.</span>
            </div>
          </div>
        )}

        {/* Right Search Combobox */}
        <div className="flex items-center space-x-2 ml-auto">
          <div className="relative" ref={plateDropdownRef}>
            <Search className="w-3.5 h-3.5 text-indigo-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={plateQuery}
              onFocus={() => customerPlates.length > 0 && setIsPlateDropdownOpen(true)}
              onChange={(e) => {
                setPlateQuery(e.target.value);
                if (customerPlates.length > 0) setIsPlateDropdownOpen(true);
              }}
              placeholder={customerPlates.length > 0 ? 'Select or type plate' : 'Search plate'}
              className={`pl-8 ${customerPlates.length > 0 ? 'pr-7' : 'pr-3'} py-1.5 bg-white/85 backdrop-blur-xs hover:bg-white focus:bg-white border border-indigo-200/85 hover:border-indigo-300 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 font-mono w-52 transition-all focus:outline-hidden shadow-2xs`}
            />
            {customerPlates.length > 0 && (
              <button
                type="button"
                onClick={() => setIsPlateDropdownOpen((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-indigo-400 hover:text-indigo-600 cursor-pointer"
                title="Select customer rental plate"
              >
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isPlateDropdownOpen ? 'rotate-180' : ''}`} />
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
                <div className="absolute left-0 right-0 top-full mt-1.5 bg-white/95 backdrop-blur-md border border-indigo-100/90 rounded-xl shadow-[0_12px_32px_rgba(79,70,229,0.16)] z-50 max-h-52 overflow-y-auto divide-y divide-indigo-50/80">
                  {filtered.map((item) => (
                    <button
                      key={item.plateNo}
                      type="button"
                      onClick={() => {
                        setPlateQuery(item.plateNo);
                        setIsPlateDropdownOpen(false);
                        debouncedLookup.run(item.plateNo);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-indigo-50/70 transition-colors cursor-pointer flex items-center justify-between gap-2"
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
                        <span className="shrink-0 text-[9px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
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
            className="px-3.5 py-1.5 soft-btn-primary disabled:opacity-50 text-white rounded-xl font-semibold text-xs transition-all cursor-pointer"
          >
            {loading ? 'Loading...' : 'Lookup'}
          </button>
        </div>
      </form>

      {feedback && (
        <div className="px-3.5 py-2 bg-amber-50/90 backdrop-blur-xs border border-amber-200/90 text-amber-800 rounded-xl text-xs font-medium">
          {feedback}
        </div>
      )}

      {result && tolls.length > 0 ? (
        <div
          className={`relative z-10 rounded-2xl p-3 border border-indigo-100/85 bg-gradient-to-br ${
            isSalik
              ? 'from-indigo-50/65 via-purple-50/30 to-amber-50/45'
              : 'from-indigo-50/65 via-purple-50/30 to-sky-50/55'
          } grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start`}
        >
          {/* Left Column: Frosted Toll Pass Timeline */}
          <div className="lg:col-span-8 flex flex-col space-y-2">
            {/* Pinned Centered Column Heading Bar */}
            <div className="bg-white/80 backdrop-blur-md border border-indigo-100/90 rounded-xl py-2 flex items-center gap-3 text-[10px] font-bold uppercase tracking-wider text-indigo-900/65 shadow-2xs mr-1.5">
              <span className="w-4 shrink-0" />
              <span className="w-[78px] shrink-0 text-center">Date &amp; Time</span>
              <div className="flex-1 min-w-0 grid grid-cols-12 items-center gap-2 px-3.5">
                <span className="col-span-3 text-center">Plate</span>
                <span className="col-span-3 text-center">Tag ID</span>
                <span className="col-span-3 text-center">Base Toll</span>
                <span className="col-span-3 text-center">Total</span>
              </div>
            </div>

            <div className="max-h-[400px] overflow-y-auto pr-1.5 space-y-2 relative">
            {tolls.map((t, idx) => {
              const isSelected = idx === safeSelectedIdx;
              const { time, date } = formatTimeAndShortDate(t.tripDateTime);
              const plateDisplay = formatPlate(t.plateCode, t.plateNo);
              const tagOrTxn = getTagOrTxn(t);
              const baseToll = Number(t.amount || 0);
              const totalAmt = getTotalAmt(t);
              const isLast = idx === tolls.length - 1;

              const dotColorCls = isSelected
                ? 'bg-gradient-to-br from-blue-500 to-indigo-600 ring-4 ring-indigo-200/80 shadow-xs'
                : totalAmt > 5
                ? 'bg-gradient-to-br from-rose-400 to-pink-500 ring-2 ring-rose-100'
                : totalAmt > 0
                ? 'bg-gradient-to-br from-indigo-400 to-purple-500 ring-2 ring-indigo-100'
                : 'bg-slate-300 ring-2 ring-white/80';

              return (
                <div key={t.id ?? idx} className="flex items-stretch gap-3">
                  {/* Timeline Rail & Dot */}
                  <div className="flex flex-col items-center w-4 shrink-0 pt-3.5 relative">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 transition-all z-10 ${dotColorCls}`} />
                    {!isLast && (
                      <span className="w-px flex-1 border-l-2 border-dotted border-indigo-200/90 mt-1.5 -mb-4" />
                    )}
                  </div>

                  {/* Timestamp Column */}
                  <div className="w-[78px] shrink-0 pt-2 text-center">
                    <div
                      className={`font-mono text-xs font-bold leading-tight ${
                        isSelected ? 'text-indigo-700' : 'text-slate-700'
                      }`}
                    >
                      {time}
                    </div>
                    {date && (
                      <div className="text-[10px] text-slate-400 font-medium mt-0.5 leading-tight whitespace-nowrap">
                        {date}
                      </div>
                    )}
                  </div>

                  {/* Frosted Glass Clickable Toll Card (aligned 4-column grid) */}
                  <button
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`flex-1 min-w-0 px-3.5 py-2.5 rounded-2xl border backdrop-blur-md transition-all cursor-pointer grid grid-cols-12 items-center gap-2 ${
                      isSelected
                        ? 'bg-gradient-to-r from-white/95 via-indigo-50/75 to-purple-50/65 border-indigo-400/90 shadow-[0_8px_22px_-6px_rgba(99,102,241,0.26)] ring-1 ring-indigo-300/60'
                        : 'bg-white/75 border-white/90 hover:bg-white/95 hover:border-indigo-200/90 shadow-[0_2px_10px_-2px_rgba(99,102,241,0.07)]'
                    }`}
                  >
                    <div className="col-span-3 flex justify-center min-w-0">
                      <span className="font-mono font-bold text-[11px] text-indigo-800 bg-indigo-50/85 border border-indigo-200/75 px-2.5 py-0.5 rounded-lg whitespace-nowrap">
                        {plateDisplay}
                      </span>
                    </div>

                    <div className="col-span-3 flex justify-center min-w-0">
                      {tagOrTxn ? (
                        <TollTagShape value={tagOrTxn} tone={isSalik ? 'purple' : 'indigo'} />
                      ) : (
                        <span className="text-slate-300 font-mono text-[11px]">—</span>
                      )}
                    </div>

                    <div className="col-span-3 text-center font-mono text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                      AED {baseToll.toFixed(2)}
                    </div>

                    <div className="col-span-3 flex justify-center">
                      <span
                        className={`whitespace-nowrap px-2.5 py-0.5 rounded-lg border font-mono text-[11px] font-bold ${
                          isSelected
                            ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-transparent shadow-2xs'
                            : totalAmt > 0
                            ? 'bg-indigo-50/75 text-indigo-700 border-indigo-200/70'
                            : 'bg-slate-50/80 text-slate-500 border-slate-200/70'
                        }`}
                      >
                        AED {totalAmt.toFixed(2)}
                      </span>
                    </div>
                  </button>
                </div>
              );
            })}
            </div>
          </div>

          {/* Right Column: Frosted Pastel-Glass Crossing Details Drawer */}
          {activeToll && (() => {
            const detailPlate = formatPlate(activeToll.plateCode, activeToll.plateNo);
            const detailTag = getTagOrTxn(activeToll);
            const detailGate = [activeToll.tollGateLocationEN, activeToll.tollGateDirectionEN]
              .filter(Boolean)
              .join(' • ');
            const detailDriver = (activeToll.driverName || activeToll.contactName || '').trim();
            const detailBase = Number(activeToll.amount || 0);
            const detailSurcharge = Number(activeToll.surcharge || 0);
            const detailTotal = getTotalAmt(activeToll);

            return (
              <div className="lg:col-span-4 bg-white/85 backdrop-blur-md border border-indigo-200/75 rounded-2xl overflow-hidden shadow-[0_12px_32px_-8px_rgba(99,102,241,0.18)]">
                {/* Pastel Frosted Drawer Header */}
                <div className="px-4 py-3 bg-gradient-to-r from-indigo-50/95 via-purple-50/50 to-sky-50/80 border-b border-indigo-100/90 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-[0_4px_10px_rgba(79,70,229,0.28)] shrink-0">
                      <Receipt className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs tracking-tight leading-tight">
                        Crossing Details
                      </h4>
                      <span className="text-[10px] text-indigo-600 font-medium">
                        {title}
                      </span>
                    </div>
                  </div>
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/90 text-indigo-700 border border-indigo-200/80">
                    {safeSelectedIdx + 1} / {tolls.length}
                  </span>
                </div>

                <div className="p-4 space-y-3">
                  {/* Gate Location Box (only shown when API populates tollGateLocationEN / Direction) */}
                  {detailGate && (
                    <div className="p-2.5 rounded-xl bg-gradient-to-r from-indigo-50/75 to-sky-50/60 border border-indigo-100/90 flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-lg bg-white border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 shadow-2xs">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] text-slate-400 block leading-tight">Gate / Location</span>
                        <span className="text-xs font-bold text-slate-800 block truncate" title={detailGate}>
                          {detailGate}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400 font-medium">Trip Date</span>
                      <span className="font-mono font-semibold text-slate-800">
                        {formatDateTimeFull(activeToll.tripDateTime)}
                      </span>
                    </div>

                    {activeToll.transactionPostDate && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400 font-medium">Post Date</span>
                        <span className="font-mono font-medium text-slate-700">
                          {activeToll.transactionPostDate.split('T')[0]}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400 font-medium">Plate</span>
                      <span className="font-mono font-semibold text-indigo-800 bg-indigo-50/75 border border-indigo-100 px-2 py-0.5 rounded-lg">
                        {detailPlate}
                        {activeToll.plateState ? ` (${activeToll.plateState})` : ''}
                      </span>
                    </div>

                    {detailTag && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400 font-medium">Tag / TXN</span>
                        <TollTagShape value={detailTag} tone={isSalik ? 'purple' : 'indigo'} />
                      </div>
                    )}

                    {activeToll.agreementNo && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400 font-medium">Agreement No.</span>
                        <span className="font-mono font-semibold text-indigo-700">
                          {activeToll.agreementNo}
                        </span>
                      </div>
                    )}

                    {detailDriver && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400 font-medium">Driver</span>
                        <span className="font-semibold text-slate-800 truncate max-w-[160px]" title={detailDriver}>
                          {detailDriver}
                        </span>
                      </div>
                    )}

                    <div className="pt-2.5 border-t border-indigo-100/70 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400 font-medium">Base Toll</span>
                        <span className="font-mono font-semibold text-slate-800">
                          AED {detailBase.toFixed(2)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400 font-medium">Surcharge</span>
                        <span className="font-mono font-semibold text-slate-700">
                          AED {detailSurcharge.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    {/* Highlighted Total Charge Pill */}
                    <div className="p-2.5 rounded-xl bg-gradient-to-r from-indigo-50/90 via-blue-50/70 to-purple-50/75 border border-indigo-200/80 flex items-center justify-between gap-2">
                      <span className="font-bold text-indigo-900 text-xs">Total Charge</span>
                      <span className="font-mono font-extrabold text-sm bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                        AED {detailTotal.toFixed(2)}
                      </span>
                    </div>

                    {matchedCustomerVehicle && (
                      <div className="pt-2 border-t border-indigo-100/70 flex items-center justify-between gap-2">
                        <span className="text-slate-400 font-medium shrink-0">Vehicle</span>
                        <span className="font-semibold text-slate-800 text-right truncate" title={matchedCustomerVehicle}>
                          {matchedCustomerVehicle}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      ) : (
        <div className="py-10 text-center bg-gradient-to-br from-indigo-50/45 via-white/80 to-purple-50/35 backdrop-blur-xs border border-dashed border-indigo-200/90 rounded-2xl space-y-2">
          <div
            className={`w-10 h-10 rounded-2xl border flex items-center justify-center mx-auto ${
              isSalik
                ? 'bg-amber-50 border-amber-200/80 text-amber-500'
                : 'bg-sky-50 border-sky-200/80 text-sky-500'
            }`}
          >
            <Car className="w-5 h-5" />
          </div>
          <p className="text-xs font-medium text-slate-500">
            {searchedPlate
              ? `No ${title.toLowerCase()} records for plate ${searchedPlate}.`
              : `Select or enter a vehicle plate number above to check ${title.toLowerCase()}.`}
          </p>
        </div>
      )}
    </div>
  );
};
