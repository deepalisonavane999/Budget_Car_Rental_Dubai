import React, { useState } from 'react';
import {
  FileText,
  Car,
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
  item.agreementNo || item.bookingNo || `#${item.id}`;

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
                className="bg-white border border-slate-200 rounded p-2.5 shadow-2xs"
              >
                {/* Card Header */}
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
                  <div className="flex items-center space-x-2">
                    <h2 className="text-xs font-bold text-slate-900 tracking-tight">
                      Active Rental — {getAgreementLabel(activeAgreement)}
                    </h2>
                    <Badge
                      variant={getStatusVariant(activeAgreement.agreementStatus)}
                      className="text-[10px] py-0 px-1.5"
                    >
                      {activeAgreement.agreementStatus || 'Open'}
                    </Badge>
                  </div>

                  <div className="flex items-center space-x-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedRentalModal(activeAgreement)}
                      className="px-2 py-0.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 rounded text-[10px] font-semibold flex items-center space-x-1 transition-colors cursor-pointer"
                    >
                      <FileText className="w-3 h-3 text-slate-500" />
                      <span>Agreement Details</span>
                    </button>
                  </div>
                </div>

                {/* Card Content Grid */}
                <div className="grid grid-cols-12 gap-2 items-center pt-1.5 text-[11px]">
                  {/* Vehicle & Plate */}
                  <div className="col-span-4 flex items-center space-x-2.5 min-w-0">
                    <div className="w-10 h-9 bg-blue-50 text-blue-600 rounded flex items-center justify-center border border-blue-100 shrink-0">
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
                        <span className="inline-block mt-0.5 px-1 py-0 bg-slate-100 text-slate-700 font-mono text-[9px] rounded border border-slate-200">
                          {plate}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Pick-up Date & Location */}
                  <div className="col-span-3 leading-tight border-l border-slate-100 pl-2 min-w-0">
                    <span className="text-[9px] text-slate-400 block">Pick-up Date</span>
                    <div className="font-bold text-slate-800 text-[11px]">
                      {formatDateTime(activeAgreement.startDate)}
                    </div>
                    {pickupLoc && (
                      <div className="text-slate-500 text-[10px] truncate" title={pickupLoc}>
                        {pickupLoc}
                      </div>
                    )}
                  </div>

                  {/* Return Date & Location */}
                  <div className="col-span-3 leading-tight border-l border-slate-100 pl-2 min-w-0">
                    <span className="text-[9px] text-slate-400 block">Return Date</span>
                    <div className="font-bold text-slate-800 text-[11px]">
                      {formatDateTime(activeAgreement.endDate)}
                    </div>
                    {returnLoc && (
                      <div className="text-slate-500 text-[10px] truncate" title={returnLoc}>
                        {returnLoc}
                      </div>
                    )}
                  </div>

                  {/* Period */}
                  <div className="col-span-2 leading-tight border-l border-slate-100 pl-2">
                    <span className="text-[9px] text-slate-400 block">Period</span>
                    <span className="font-bold text-slate-900 text-[11px]">
                      {days} {days === 1 ? 'day' : 'days'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

        {/* 2. Previous Rentals (Non-Open agreements from GetAgreementByDifferentFilters) */}
        <div className="bg-white border border-slate-200 rounded p-2.5 shadow-2xs">
          <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <h2 className="text-xs font-bold text-slate-900 tracking-tight">
                Previous Rentals
              </h2>
              <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0 rounded-full font-mono font-semibold">
                {previousAgreements.length}
              </span>
            </div>
          </div>

          {previousAgreements.length > 0 ? (
            <div className="divide-y divide-slate-100">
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
                    className="grid grid-cols-12 gap-2 items-center py-2 text-[11px]"
                  >
                    {/* Agreement # & Status */}
                    <div className="col-span-3 flex items-center space-x-2 min-w-0">
                      <div className="w-8 h-8 bg-slate-50 border border-slate-200 rounded flex items-center justify-center shrink-0">
                        <Car className="w-4 h-4 text-slate-500" />
                      </div>
                      <div className="leading-tight min-w-0">
                        <button
                          type="button"
                          onClick={() => setSelectedRentalModal(item)}
                          className="font-mono font-bold text-slate-900 hover:text-blue-600 text-[11px] truncate block text-left cursor-pointer"
                        >
                          {agrLabel}
                        </button>
                        <Badge
                          variant={getStatusVariant(status)}
                          className="text-[9px] py-0 px-1.5 mt-0.5"
                        >
                          {status}
                        </Badge>
                      </div>
                    </div>

                    {/* Vehicle & Plate */}
                    <div className="col-span-3 leading-tight border-l border-slate-100 pl-2 min-w-0">
                      <span className="text-[9px] text-slate-400 block">Vehicle</span>
                      <div className="font-semibold text-slate-800 text-[11px] truncate">
                        {vehicleTitle}
                      </div>
                      {plate && (
                        <span className="inline-block mt-0.5 px-1 py-0 bg-slate-100 text-slate-700 font-mono text-[9px] rounded border border-slate-200">
                          {plate}
                        </span>
                      )}
                    </div>

                    {/* Pick-up Date & Location */}
                    <div className="col-span-2 leading-tight border-l border-slate-100 pl-2 min-w-0">
                      <span className="text-[9px] text-slate-400 block">Pick-up Date</span>
                      <div className="font-bold text-slate-800 text-[10px]">
                        {formatDateTime(item.startDate)}
                      </div>
                      {pickupLoc && (
                        <div className="text-slate-500 text-[9px] truncate" title={pickupLoc}>
                          {pickupLoc}
                        </div>
                      )}
                    </div>

                    {/* Return Date & Location */}
                    <div className="col-span-2 leading-tight border-l border-slate-100 pl-2 min-w-0">
                      <span className="text-[9px] text-slate-400 block">Return Date</span>
                      <div className="font-bold text-slate-800 text-[10px]">
                        {formatDateTime(item.endDate)}
                      </div>
                      {returnLoc && (
                        <div className="text-slate-500 text-[9px] truncate" title={returnLoc}>
                          {returnLoc}
                        </div>
                      )}
                    </div>

                    {/* Period */}
                    <div className="col-span-2 leading-tight border-l border-slate-100 pl-2">
                      <span className="text-[9px] text-slate-400 block">Period</span>
                      <span className="font-bold text-slate-900 text-[11px]">
                        {days} {days === 1 ? 'day' : 'days'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-4 text-center text-slate-400 text-xs">
              No previous rentals found.
            </div>
          )}
        </div>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-2xs p-4 select-text">
          <div className="bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-fade-in">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <FileText className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-slate-800 text-xs">
                  Rental Agreement — {getAgreementLabel(selectedRentalModal)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRentalModal(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-4 space-y-3 text-[11px]">
              <div className="grid grid-cols-2 gap-2.5 p-2.5 bg-slate-50 rounded border border-slate-200">
                <div>
                  <span className="text-slate-400 block text-[9px]">Agreement Number</span>
                  <span className="font-bold font-mono text-slate-900">
                    {getAgreementLabel(selectedRentalModal)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[9px]">Status</span>
                  <span className="font-bold text-slate-900">
                    {selectedRentalModal.agreementStatus || selectedRentalModal.bookingStatus || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[9px]">Vehicle</span>
                  <span className="font-bold text-slate-900">
                    {getVehicleTitle(selectedRentalModal)}
                    {getPlateNo(selectedRentalModal) ? ` (${getPlateNo(selectedRentalModal)})` : ''}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[9px]">Rental Period</span>
                  <span className="font-bold text-slate-900">
                    {calcDays(selectedRentalModal.startDate, selectedRentalModal.endDate)}{' '}
                    {calcDays(selectedRentalModal.startDate, selectedRentalModal.endDate) === 1 ? 'day' : 'days'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[9px]">Pick-up</span>
                  <span className="font-semibold text-slate-800 block">
                    {formatDateTime(selectedRentalModal.startDate)}
                  </span>
                  {getPickupLocation(selectedRentalModal) && (
                    <span className="text-[10px] text-slate-500">
                      {getPickupLocation(selectedRentalModal)}
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-slate-400 block text-[9px]">Return</span>
                  <span className="font-semibold text-slate-800 block">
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
                    <span className="text-slate-400 block text-[9px]">Total Charges</span>
                    <span className="font-bold font-mono text-slate-900">
                      AED {Number(selectedRentalModal.totalCharges).toLocaleString()}
                    </span>
                  </div>
                )}
                {selectedRentalModal.manualAgreementNo && (
                  <div>
                    <span className="text-slate-400 block text-[9px]">Manual Agreement #</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {selectedRentalModal.manualAgreementNo}
                    </span>
                  </div>
                )}
              </div>
              {selectedRentalModal.notes && (
                <div className="p-2 bg-slate-50 rounded border border-slate-200">
                  <span className="text-slate-400 block text-[9px]">Notes</span>
                  <span className="text-slate-700">{selectedRentalModal.notes}</span>
                </div>
              )}
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedRentalModal(null)}
                  className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded font-semibold text-xs cursor-pointer"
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
