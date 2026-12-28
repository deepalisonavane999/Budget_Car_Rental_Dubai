import React, { useState, useEffect } from 'react';
import {
  FileText,
  Car,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { Badge } from '../components/common/Badge';
import { CommunicationDock } from '../components/communication/CommunicationDock';
import { AgreementItem } from '../services/apiService';

const formatDateTime = (iso?: string | null): string => {
  if (!iso) return '—';
  const [datePart, timePart] = iso.split(/T| /);
  if (!datePart) return '—';
  return timePart ? `${datePart} ${timePart.slice(0, 5)}` : datePart;
};

const calcDays = (start?: string | null, end?: string | null): number => {
  if (!start || !end) return 0;
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return 1;
  return Math.max(1, Math.round((e - s) / 86400000));
};

const getStatusVariant = (status?: string | null): 'green' | 'amber' | 'red' | 'gray' => {
  const s = (status || '').toLowerCase();
  if (s === 'open' || s === 'active' || s === 'confirmed') return 'green';
  if (s === 'preclosed' || s === 'pending' || s === 'new') return 'amber';
  if (s === 'cancelled' || s === 'voided' || s === 'noshow') return 'red';
  return 'gray';
};

const isAgreementOpen = (item: AgreementItem): boolean =>
  (item.agreementStatus || '').trim().toLowerCase() === 'open';

const getAgreementLabel = (item: AgreementItem): string =>
  item.agreementNo || item.bookingNo || String(item.id);

const getVehicleTitle = (item: AgreementItem): string => {
  const makeModel = [item.vehicle?.make, item.vehicle?.model].filter(Boolean).join(' ').trim();
  if (makeModel) return makeModel;
  return (
    item.vehicleGroup?.name ||
    item.vehicleGroup?.description ||
    item.vehicleType ||
    'Vehicle'
  );
};

const getVehicleGroupSubtitle = (item: AgreementItem, title: string): string => {
  const groupName = item.vehicleGroup?.name || item.vehicleGroup?.description || '';
  if (groupName && groupName.toLowerCase() !== title.toLowerCase()) {
    return groupName;
  }
  return '';
};

const getPlateNo = (item: AgreementItem): string =>
  item.vehicle?.plateNo || (item as any).plateNo || '';

const getPickupLocation = (item: AgreementItem): string =>
  item.pickupLocation || item.location || '';

const getReturnLocation = (item: AgreementItem): string =>
  item.closingLocation || item.returnLocation || item.location || '';

export const RentalsPage: React.FC = () => {
  const {
    agreementResults,
    commMode,
  } = useWorkspace();
  const [selectedRentalModal, setSelectedRentalModal] = useState<AgreementItem | null>(null);

  useEffect(() => {
    if (!selectedRentalModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedRentalModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedRentalModal]);

  const activeAgreements: AgreementItem[] = agreementResults.filter(isAgreementOpen);
  const previousAgreements: AgreementItem[] = agreementResults.filter((a) => !isAgreementOpen(a));

  return (
    <div className="flex-1 flex flex-col justify-start overflow-y-auto p-2 space-y-2 animate-fade-in select-text">
      {/* Upper Area: Rental Agreement Cards (Source: GetAgreementByDifferentFilters; Open = Active, else = Previous) */}
      <div className="space-y-2 shrink-0">
        {/* 1. Active Rental Card(s) (agreementStatus === 'Open') — hidden when none */}
        {activeAgreements.length > 0 &&
          activeAgreements.map((activeAgreement) => {
            const vehicleTitle = getVehicleTitle(activeAgreement);
            const vehicleSub = getVehicleGroupSubtitle(activeAgreement, vehicleTitle);
            const plate = getPlateNo(activeAgreement);
            const pickupLoc = getPickupLocation(activeAgreement);
            const returnLoc = getReturnLocation(activeAgreement);
            const days = calcDays(activeAgreement.startDate, activeAgreement.endDate);

            return (
              <div
                key={activeAgreement.id || getAgreementLabel(activeAgreement)}
                className="relative overflow-hidden bg-gradient-to-br from-white via-white to-emerald-50/45 border border-emerald-200/80 rounded-2xl p-3 pt-3.5 shadow-[0_6px_24px_rgba(16,185,129,0.08)]"
              >
                <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-emerald-400 via-teal-400 to-sky-400" />
                {/* Card Header */}
                <div className="flex items-center justify-between pb-2 border-b border-emerald-100/80">
                  <div className="flex items-center space-x-2">
                    <h2 className="text-xs font-bold text-slate-900 tracking-tight">
                      Active Rental — <span className="font-mono text-indigo-600">{getAgreementLabel(activeAgreement)}</span>
                    </h2>
                    <Badge
                      variant={getStatusVariant(activeAgreement.agreementStatus)}
                      dot
                      className="text-[10px] py-0.5 px-2.5"
                    >
                      {activeAgreement.agreementStatus || 'Open'}
                    </Badge>
                  </div>

                  <div className="flex items-center space-x-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedRentalModal(activeAgreement)}
                      className="px-3 py-1 bg-indigo-50/90 hover:bg-indigo-100 border border-indigo-200/80 text-indigo-700 rounded-xl text-[10px] font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
                    >
                      <FileText className="w-3 h-3 text-indigo-500" />
                      <span>Agreement Details</span>
                    </button>
                  </div>
                </div>

                {/* Card Content Grid */}
                <div className="grid grid-cols-12 gap-2.5 items-center pt-2 text-[11px]">
                  {/* Vehicle & Plate */}
                  <div className="col-span-4 flex items-center space-x-3 min-w-0">
                    <div className="w-10 h-10 bg-gradient-to-br from-indigo-50 to-sky-50 text-indigo-600 rounded-xl flex items-center justify-center border border-indigo-100 shrink-0">
                      <Car className="w-4 h-4" />
                    </div>
                    <div className="leading-tight min-w-0">
                      <h3 className="font-bold text-slate-900 text-xs truncate">
                        {vehicleTitle}
                      </h3>
                      {vehicleSub && (
                        <p className="text-slate-500 text-[10px] truncate">{vehicleSub}</p>
                      )}
                      {plate && (
                        <span className="inline-block mt-1 px-2 py-0.5 bg-indigo-50/80 text-indigo-700 font-mono text-[9px] font-semibold rounded-md border border-indigo-100">
                          {plate}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Pick-up Date & Location */}
                  <div className="col-span-3 leading-tight bg-indigo-50/35 border border-indigo-100/70 rounded-xl px-2.5 py-2 min-w-0">
                    <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider block">Pick-up Date</span>
                    <div className="font-bold text-slate-800 font-mono text-[11px] mt-0.5">
                      {formatDateTime(activeAgreement.startDate)}
                    </div>
                    {pickupLoc && (
                      <div className="text-slate-500 text-[10px] truncate mt-0.5" title={pickupLoc}>
                        {pickupLoc}
                      </div>
                    )}
                  </div>

                  {/* Return Date & Location */}
                  <div className="col-span-3 leading-tight bg-indigo-50/35 border border-indigo-100/70 rounded-xl px-2.5 py-2 min-w-0">
                    <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider block">Return Date</span>
                    <div className="font-bold text-slate-800 font-mono text-[11px] mt-0.5">
                      {formatDateTime(activeAgreement.endDate)}
                    </div>
                    {returnLoc && (
                      <div className="text-slate-500 text-[10px] truncate mt-0.5" title={returnLoc}>
                        {returnLoc}
                      </div>
                    )}
                  </div>

                  {/* Period */}
                  <div className="col-span-2 leading-tight bg-emerald-50/60 border border-emerald-100 rounded-xl px-2.5 py-2 text-center">
                    <span className="text-[9px] font-semibold text-emerald-600/80 uppercase tracking-wider block">Period</span>
                    <span className="font-bold text-emerald-800 text-xs mt-0.5 block">
                      {days} {days === 1 ? 'day' : 'days'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

        {/* 2. Previous Rentals (Non-Open agreements from GetAgreementByDifferentFilters) — hidden when none */}
        {previousAgreements.length > 0 && (
          <div className="soft-glass-card rounded-2xl p-3">
            <div className="flex items-center justify-between pb-2 border-b border-indigo-50">
              <div className="flex items-center space-x-2">
                <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                  Previous Rentals
                </h2>
                <span className="text-[11px] bg-indigo-50 text-indigo-600 border border-indigo-100/90 px-2 py-0.2 rounded-full font-mono font-bold">
                  {previousAgreements.length}
                </span>
              </div>
            </div>

            <div className="divide-y divide-indigo-50/90">
              {previousAgreements.map((item) => {
                const agrLabel = getAgreementLabel(item);
                const status = item.agreementStatus || 'Closed';
                const vehicleTitle = getVehicleTitle(item);
                const plate = getPlateNo(item);
                const pickupLoc = getPickupLocation(item);
                const returnLoc = getReturnLocation(item);
                const days = calcDays(item.startDate, item.endDate);

                return (
                  <div
                    key={item.id || agrLabel}
                    className="grid grid-cols-12 gap-2 items-center py-2.5 px-2 -mx-2 rounded-xl hover:bg-indigo-50/30 transition-colors text-[11px]"
                  >
                    {/* Agreement & Status */}
                    <div className="col-span-3 flex items-center space-x-2.5 min-w-0">
                      <div className="w-8 h-8 bg-indigo-50/70 border border-indigo-100 rounded-xl flex items-center justify-center shrink-0">
                        <Car className="w-4 h-4 text-indigo-500" />
                      </div>
                      <div className="leading-tight min-w-0">
                        <button
                          type="button"
                          onClick={() => setSelectedRentalModal(item)}
                          className="font-mono font-bold text-indigo-600 hover:text-indigo-800 text-[11px] truncate block text-left cursor-pointer"
                        >
                          {agrLabel}
                        </button>
                        <Badge
                          variant={getStatusVariant(status)}
                          dot
                          className="text-[9px] py-0 px-2 mt-0.5"
                        >
                          {status}
                        </Badge>
                      </div>
                    </div>

                    {/* Vehicle & Plate */}
                    <div className="col-span-3 leading-tight border-l border-indigo-50 pl-2.5 min-w-0">
                      <span className="text-[9px] text-slate-400 block">Vehicle</span>
                      <div className="font-semibold text-slate-800 text-[11px] truncate">
                        {vehicleTitle}
                      </div>
                      {plate && (
                        <span className="inline-block mt-0.5 px-1.5 py-0.2 bg-indigo-50/70 text-indigo-700 font-mono text-[9px] font-semibold rounded-md border border-indigo-100">
                          {plate}
                        </span>
                      )}
                    </div>

                    {/* Pick-up Date & Location */}
                    <div className="col-span-2 leading-tight border-l border-indigo-50 pl-2.5 min-w-0">
                      <span className="text-[9px] text-slate-400 block">Pick-up Date</span>
                      <div className="font-bold text-slate-800 font-mono text-[10px]">
                        {formatDateTime(item.startDate)}
                      </div>
                      {pickupLoc && (
                        <div className="text-slate-500 text-[9px] truncate" title={pickupLoc}>
                          {pickupLoc}
                        </div>
                      )}
                    </div>

                    {/* Return Date & Location */}
                    <div className="col-span-2 leading-tight border-l border-indigo-50 pl-2.5 min-w-0">
                      <span className="text-[9px] text-slate-400 block">Return Date</span>
                      <div className="font-bold text-slate-800 font-mono text-[10px]">
                        {formatDateTime(item.endDate)}
                      </div>
                      {returnLoc && (
                        <div className="text-slate-500 text-[9px] truncate" title={returnLoc}>
                          {returnLoc}
                        </div>
                      )}
                    </div>

                    {/* Period */}
                    <div className="col-span-2 leading-tight border-l border-indigo-50 pl-2.5">
                      <span className="text-[9px] text-slate-400 block">Period</span>
                      <span className="font-bold text-slate-900 text-[11px]">
                        {days} {days === 1 ? 'day' : 'days'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Lower Area: Customer Communication Dock */}
      {/*
      <div className="flex-1 min-h-0 overflow-hidden">
        <CommunicationDock
          phoneVariant="inbound"
          emailWrapUp={commMode === 'email'}
          linkedTicket="FIN-10482"
        />
      </div>
      */}

      {/* Rental Agreement Preview Modal */}
      {selectedRentalModal && (
        <div
          onClick={() => setSelectedRentalModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 select-text"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-[0_24px_60px_rgba(79,70,229,0.16)] border border-indigo-100/90 w-full max-w-lg overflow-hidden animate-fade-in"
          >
            <div className="px-5 py-3.5 bg-gradient-to-r from-indigo-50/90 via-purple-50/35 to-sky-50/75 border-b border-indigo-100/80 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-[0_4px_12px_rgba(79,70,229,0.28)] shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-xs tracking-tight">
                    Rental Agreement — <span className="font-mono text-indigo-600">{getAgreementLabel(selectedRentalModal)}</span>
                  </h3>
                  <p className="text-[10px] text-slate-500">Agreement Summary</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRentalModal(null)}
                className="w-8 h-8 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-100 text-slate-500 hover:text-indigo-700 flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-50/40 space-y-3 text-[11px]">
              <div className="grid grid-cols-2 gap-3 p-3.5 bg-white rounded-2xl border border-indigo-100/90 shadow-[0_2px_12px_rgba(99,102,241,0.04)]">
                <div>
                  <span className="text-slate-400 block text-[9px] uppercase font-semibold tracking-wider">Agreement Number</span>
                  <span className="font-bold font-mono text-indigo-700">
                    {getAgreementLabel(selectedRentalModal)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[9px] uppercase font-semibold tracking-wider">Status</span>
                  <div className="mt-0.5">
                    <Badge
                      variant={getStatusVariant(selectedRentalModal.agreementStatus || selectedRentalModal.bookingStatus)}
                      dot
                      className="text-[10px] py-0 px-2"
                    >
                      {selectedRentalModal.agreementStatus || selectedRentalModal.bookingStatus || '—'}
                    </Badge>
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 block text-[9px] uppercase font-semibold tracking-wider">Vehicle</span>
                  <span className="font-bold text-slate-900">
                    {getVehicleTitle(selectedRentalModal)}
                    {getPlateNo(selectedRentalModal) ? ` (${getPlateNo(selectedRentalModal)})` : ''}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[9px] uppercase font-semibold tracking-wider">Rental Period</span>
                  <span className="font-bold text-slate-900">
                    {calcDays(selectedRentalModal.startDate, selectedRentalModal.endDate)}{' '}
                    {calcDays(selectedRentalModal.startDate, selectedRentalModal.endDate) === 1 ? 'day' : 'days'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[9px] uppercase font-semibold tracking-wider">Pick-up</span>
                  <span className="font-semibold font-mono text-slate-800 block">
                    {formatDateTime(selectedRentalModal.startDate)}
                  </span>
                  {getPickupLocation(selectedRentalModal) && (
                    <span className="text-[10px] text-slate-500">
                      {getPickupLocation(selectedRentalModal)}
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-slate-400 block text-[9px] uppercase font-semibold tracking-wider">Return</span>
                  <span className="font-semibold font-mono text-slate-800 block">
                    {formatDateTime(selectedRentalModal.endDate)}
                  </span>
                  {getReturnLocation(selectedRentalModal) && (
                    <span className="text-[10px] text-slate-500">
                      {getReturnLocation(selectedRentalModal)}
                    </span>
                  )}
                </div>
                {selectedRentalModal.totalCharges !== null && selectedRentalModal.totalCharges !== undefined && (
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-semibold tracking-wider">Total Charges</span>
                    <span className="font-bold font-mono text-slate-900">
                      AED {Number(selectedRentalModal.totalCharges).toLocaleString()}
                    </span>
                  </div>
                )}
                {selectedRentalModal.manualAgreementNo && (
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-semibold tracking-wider">Manual Agreement</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {selectedRentalModal.manualAgreementNo}
                    </span>
                  </div>
                )}
              </div>
              {selectedRentalModal.notes && (
                <div className="p-3 bg-white rounded-2xl border border-indigo-100/90">
                  <span className="text-slate-400 block text-[9px] uppercase font-semibold tracking-wider mb-0.5">Notes</span>
                  <span className="text-slate-700">{selectedRentalModal.notes}</span>
                </div>
              )}
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedRentalModal(null)}
                  className="px-4 py-1.5 soft-btn-primary text-white rounded-xl font-semibold text-xs cursor-pointer transition-all"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
