import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  FileSpreadsheet,
  Search,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  apiService,
  StatementOfAccountsResult,
  StatementEntryItem,
} from '../../services/apiService';
import { Badge } from '../common/Badge';
import { useDebounce } from '../../hooks/useDebounce';

interface StatementOfAccountsViewProps {
  isActive: boolean;
  onCountChange?: (count: number | null) => void;
}

const PAGE_SIZE = 25;

const formatMoney = (val?: number | null): string => {
  const num = Number(val ?? 0);
  if (Number.isNaN(num)) return 'AED 0.00';
  const abs = Math.abs(num).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return num < 0 ? `-AED ${abs}` : `AED ${abs}`;
};

const formatDateShort = (iso?: string | null): string => {
  if (!iso) return '—';
  const [d] = iso.split('T');
  return d || '—';
};

const getTypeBadgeClasses = (typeName?: string | null): string => {
  const lower = (typeName || '').toLowerCase();
  if (lower.includes('invoice')) {
    return 'bg-indigo-50 text-indigo-700 border-indigo-200/80';
  }
  if (lower.includes('receipt') || lower.includes('payment')) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200/80';
  }
  if (lower.includes('credit')) {
    return 'bg-purple-50 text-purple-700 border-purple-200/80';
  }
  if (lower.includes('deposit')) {
    return 'bg-sky-50 text-sky-700 border-sky-200/80';
  }
  return 'bg-slate-100 text-slate-700 border-slate-200/80';
};

export const StatementOfAccountsView: React.FC<StatementOfAccountsViewProps> = ({
  isActive,
  onCountChange,
}) => {
  const { customer } = useWorkspace();

  const workspaceContactId =
    customer.id && customer.id !== '—'
      ? String(customer.id).replace(/\D/g, '')
      : '';

  const [contactIdInput, setContactIdInput] = useState<string>(workspaceContactId);
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [tableFilter, setTableFilter] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [hasLoaded, setHasLoaded] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [statementData, setStatementData] = useState<StatementOfAccountsResult | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const prevCustomerIdRef = useRef<string>(workspaceContactId);
  const autoLoadedForRef = useRef<string>('');
  const requestSeqRef = useRef<number>(0);

  const fetchStatement = async (cIdStr: string, fromStr: string, toStr: string) => {
    const cleanId = parseInt(cIdStr.replace(/\D/g, ''), 10);
    if (!cleanId || cleanId <= 0) {
      setFeedback('Enter a valid Contact / Customer ID to load the statement.');
      return;
    }

    if (fromStr && toStr && toStr < fromStr) {
      setFeedback('To Date must be on or after From Date.');
      return;
    }

    const seq = ++requestSeqRef.current;
    setLoading(true);
    setFeedback(null);
    setHasLoaded(true);
    setCurrentPage(1);

    try {
      const res = await apiService.getStatementOfAccounts({
        contactId: cleanId,
        fromDate: fromStr ? `${fromStr}T00:00:00` : undefined,
        toDate: toStr ? `${toStr}T23:59:59` : undefined,
      });
      if (seq !== requestSeqRef.current) return;

      if (res.success && res.result) {
        const entries = Array.isArray(res.result.statement) ? res.result.statement : [];
        setStatementData({
          ...res.result,
          statement: entries,
        });
        onCountChange?.(entries.length);
        if (entries.length === 0) {
          setFeedback('No statement transactions found for this date range.');
        }
      } else {
        setStatementData(null);
        onCountChange?.(0);
        setFeedback(res.error || 'No statement records found.');
      }
    } catch {
      if (seq !== requestSeqRef.current) return;
      setStatementData(null);
      onCountChange?.(0);
      setFeedback('Unable to load statement of accounts right now.');
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  };

  // Reset state when active workspace customer switches
  useEffect(() => {
    if (prevCustomerIdRef.current !== workspaceContactId) {
      prevCustomerIdRef.current = workspaceContactId;
      autoLoadedForRef.current = '';
      setContactIdInput(workspaceContactId);
      setFromDate('');
      setToDate('');
      setTableFilter('');
      setStatementData(null);
      setHasLoaded(false);
      setFeedback(null);
      setCurrentPage(1);
      onCountChange?.(null);
    } else if (workspaceContactId && !contactIdInput) {
      setContactIdInput(workspaceContactId);
    }
  }, [workspaceContactId]);

  // Auto-fetch once when the Statement tab becomes active for the current customer
  useEffect(() => {
    if (!isActive) return;
    if (!workspaceContactId) return;
    if (autoLoadedForRef.current === workspaceContactId) return;
    autoLoadedForRef.current = workspaceContactId;
    fetchStatement(workspaceContactId, '', '');
  }, [isActive, workspaceContactId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetchStatement(contactIdInput, fromDate, toDate);
  };

  const handleReset = async () => {
    setContactIdInput(workspaceContactId);
    setFromDate('');
    setToDate('');
    setTableFilter('');
    setFeedback(null);
    setCurrentPage(1);
    if (workspaceContactId) {
      await fetchStatement(workspaceContactId, '', '');
    } else {
      setStatementData(null);
      setHasLoaded(false);
      onCountChange?.(null);
    }
  };

  const rawEntries: StatementEntryItem[] = useMemo(
    () => (Array.isArray(statementData?.statement) ? statementData!.statement! : []),
    [statementData]
  );

  const debouncedTableFilter = useDebounce(tableFilter, 200);

  const filteredEntries = useMemo(() => {
    const q = debouncedTableFilter.trim().toLowerCase();
    if (!q) return rawEntries;
    return rawEntries.filter((row) => {
      const agrNo = (row.agreementNo || row.agreement?.agreementNo || '').toLowerCase();
      const plate = (row.agreement?.vehicle?.plateNo || '').toLowerCase();
      return (
        (row.voucherNo || '').toLowerCase().includes(q) ||
        (row.typeName || '').toLowerCase().includes(q) ||
        (row.subTypeText || '').toLowerCase().includes(q) ||
        (row.description || '').toLowerCase().includes(q) ||
        (row.notes || '').toLowerCase().includes(q) ||
        (row.refNo || '').toLowerCase().includes(q) ||
        agrNo.includes(q) ||
        plate.includes(q)
      );
    });
  }, [rawEntries, debouncedTableFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedTableFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE));
  const paginatedEntries = useMemo(
    () => filteredEntries.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filteredEntries, currentPage]
  );

  const hasAgreementCol = rawEntries.some((r) =>
    Boolean(r.agreementNo || r.agreement?.agreementNo || r.agreement?.vehicle?.plateNo)
  );
  const hasDescriptionCol = rawEntries.some((r) =>
    Boolean((r.description || r.notes || '').trim())
  );
  const hasStatusCol = rawEntries.some(
    (r) => Boolean(r.statusName && r.statusName.trim() && r.statusName.trim().toUpperCase() !== 'NA')
  );
  const hasLinkCol = rawEntries.some((r) => Boolean(r.link && r.link.trim()));

  const hasBalances =
    statementData !== null &&
    (statementData.beginningBalance !== undefined ||
      statementData.endingBalance !== undefined ||
      statementData.currentBalance !== undefined);

  return (
    <div className="space-y-3 text-xs select-text animate-fade-in">
      {/* Frosted Pastel-Glass Filter Bar */}
      <form
        onSubmit={handleSubmit}
        className="relative z-30 bg-gradient-to-r from-indigo-50/75 via-white/90 to-emerald-50/45 backdrop-blur-md border border-indigo-200/75 rounded-2xl px-3.5 py-2.5 shadow-[0_6px_22px_-6px_rgba(99,102,241,0.1)] flex flex-wrap items-center justify-between gap-2.5"
      >
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-[0_4px_10px_rgba(16,185,129,0.25)] shrink-0">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-xs leading-tight">
              Statement of Accounts
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 ml-auto">
          <div className="flex items-center space-x-1.5">
            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
              Customer ID
            </span>
            <input
              type="text"
              value={contactIdInput}
              onChange={(e) => {
                setContactIdInput(e.target.value);
                if (feedback) setFeedback(null);
              }}
              placeholder="Contact ID"
              className="px-2.5 py-1.5 bg-white border border-indigo-200/80 hover:border-indigo-300 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 font-mono w-28 transition-all focus:outline-hidden"
            />
          </div>

          <div className="flex items-center space-x-1.5">
            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
              From
            </span>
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
            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
              To
            </span>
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

      {loading ? (
        <div className="py-10 text-center bg-white/80 backdrop-blur-xs border border-indigo-100/90 rounded-2xl text-slate-500 space-y-2">
          <Loader2 className="w-5 h-5 animate-spin mx-auto text-indigo-600" />
          <p className="text-xs font-medium">Loading...</p>
        </div>
      ) : statementData ? (
        <div className="space-y-3">
          {/* 3 Direct-API Balance KPI Cards */}
          {hasBalances && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              {statementData.beginningBalance !== null &&
                statementData.beginningBalance !== undefined && (
                  <div className="bg-gradient-to-r from-white to-indigo-50/55 border border-indigo-100/90 border-l-4 border-l-indigo-500 rounded-2xl px-3.5 py-2.5 shadow-[0_2px_10px_rgba(99,102,241,0.04)]">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Beginning Balance
                    </span>
                    <strong className="font-mono text-base font-extrabold text-indigo-700 mt-0.5 block">
                      {formatMoney(statementData.beginningBalance)}
                    </strong>
                  </div>
                )}

              {statementData.endingBalance !== null &&
                statementData.endingBalance !== undefined && (
                  <div className="bg-gradient-to-r from-white to-purple-50/55 border border-indigo-100/90 border-l-4 border-l-purple-500 rounded-2xl px-3.5 py-2.5 shadow-[0_2px_10px_rgba(99,102,241,0.04)]">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Ending Balance
                    </span>
                    <strong className="font-mono text-base font-extrabold text-purple-700 mt-0.5 block">
                      {formatMoney(statementData.endingBalance)}
                    </strong>
                  </div>
                )}

              {statementData.currentBalance !== null &&
                statementData.currentBalance !== undefined && (
                  <div
                    className={`bg-gradient-to-r from-white ${
                      Number(statementData.currentBalance) > 0
                        ? 'to-rose-50/55 border-l-rose-500 border-rose-100/90'
                        : 'to-emerald-50/55 border-l-emerald-500 border-emerald-100/90'
                    } border border-l-4 rounded-2xl px-3.5 py-2.5 shadow-[0_2px_10px_rgba(99,102,241,0.04)]`}
                  >
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Current Balance
                    </span>
                    <strong
                      className={`font-mono text-base font-extrabold mt-0.5 block ${
                        Number(statementData.currentBalance) > 0
                          ? 'text-rose-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {formatMoney(statementData.currentBalance)}
                    </strong>
                  </div>
                )}
            </div>
          )}

          {/* Statement Ledger Table */}
          {rawEntries.length > 0 ? (
            <div className="bg-white border border-indigo-100/90 rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(99,102,241,0.04)]">
              {/* Quick Table Filter Strip */}
              <div className="px-3.5 py-2 bg-indigo-50/35 border-b border-indigo-100/80 flex flex-wrap items-center justify-between gap-2">
                <div className="relative">
                  <Search className="w-3 h-3 text-indigo-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={tableFilter}
                    onChange={(e) => setTableFilter(e.target.value)}
                    placeholder="Filter voucher, agreement, or description"
                    className="pl-7 pr-3 py-1 bg-white border border-indigo-200/80 rounded-xl text-[11px] text-slate-700 placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 focus:outline-hidden w-64"
                  />
                </div>
                <span className="text-[10px] font-semibold text-slate-500">
                  {filteredEntries.length} transaction{filteredEntries.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="max-h-[420px] overflow-auto">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead className="bg-indigo-50/50 text-[10px] text-indigo-900/65 font-bold uppercase tracking-wider border-b border-indigo-100/80 sticky top-0 z-10">
                    <tr>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Voucher No.</th>
                      <th className="py-2.5 px-3">Type</th>
                      {hasAgreementCol && <th className="py-2.5 px-3">Agreement / Plate</th>}
                      {hasDescriptionCol && <th className="py-2.5 px-3">Description</th>}
                      <th className="py-2.5 px-3 text-right">Debit</th>
                      <th className="py-2.5 px-3 text-right">Credit</th>
                      <th className="py-2.5 px-3 text-right">Running Balance</th>
                      {hasStatusCol && <th className="py-2.5 px-3 text-center">Status</th>}
                      {hasLinkCol && <th className="py-2.5 px-3 text-center">Link</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-indigo-50/80">
                    {paginatedEntries.map((row, idx) => {
                      const agrNo = row.agreementNo || row.agreement?.agreementNo || '';
                      const plateNo = row.agreement?.vehicle?.plateNo || '';
                      const descText = (row.description || row.notes || '').trim();
                      const typeLabel = row.subTypeText || row.typeName || 'Entry';
                      const debitVal = Number(row.debit ?? 0);
                      const creditVal = Number(row.credit ?? 0);

                      return (
                        <tr
                          key={`${row.id ?? ''}-${row.voucherNo ?? ''}-${idx}`}
                          className="hover:bg-indigo-50/30 transition-colors align-top"
                        >
                          <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                            {formatDateShort(row.date)}
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-indigo-700 whitespace-nowrap">
                            {row.voucherNo || '—'}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getTypeBadgeClasses(
                                typeLabel
                              )}`}
                            >
                              {typeLabel}
                            </span>
                          </td>
                          {hasAgreementCol && (
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              {agrNo ? (
                                <div>
                                  <span className="font-mono font-semibold text-slate-800 block">
                                    {agrNo}
                                  </span>
                                  {plateNo && (
                                    <span className="font-mono text-[10px] text-slate-400 block">
                                      {plateNo}
                                    </span>
                                  )}
                                </div>
                              ) : plateNo ? (
                                <span className="font-mono text-slate-700">{plateNo}</span>
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>
                          )}
                          {hasDescriptionCol && (
                            <td
                              className="py-2.5 px-3 text-slate-600 max-w-[280px] truncate"
                              title={descText}
                            >
                              {descText || '—'}
                            </td>
                          )}
                          <td className="py-2.5 px-3 font-mono text-right whitespace-nowrap text-slate-800 font-semibold">
                            {debitVal !== 0 ? formatMoney(debitVal) : <span className="text-slate-300">—</span>}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-right whitespace-nowrap text-emerald-700 font-semibold">
                            {creditVal !== 0 ? formatMoney(creditVal) : <span className="text-slate-300">—</span>}
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-right whitespace-nowrap text-slate-900">
                            {row.runningBalance !== null && row.runningBalance !== undefined
                              ? formatMoney(row.runningBalance)
                              : '—'}
                          </td>
                          {hasStatusCol && (
                            <td className="py-2.5 px-3 text-center whitespace-nowrap">
                              {row.statusName && row.statusName.toUpperCase() !== 'NA' ? (
                                <Badge variant="gray" className="text-[10px] py-0.5 px-2">
                                  {row.statusName}
                                </Badge>
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>
                          )}
                          {hasLinkCol && (
                            <td className="py-2.5 px-3 text-center whitespace-nowrap">
                              {row.link ? (
                                <a
                                  href={row.link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center space-x-1 text-indigo-600 hover:text-indigo-800 font-semibold"
                                  title="Open document"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>
                          )}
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
                    {Math.min(currentPage * PAGE_SIZE, filteredEntries.length)} of{' '}
                    {filteredEntries.length} transactions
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
          ) : (
            <div className="py-8 text-center bg-gradient-to-b from-indigo-50/25 to-white border border-dashed border-indigo-200/80 rounded-2xl text-slate-500 text-xs font-medium">
              {fromDate || toDate
                ? `No statement transactions recorded${fromDate ? ` from ${fromDate}` : ''}${toDate ? ` to ${toDate}` : ''}.`
                : 'No statement transactions recorded for this contact.'}
            </div>
          )}
        </div>
      ) : (
        <div className="py-10 text-center bg-gradient-to-br from-indigo-50/40 via-white/80 to-emerald-50/30 border border-dashed border-indigo-200/90 rounded-2xl space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-500 flex items-center justify-center mx-auto">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <p className="text-xs font-medium text-slate-500">
            {hasLoaded
              ? 'No statement records found for the selected criteria.'
              : 'Enter a Contact ID and date range above to view the Statement of Accounts.'}
          </p>
        </div>
      )}
    </div>
  );
};
