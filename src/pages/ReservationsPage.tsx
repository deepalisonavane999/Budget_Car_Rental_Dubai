import React, { useState } from 'react';
import {
  Search,
  Send,
  CalendarPlus,
  Car,
  Edit3,
  CheckCircle2,
  XCircle,
  MapPin,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { apiService } from '../services/apiService';
import { Badge } from '../components/common/Badge';
import { CommunicationDock } from '../components/communication/CommunicationDock';

export const ReservationsPage: React.FC = () => {
  const {
    reservationQuote,
    bookingResults,
    hasSelectedVehicle,
    selectedVehicle,
    confirmReservationBooking,
    cancelReservationBooking,
    setIsFleetPickerOpen,
    openCreateBookingModal,
    openUpdateBookingModal,
    setVehicleGroups,
  } = useWorkspace();
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [cancellingBookingNo, setCancellingBookingNo] = useState<string | null>(null);
  const [confirmCancelBookingNo, setConfirmCancelBookingNo] = useState<string | null>(null);
  const hasExistingBooking = bookingResults.length > 0;

  const renderVehicleGroup = (vg: any): string => {
    if (!vg) return '—';
    if (typeof vg === 'string') return vg;
    if (typeof vg === 'object') return vg.name || vg.description || vg.groupNo || '—';
    return String(vg);
  };

  const getHistoryStatusVariant = (status?: string): 'green' | 'amber' | 'blue' | 'red' | 'gray' => {
    const s = (status || '').toLowerCase();
    if (s === 'confirmed' || s === 'open' || s === 'active') return 'green';
    if (s === 'preclosed' || s === 'new' || s === 'pending') return 'amber';
    if (s === 'quoted') return 'blue';
    if (s === 'cancelled' || s === 'voided' || s === 'noshow') return 'red';
    return 'gray';
  };

  const triggerNotice = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 4000);
  };

  const handleCheckAvailability = async () => {
    setIsBusy(true);
    try {
      const vgRes = await apiService.getVehicleGroups(1, 50);
      if (vgRes.success && vgRes.result?.items) {
        setVehicleGroups(vgRes.result.items);
      }
    } catch {
      // ignore
    }
    setIsBusy(false);
    setIsFleetPickerOpen(true);
  };

  const handleCreateBooking = () => {
    openCreateBookingModal();
  };

  const handleConfirmBooking = async () => {
    setIsBusy(true);
    const res = await confirmReservationBooking();
    setIsBusy(false);
    triggerNotice(res.message);
  };

  const handleUpdateBooking = () => {
    openUpdateBookingModal();
  };

  const handleCancelBookingCard = async (bookingNo: string) => {
    if (!bookingNo || cancellingBookingNo) return;
    setCancellingBookingNo(bookingNo);
    try {
      const res = await cancelReservationBooking(bookingNo);
      triggerNotice(res.message);
    } finally {
      setCancellingBookingNo(null);
      setConfirmCancelBookingNo(null);
    }
  };

  const handleCancelBooking = async () => {
    setIsBusy(true);
    const res = await cancelReservationBooking();
    setIsBusy(false);
    triggerNotice(res.message);
  };

  return (
    <div className="flex-1 flex flex-col justify-start overflow-y-auto p-3 space-y-3 animate-fade-in select-text">
      {/* Upper Area: Availability & Quote Engine */}
      <div className="space-y-3 shrink-0">
        <div className="bg-white border border-slate-200/90 rounded-lg p-3.5 shadow-xs space-y-3">
          {/* Header */}
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <h2 className="text-xs font-bold text-slate-900 tracking-tight">
                Availability &amp; Quote
              </h2>
            </div>

            {actionNotice && (
              <span className="text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-md font-semibold animate-fade-in truncate max-w-sm">
                {actionNotice}
              </span>
            )}
          </div>

          {/* Action Bar — Unified Button Heights & Clear Visual Hierarchy */}
          <div className="flex items-center flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCheckAvailability}
              disabled={isBusy}
              className="h-7 px-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-md text-[11px] font-semibold flex items-center space-x-1.5 shadow-2xs transition-colors cursor-pointer"
              title="Check vehicle availability"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Check Vehicle Availability</span>
            </button>

            {/*
            <button
              type="button"
              onClick={() => triggerNotice('Quote emailed to customer!')}
              className="h-7 px-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-md text-[11px] font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5 text-slate-500" />
              <span>Send Quote</span>
            </button>
            */}

            <div className="h-4 w-px bg-slate-200 mx-0.5 hidden sm:block" />

            <button
              type="button"
              onClick={handleCreateBooking}
              className="h-7 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-[11px] font-semibold flex items-center space-x-1.5 shadow-2xs transition-colors cursor-pointer"
              title="Open Create Booking drawer"
            >
              <CalendarPlus className="w-3.5 h-3.5 text-white" />
              <span>Create Booking</span>
            </button>

            {/*
            <button
              type="button"
              onClick={handleUpdateBooking}
              disabled={isBusy || !hasExistingBooking}
              className="h-7 px-3 bg-white border border-slate-300 hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 disabled:opacity-45 disabled:cursor-not-allowed text-slate-700 rounded-md text-[11px] font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
              title={!hasExistingBooking ? 'Create a booking first' : 'Open Update Booking modal to modify dates, vehicle, branch or charges'}
            >
              <Edit3 className="w-3.5 h-3.5 text-blue-600" />
              <span>Update</span>
            </button>

            <button
              type="button"
              onClick={handleCancelBooking}
              disabled={isBusy || !hasExistingBooking}
              title={!hasExistingBooking ? 'Create a booking first' : 'Cancel booking'}
              className="h-7 px-3 bg-white border border-rose-200 hover:bg-rose-50 disabled:opacity-45 disabled:cursor-not-allowed text-rose-600 rounded-md text-[11px] font-semibold flex items-center space-x-1 transition-colors cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5 text-rose-500" />
              <span>Cancel Booking</span>
            </button>
            */}
          </div>

          {/* Selected Vehicle Details (100% Real API Data from GetVehicles — shown only after selecting a vehicle) */}
          {hasSelectedVehicle && selectedVehicle && (
            <div className="bg-slate-50/70 border border-slate-200/80 rounded-lg px-2.5 py-2 space-y-2 animate-fade-in">
              {/* Row 1: Branch, Group, Fleet ID, Chassis & Availability */}
              <div className="grid grid-cols-2 sm:grid-cols-12 gap-2 pb-1.5 border-b border-slate-200/70 text-[10px] leading-tight items-center">
                <div className="sm:col-span-3 min-w-0">
                  <span className="text-[9px] text-slate-400 font-medium flex items-center space-x-1">
                    <MapPin className="w-2.5 h-2.5 text-blue-500 shrink-0" />
                    <span>Branch</span>
                  </span>
                  <div
                    className="font-semibold text-slate-700 truncate mt-0.5"
                    title={selectedVehicle.locationName || '—'}
                  >
                    {selectedVehicle.locationName || '—'}
                  </div>
                </div>

                <div className="sm:col-span-2 sm:border-l sm:border-slate-200/70 sm:pl-2 min-w-0">
                  <span className="text-[9px] text-slate-400 font-medium block">Vehicle Group</span>
                  <div className="font-semibold text-slate-700 mt-0.5 truncate">
                    {selectedVehicle.vehicleGroupName
                      ? `Group ${selectedVehicle.vehicleGroupName}`
                      : renderVehicleGroup(reservationQuote?.vehicleGroup)}
                  </div>
                </div>

                <div className="sm:col-span-2 sm:border-l sm:border-slate-200/70 sm:pl-2 min-w-0">
                  <span className="text-[9px] text-slate-400 font-medium block">Fleet ID</span>
                  <div className="font-mono font-semibold text-slate-700 mt-0.5 truncate">
                    {selectedVehicle.fleetCode || '—'}
                  </div>
                </div>

                <div className="sm:col-span-3 sm:border-l sm:border-slate-200/70 sm:pl-2 min-w-0">
                  <span className="text-[9px] text-slate-400 font-medium block">Chassis (VIN)</span>
                  <div
                    className="font-mono font-medium text-slate-700 mt-0.5 truncate"
                    title={selectedVehicle.chassisNo || '—'}
                  >
                    {selectedVehicle.chassisNo || '—'}
                  </div>
                </div>

                <div className="sm:col-span-2 sm:border-l sm:border-slate-200/70 sm:pl-2 flex items-center justify-between sm:block">
                  <span className="text-[9px] text-slate-400 font-medium block">Availability</span>
                  <Badge
                    variant={selectedVehicle.isBooked ? 'amber' : 'green'}
                    className="text-[9px] py-0 px-1.5 mt-0.5"
                  >
                    {selectedVehicle.isBooked ? 'Booked' : selectedVehicle.status || 'Available'}
                  </Badge>
                </div>
              </div>

              {/* Row 2: Selected Vehicle */}
              <div className="grid grid-cols-12 gap-2 items-center">
                {/* Selected Vehicle Card */}
                <div className="col-span-12">
                  <div
                    onClick={handleCheckAvailability}
                    className="flex items-center space-x-2.5 bg-white border border-slate-200/80 hover:border-blue-300 rounded-md px-2 py-1.5 cursor-pointer group transition-all"
                    title="Click to change selected vehicle"
                  >
                    <div className="w-8 h-8 bg-blue-50 group-hover:bg-blue-100 text-blue-600 rounded flex items-center justify-center border border-blue-100 transition-colors shrink-0">
                      <Car className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1 leading-tight">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-medium text-slate-800 text-[11px] group-hover:text-blue-600 transition-colors truncate">
                          {selectedVehicle.tariffGroupTitle ||
                            [selectedVehicle.make, selectedVehicle.model].filter(Boolean).join(' ') ||
                            '—'}
                        </h3>
                        {selectedVehicle.plateNo && (
                          <span className="font-mono font-medium text-blue-700 bg-blue-50 px-1 py-0 rounded border border-blue-200 text-[9px] shrink-0">
                            {selectedVehicle.plateNo}
                          </span>
                        )}
                      </div>
                      {(selectedVehicle.modelYear || selectedVehicle.exteriorColor) && (
                        <div className="flex items-center space-x-1.5 text-slate-500 text-[9px] mt-0.5">
                          {selectedVehicle.modelYear && <span>Year {selectedVehicle.modelYear}</span>}
                          {selectedVehicle.modelYear && selectedVehicle.exteriorColor && <span>•</span>}
                          {selectedVehicle.exteriorColor && <span>{selectedVehicle.exteriorColor}</span>}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Booking History Card (Real API data from GetBookingByDifferentFilters — shown only when bookings exist) */}
        {bookingResults.length > 0 && (
          <div className="bg-white border border-slate-200/90 rounded-lg p-3.5 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-slate-900 text-xs tracking-tight">
                  Booking History
                </h3>
                <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded-full font-mono font-semibold">
                  {bookingResults.length}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {bookingResults.map((item, idx) => {
                const refNo = item.agreementNo || item.bookingNo || `BKG-${item.id}`;
                const status = item.bookingStatus || item.agreementStatus || '';
                const branch = item.location || item.pickupLocation || item.vehicleGroup?.name || '';
                const startDate = item.startDate ? item.startDate.split('T')[0] : '';
                const endDate = item.endDate ? item.endDate.split('T')[0] : '';
                const prefix = ((item as any).agreementNoPrefix || refNo.replace(/\d.*$/, '')).toUpperCase();
                const isActualBooking =
                  (item as any).isBooking === true ||
                  (prefix.length >= 7 && prefix[3] === 'B') ||
                  Boolean((item as any).bookingConfirmationNumber);
                const statusLower = status.toLowerCase();
                const agrStatusLower = (item.agreementStatus || '').toLowerCase();
                const canModifyBooking =
                  isActualBooking &&
                  (statusLower === 'new' || statusLower === 'confirmed' || statusLower === 'pending') &&
                  !['closed', 'preclosed', 'cancelled', 'voided'].includes(agrStatusLower);

                return (
                  <div
                    key={item.id ?? idx}
                    className="bg-white border border-slate-200 hover:border-blue-300 rounded-lg p-3 shadow-md shadow-slate-200/80 hover:shadow-lg hover:shadow-slate-300/70 hover:-translate-y-0.5 transition-all flex flex-col justify-between space-y-2"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[9px] font-medium text-slate-400 uppercase tracking-wide block leading-none mb-0.5">
                            Booking No.
                          </span>
                          <span className="font-mono font-semibold text-blue-600 text-xs truncate block">
                            {refNo}
                          </span>
                        </div>
                        {status && (
                          <Badge
                            variant={getHistoryStatusVariant(status)}
                            className="text-[10px] py-0 px-2 shrink-0"
                          >
                            {status}
                          </Badge>
                        )}
                      </div>

                      {branch && (
                        <div className="min-w-0">
                          <span className="text-[9px] font-medium text-slate-400 uppercase tracking-wide block leading-none mb-0.5">
                            Pickup Branch
                          </span>
                          <span className="text-[11px] font-medium text-slate-700 truncate block" title={branch}>
                            {branch}
                          </span>
                        </div>
                      )}

                      {(startDate || endDate) && (
                        <div className={`grid ${startDate && endDate ? 'grid-cols-2' : 'grid-cols-1'} gap-2 pt-1 border-t border-slate-100`}>
                          {startDate && (
                            <div>
                              <span className="text-[9px] font-medium text-slate-400 uppercase tracking-wide block leading-none mb-0.5">
                                Pick-up Date
                              </span>
                              <span className="font-mono text-[10px] font-semibold text-slate-700">
                                {startDate}
                              </span>
                            </div>
                          )}
                          {endDate && (
                            <div className={startDate ? 'text-right' : ''}>
                              <span className="text-[9px] font-medium text-slate-400 uppercase tracking-wide block leading-none mb-0.5">
                                Return Date
                              </span>
                              <span className="font-mono text-[10px] font-semibold text-slate-700">
                                {endDate}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {canModifyBooking && (
                      <div className="pt-1.5 border-t border-slate-200/70 flex items-center justify-end space-x-1.5">
                        <button
                          type="button"
                          onClick={() => openUpdateBookingModal(item)}
                          className="px-2 py-0.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded text-[9px] font-semibold flex items-center space-x-0.5 transition-colors cursor-pointer"
                          title="Update Booking"
                        >
                          <Edit3 className="w-2.5 h-2.5 text-blue-600" />
                          <span>Update</span>
                        </button>
                        <button
                          type="button"
                          disabled={cancellingBookingNo === refNo}
                          onClick={() => setConfirmCancelBookingNo(refNo)}
                          className="px-2 py-0.5 bg-rose-50 hover:bg-rose-100 disabled:opacity-45 disabled:cursor-not-allowed text-rose-700 border border-rose-200 rounded text-[9px] font-semibold flex items-center space-x-0.5 transition-colors cursor-pointer"
                          title="Cancel Booking"
                        >
                          <XCircle className="w-2.5 h-2.5 text-rose-600" />
                          <span>{cancellingBookingNo === refNo ? 'Loading...' : 'Cancel'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Cancel Booking Confirmation Dialog */}
      {confirmCancelBookingNo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-2xs p-4 animate-fade-in">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-sm overflow-hidden">
            <div className="px-4 py-3 bg-rose-50/70 border-b border-rose-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <XCircle className="w-4 h-4 text-rose-600" />
                <h4 className="text-xs font-bold text-slate-900">Cancel Booking</h4>
              </div>
              <button
                type="button"
                disabled={Boolean(cancellingBookingNo)}
                onClick={() => setConfirmCancelBookingNo(null)}
                className="text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-4 text-xs text-slate-600">
              <p>
                Are you sure you want to cancel booking{' '}
                <span className="font-mono font-bold text-slate-900">{confirmCancelBookingNo}</span>?
              </p>
            </div>
            <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end space-x-2">
              <button
                type="button"
                disabled={Boolean(cancellingBookingNo)}
                onClick={() => setConfirmCancelBookingNo(null)}
                className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-50 text-slate-700 font-semibold rounded-lg text-xs cursor-pointer transition-colors"
              >
                No
              </button>
              <button
                type="button"
                disabled={Boolean(cancellingBookingNo)}
                onClick={() => handleCancelBookingCard(confirmCancelBookingNo)}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-bold rounded-lg text-xs cursor-pointer transition-colors"
              >
                {cancellingBookingNo ? 'Loading...' : 'Yes, Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lower Area: Customer Communication Dock with Chat Active */}
      {/*
      <div className="flex-1 min-h-0 overflow-hidden">
        <CommunicationDock linkedTicket="FIN-10482" />
      </div>
      */}
    </div>
  );
};
