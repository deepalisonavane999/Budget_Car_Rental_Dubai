import React, { useState, useEffect, useMemo, useRef } from 'react';
import { AlertTriangle, FileText, Search, CheckCircle2, Car, ChevronDown } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { apiService, AccidentResult } from '../../services/apiService';
import { useSearchParams } from 'react-router-dom';
/*
// Hardcoded fallback response commented as requested:
import { collectionAccidentResponse } from '../../services/mockDataAccCollection';
*/

export const AccidentReportView: React.FC = () => {
  const { customer, activeRental, previousRental, agreementResults } = useWorkspace();
  const [searchParams] = useSearchParams();
  const urlPlate = searchParams.get('plate');
  const urlPoliceReport = searchParams.get('policeReportNo');
  const urlSearchBy = searchParams.get('searchBy');
  const sanitizePlate = (val?: string | null) => {
    const s = (val || '').trim();
    return s && s !== '—' && s !== '-' ? s : '';
  };

  const customerPlates = useMemo(() => {
    const seen = new Set<string>();
    const list: { plateNo: string; agreementNo: string; status: string }[] = [];
    for (const agr of agreementResults) {
      const p = sanitizePlate((agr as any).vehicle?.plateNo || (agr as any).plateNo);
      if (p && !seen.has(p.toLowerCase())) {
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

  const [isPlateDropdownOpen, setIsPlateDropdownOpen] = useState(false);
  const plateDropdownRef = useRef<HTMLDivElement>(null);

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

  const defaultPlate =
    sanitizePlate(urlPlate) ||
    sanitizePlate(activeRental?.vehicle?.plateNo) ||
    sanitizePlate(previousRental?.vehicle?.plateNo) ||
    '';

  type AccidentSearchType = 'plateNo' | 'policeReportNo' | 'customerId';
  const startWithPoliceReport = Boolean(urlPoliceReport || urlSearchBy === 'policeReportNo');
  const [searchBy, setSearchBy] = useState<AccidentSearchType>(
    startWithPoliceReport ? 'policeReportNo' : 'plateNo'
  );
  const [searchQuery, setSearchQuery] = useState(
    startWithPoliceReport ? urlPoliceReport || '' : sanitizePlate(urlPlate)
  );
  const [loading, setLoading] = useState(false);
  const [accidentRecord, setAccidentRecord] = useState<(AccidentResult & Record<string, any>) | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const fetchAccident = async (query: string, mode: AccidentSearchType) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setLoading(true);
    setFeedback(null);
    try {
      const payload: { plateNo?: string; policeReportNo?: string; customerId?: number } = {};
      if (mode === 'plateNo') {
        payload.plateNo = trimmed;
      } else if (mode === 'policeReportNo') {
        payload.policeReportNo = trimmed;
      } else {
        const parsedId = parseInt(trimmed.replace(/\D/g, ''), 10);
        if (!parsedId || isNaN(parsedId)) {
          setAccidentRecord(null);
          setFeedback('Please enter a valid numeric Customer ID.');
          setLoading(false);
          return;
        }
        payload.customerId = parsedId;
      }

      const res = await apiService.getAccident(payload);
      if (res.success && res.result) {
        setAccidentRecord(res.result);
      } else {
        setAccidentRecord(null);
        const label =
          mode === 'policeReportNo' ? 'police report' : mode === 'customerId' ? 'customer ID' : 'plate';
        setFeedback(res.error || `No accident or police report on file for ${label} "${trimmed}".`);
      }
    } catch {
      setAccidentRecord(null);
      setFeedback('Unable to load accident records right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (urlPoliceReport) {
      setSearchBy('policeReportNo');
      setSearchQuery(urlPoliceReport);
      fetchAccident(urlPoliceReport, 'policeReportNo');
    } else if (urlSearchBy === 'policeReportNo') {
      setSearchBy('policeReportNo');
      setSearchQuery('');
      setAccidentRecord(null);
      setFeedback(null);
    } else if (urlPlate) {
      setSearchBy('plateNo');
      setSearchQuery(urlPlate);
      fetchAccident(urlPlate, 'plateNo');
    }
  }, [urlPlate, urlPoliceReport, urlSearchBy]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) fetchAccident(searchQuery.trim(), searchBy);
  };

  const getFaultBadge = (faultText?: string | null, calcDetail?: string | null) => {
    const resolvedFault =
      (faultText && faultText.trim()) ||
      (calcDetail
        ? calcDetail
            .split(/\r?\n/)
            .map((line) => line.trim())
            .find((line) => /fault/i.test(line)) || null
        : null);

    if (!resolvedFault) return null;

    const isDriverAtFault = /driver at fault|customer at fault/i.test(resolvedFault);
    return (
      <span
        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
          isDriverAtFault
            ? 'bg-rose-50 text-rose-700 border-rose-200'
            : 'bg-slate-100 text-slate-800 border-slate-300'
        }`}
      >
        {resolvedFault}
      </span>
    );
  };

  return (
    <div className="soft-glass-card rounded-2xl p-3 space-y-2.5 text-xs select-none">
      {/* Header and Search */}
      <div className="flex flex-wrap items-center justify-between pb-2 border-b border-indigo-50 gap-2">
        <div className="flex items-center space-x-2">
          <div className="w-7 h-7 rounded-xl bg-rose-50 border border-rose-100 text-rose-500 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-3.5 h-3.5" />
          </div>
          <h3 className="font-bold text-slate-900 text-xs">Accident & Police Report Documentation</h3>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center space-x-1.5">
          <select
            value={searchBy}
            onChange={(e) => {
              const nextMode = e.target.value as AccidentSearchType;
              setSearchBy(nextMode);
              if (nextMode === 'customerId' && customer.id && customer.id !== '—') {
                setSearchQuery(String(customer.id).replace(/\D/g, ''));
              } else if (nextMode === 'plateNo') {
                setSearchQuery(defaultPlate);
              } else {
                setSearchQuery('');
              }
            }}
            className="px-2 py-1 bg-slate-50 border border-slate-300 rounded text-xs font-medium text-slate-700 focus:ring-1 focus:ring-blue-500"
          >
            <option value="plateNo">Plate No</option>
            <option value="policeReportNo">Police Report No</option>
            <option value="customerId">Customer ID</option>
          </select>
          <div className="relative" ref={plateDropdownRef}>
            <Search className="w-3 h-3 text-slate-400 absolute left-2 top-2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => {
                if (searchBy === 'plateNo' && customerPlates.length > 0) {
                  setIsPlateDropdownOpen(true);
                }
              }}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (searchBy === 'plateNo' && customerPlates.length > 0) {
                  setIsPlateDropdownOpen(true);
                }
              }}
              placeholder={
                searchBy === 'policeReportNo'
                  ? 'Police report no'
                  : searchBy === 'customerId'
                  ? 'Customer ID'
                  : customerPlates.length > 0
                  ? 'Select or type plate'
                  : 'Plate number'
              }
              className={`pl-7 ${searchBy === 'plateNo' && customerPlates.length > 0 ? 'pr-7' : 'pr-3'} py-1 bg-slate-50 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-blue-500 font-mono w-48`}
            />
            {searchBy === 'plateNo' && customerPlates.length > 0 && (
              <button
                type="button"
                onClick={() => setIsPlateDropdownOpen((v) => !v)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Select customer rental plate"
              >
                <ChevronDown className={`w-3 h-3 transition-transform ${isPlateDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
            )}
            {searchBy === 'plateNo' && isPlateDropdownOpen && customerPlates.length > 0 && (() => {
              const q = searchQuery.trim().toLowerCase();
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
                        setSearchQuery(item.plateNo);
                        setIsPlateDropdownOpen(false);
                        fetchAccident(item.plateNo, 'plateNo');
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
            className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded font-semibold text-xs transition-colors cursor-pointer"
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

      {/* Incident Details Card */}
      {accidentRecord ? (
        <div className="space-y-3">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
            <div className="flex flex-wrap items-center justify-between border-b border-slate-200 pb-2 gap-2">
              <div className="flex items-center space-x-2">
                <span className="font-mono font-bold text-slate-900 text-sm">
                  Incident {accidentRecord.id}
                </span>
                {getFaultBadge(accidentRecord.whosFaultName || accidentRecord.faultName, accidentRecord.calcDetail)}
              </div>

              <span className="text-slate-500 font-mono text-[11px]">
                Report Date: {accidentRecord.accidentDateTime ? accidentRecord.accidentDateTime.replace('T', ' ').slice(0, 16) : '—'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div>
                <span className="text-slate-400 block text-[9px] uppercase">Vehicle Plate / ID</span>
                <strong className="text-slate-800 font-mono">
                  {accidentRecord.vehicle?.plateNo ||
                    accidentRecord.plateNo ||
                    (searchBy === 'plateNo' && searchQuery ? searchQuery : accidentRecord.vehicleId ? String(accidentRecord.vehicleId) : '—')}
                </strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[9px] uppercase">Movement Ref</span>
                <strong className="text-blue-600 font-mono">{accidentRecord.movement?.refNo || '—'}</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[9px] uppercase">Police Report No</span>
                <strong className="text-slate-800 font-mono">{accidentRecord.policeReportNo || '—'}</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[9px] uppercase">Police Verified</span>
                <span className="inline-flex items-center space-x-1 text-emerald-700 font-semibold">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span>{accidentRecord.isPoliceReport ? 'Verified' : 'Pending'}</span>
                </span>
              </div>
              {accidentRecord.movement?.contact?.name && (
                <div className="col-span-2 sm:col-span-4 pt-1 border-t border-slate-200/70">
                  <span className="text-slate-400 block text-[9px] uppercase">Driver / Contact</span>
                  <strong className="text-slate-800">
                    {accidentRecord.movement.contact.name}
                    {(accidentRecord.movement.contact as any).contactNo
                      ? ` • ${(accidentRecord.movement.contact as any).contactNo}`
                      : ''}
                  </strong>
                </div>
              )}
            </div>

            {accidentRecord.calcDetail && (
              <div className="p-2 bg-white rounded border border-slate-200 text-[11px] text-slate-700">
                <span className="text-slate-400 block text-[9px] uppercase mb-0.5">Assessment Details</span>
                <p className="whitespace-pre-line">{accidentRecord.calcDetail}</p>
              </div>
            )}

            {/* Assumed document name ('Police Report Document.pdf'), state ('Dubai'), and placeholder alert buttons commented out until API returns real documents:
            <div className="p-2 bg-white rounded border border-slate-200 flex flex-wrap items-center justify-between text-xs gap-2">
              <div className="flex items-center space-x-2">
                <FileText className="w-4 h-4 text-blue-600" />
                <div>
                  <span className="font-bold text-slate-800 block">
                    {accidentRecord.documents?.[0]?.name || 'Police Report Document.pdf'}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {accidentRecord.state || 'Dubai'} • Excess: AED {accidentRecord.excessAmount ?? 0}
                  </span>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => alert('Downloading Dubai Police Report')}
                  className="px-2.5 py-1 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded font-semibold text-xs"
                >
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => alert('Attached to insurance claim case')}
                  className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded font-semibold text-xs"
                >
                  Link to Case
                </button>
              </div>
            </div>
            */}
            {(accidentRecord.state || accidentRecord.excessAmount !== undefined || accidentRecord.invoice?.voucherNo) && (
              <div className="p-2 bg-white rounded border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                <span>State: <strong className="text-slate-800">{accidentRecord.state || '—'}</strong></span>
                {accidentRecord.invoice?.voucherNo && (
                  <span>
                    Voucher No: <strong className="text-slate-800 font-mono">{accidentRecord.invoice.voucherNo}</strong>
                  </span>
                )}
                <span>Excess: <strong className="text-slate-800">AED {accidentRecord.excessAmount ?? 0}</strong></span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="py-8 text-center text-slate-400 space-y-1">
          <Car className="w-6 h-6 mx-auto text-slate-300" />
          <p>
            {searchQuery
              ? `No accident incidents reported for ${
                  searchBy === 'policeReportNo'
                    ? `police report ${searchQuery}`
                    : searchBy === 'customerId'
                    ? `customer ID ${searchQuery}`
                    : `plate ${searchQuery}`
                }.`
              : 'Search by Plate No, Police Report No, or Customer ID.'}
          </p>
        </div>
      )}
    </div>
  );
};