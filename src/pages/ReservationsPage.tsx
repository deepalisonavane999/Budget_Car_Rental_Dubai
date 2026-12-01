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
  Calendar,
  ShieldCheck,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { apiService } from '../services/apiService';
import { Badge } from '../components/common/Badge';
import { CommunicationDock } from '../components/communication/CommunicationDock';
// import { mockLeadHistory } from '../services/mockData';
import { mockLeadHistory, mockReservationQuote } from '../services/mockDataAccCollection';

export const ReservationsPage: React.FC = () => {
  const {
    reservationQuote,
    setReservationQuote,
    hasSelectedVehicle,
    checkVehicleAvailability,
    confirmReservationBooking,
    cancelReservationBooking,
    setIsFleetPickerOpen,
    openCreateBookingModal,
    openUpdateBookingModal,
    setVehicleGroups,
  } = useWorkspace();
  const [leadHistory] = useState(mockLeadHistory || []);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // Safe normalized quote and vehicle data to prevent render crashes
  const quote = reservationQuote || mockReservationQuote;
  const vehicle = quote.vehicle || mockReservationQuote.vehicle || {
    model: 'Small Sedan',
    group: 'Group AZ',
    seats: 5,
    bags: 2,
    transmission: 'Automatic',
    plateNo: '',
  };
  const quoteBreakdown = quote.quoteBreakdown || mockReservationQuote.quoteBreakdown || {
    rentalCharges: 190,
    vatAmount: 9.5,
    totalAmount: 199.5,
  };
  const refundableDeposit = quote.refundableDeposit ?? mockReservationQuote.refundableDeposit ?? 1000;

  const renderVehicleGroup = (vg: any): string => {
    if (!vg) return '—';
    if (typeof vg === 'string') return vg;
    if (typeof vg === 'object') return vg.name || vg.description || vg.groupNo || '—';
    return String(vg);
  };

  const getHistoryStatusVariant = (status?: string): 'green' | 'blue' | 'red' | 'gray' => {
    const s = (status || '').toLowerCase();
    if (s === 'confirmed') return 'green';
    if (s === 'quoted') return 'blue';
    if (s === 'cancelled') return 'red';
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
              <span className="text-[10px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full font-medium">
                Source: <span className="font-semibold text-slate-700">{quote.source || 'Direct'}</span>
              </span>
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
              title="Search vehicle availability with 7 filters (Branch, Reg Status, Plate, Model, Fleet, Chassis, Group)"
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
              title="Open Create Booking modal with ERP payload"
            >
              <CalendarPlus className="w-3.5 h-3.5 text-white" />
              <span>Create Booking</span>
            </button>

            <button
              type="button"
              onClick={handleConfirmBooking}
              disabled={isBusy}
              className="h-7 px-3 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 disabled:opacity-60 text-emerald-700 rounded-md text-[11px] font-semibold flex items-center space-x-1 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Confirm</span>
            </button>

            <button
              type="button"
              onClick={handleUpdateBooking}
              disabled={isBusy}
              className="h-7 px-3 bg-white border border-slate-300 hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 text-slate-700 rounded-md text-[11px] font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
              title="Open Update Booking modal to modify dates, vehicle, branch or charges"
            >
              <Edit3 className="w-3.5 h-3.5 text-blue-600" />
              <span>Update</span>
            </button>

            <button
              type="button"
              onClick={handleCancelBooking}
              disabled={isBusy}
              className="h-7 px-3 bg-white border border-rose-200 hover:bg-rose-50 disabled:opacity-60 text-rose-600 rounded-md text-[11px] font-semibold flex items-center space-x-1 transition-colors cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5 text-rose-500" />
              <span>Cancel Booking</span>
            </button>
          </div>

          {/* Quote & Vehicle Details (Shown only after a vehicle is selected) */}
          {hasSelectedVehicle && (
            <div className="bg-slate-50/70 border border-slate-200/80 rounded-lg px-2.5 py-2 space-y-2 animate-fade-in">
              {/* Row 1: Compact Trip Schedule & Group Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-12 gap-2 pb-1.5 border-b border-slate-200/70 text-[10px] leading-tight items-center">
                <div className="sm:col-span-3 min-w-0">
                  <span className="text-[9px] text-slate-400 font-medium flex items-center space-x-1">
                    <MapPin className="w-2.5 h-2.5 text-blue-500 shrink-0" />
                    <span>Pick-up</span>
                  </span>
                  <div className="flex items-baseline space-x-1.5 truncate mt-0.5" title={`${quote.pickupLocation || '—'} • ${quote.pickupDate || ''} ${quote.pickupTime || ''}`}>
                    <span className="font-semibold text-slate-700 truncate">{quote.pickupLocation || '—'}</span>
                    <span className="text-[9px] font-mono text-slate-500 shrink-0">
                      {quote.pickupDate || '—'} {quote.pickupTime || ''}
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-3 min-w-0 sm:border-l sm:border-slate-200/70 sm:pl-2">
                  <span className="text-[9px] text-slate-400 font-medium flex items-center space-x-1">
                    <MapPin className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                    <span>Return</span>
                  </span>
                  <div className="flex items-baseline space-x-1.5 truncate mt-0.5" title={`${quote.returnLocation || '—'} • ${quote.returnDate || ''} ${quote.returnTime || ''}`}>
                    <span className="font-semibold text-slate-700 truncate">{quote.returnLocation || '—'}</span>
                    <span className="text-[9px] font-mono text-slate-500 shrink-0">
                      {quote.returnDate || '—'} {quote.returnTime || ''}
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-2 sm:border-l sm:border-slate-200/70 sm:pl-2">
                  <span className="text-[9px] text-slate-400 font-medium flex items-center space-x-1">
                    <Calendar className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                    <span>Rental Type</span>
                  </span>
                  <div className="font-semibold text-slate-700 mt-0.5 truncate">
                    {quote.rentalType || 'Daily'} ({quote.rentalDays || 1}d)
                  </div>
                </div>

                <div className="sm:col-span-2 sm:border-l sm:border-slate-200/70 sm:pl-2">
                  <span className="text-[9px] text-slate-400 font-medium block">Vehicle Group</span>
                  <div className="font-semibold text-slate-700 mt-0.5 truncate">
                    {renderVehicleGroup(quote.vehicleGroup)}
                  </div>
                </div>

                <div className="sm:col-span-2 sm:border-l sm:border-slate-200/70 sm:pl-2 flex items-center justify-between sm:block">
                  <span className="text-[9px] text-slate-400 font-medium block">Availability</span>
                  <Badge variant="green" className="text-[9px] py-0 px-1.5 mt-0.5">
                    {quote.availabilityStatus || 'Available'}
                  </Badge>
                </div>
              </div>

              {/* Row 2: Selected Vehicle & Pricing Breakdown */}
              <div className="grid grid-cols-12 gap-2 items-center">
                {/* Selected Vehicle Card */}
                <div className="col-span-12 md:col-span-5">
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
                          {vehicle.model || 'Small Sedan'}
                        </h3>
                        {vehicle.plateNo && (
                          <span className="font-mono font-medium text-blue-700 bg-blue-50 px-1 py-0 rounded border border-blue-200 text-[9px] shrink-0">
                            {vehicle.plateNo}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-1.5 text-slate-500 text-[9px] mt-0.5">
                        <span>{vehicle.seats || 5} Seats</span>
                        <span>•</span>
                        <span>{vehicle.bags || 2} Bags</span>
                        <span>•</span>
                        <span>{vehicle.transmission || 'Automatic'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quote Total */}
                <div className="col-span-4 md:col-span-3 bg-white border border-slate-200/80 rounded-md px-2.5 py-1.5 leading-tight">
                  <span className="text-[9px] text-slate-400 font-medium block">
                    Quote Total (Rental + VAT)
                  </span>
                  <span className="font-mono font-semibold text-blue-600 text-xs block mt-0.5">
                    AED {Number(quoteBreakdown.totalAmount ?? 199.5).toLocaleString()}
                  </span>
                </div>

                {/* Security Deposit */}
                <div className="col-span-4 md:col-span-2 bg-white border border-slate-200/80 rounded-md px-2.5 py-1.5 leading-tight">
                  <span className="text-[9px] text-slate-400 font-medium block">
                    Deposit (Separate)
                  </span>
                  <span className="font-mono font-semibold text-slate-800 text-xs block mt-0.5">
                    AED {refundableDeposit.toLocaleString()}
                  </span>
                </div>

                {/* Eligibility */}
                <div className="col-span-4 md:col-span-2 bg-white border border-slate-200/80 rounded-md px-2.5 py-1.5 leading-tight">
                  <span className="text-[9px] text-slate-400 font-medium flex items-center space-x-1">
                    <ShieldCheck className="w-2.5 h-2.5 text-amber-500" />
                    <span>Eligibility</span>
                  </span>
                  <div className="mt-0.5">
                    <Badge variant="amber" className="text-[9px] py-0 px-1.5">
                      {quote.eligibilityCheck || 'Pending'}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Booking / Lead History Card */}
        <div className="bg-white border border-slate-200/90 rounded-lg p-3.5 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <h3 className="font-bold text-slate-900 text-xs tracking-tight">
                Booking / Lead History
              </h3>
              <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded-full font-mono font-semibold">
                {leadHistory.length}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {leadHistory.map((item, idx) => (
              <div
                key={idx}
                className="bg-slate-50/70 hover:bg-white border border-slate-200/80 hover:border-blue-200 rounded-md p-2.5 transition-all space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-blue-600 text-xs truncate">
                    {item.reference}
                  </span>
                  <Badge
                    variant={getHistoryStatusVariant(item.status)}
                    className="text-[10px] py-0 px-2 shrink-0"
                  >
                    {item.status}
                  </Badge>
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span className="truncate">{item.branch || item.vehicleGroup || 'Direct'}</span>
                  {item.pickupDate && item.pickupDate !== '—' && (
                    <span className="font-mono text-slate-600 shrink-0 ml-2">{item.pickupDate}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Lower Area: Customer Communication Dock with Chat Active */}
      {/*
      <div className="flex-1 min-h-0 overflow-hidden">
        <CommunicationDock linkedTicket="FIN-10482" />
      </div>
      */}
    </div>
  );
};
