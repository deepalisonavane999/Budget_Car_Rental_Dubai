import React, { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { CheckCircle2, X } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { CustomerSidebar } from './CustomerSidebar';
// import { CustomerActivitySidebar } from './CustomerActivitySidebar';
import { NavigationTabs } from '../common/NavigationTabs';
import { SkeletonCard } from '../common/SkeletonCard';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { CustomerEditModal } from '../modals/CustomerEditModal';
import { TransferCallModal } from '../modals/TransferCallModal';
import { AddPaymentCardModal } from '../modals/AddPaymentCardModal';
import { CustomerDocumentsDrawer } from '../modals/CustomerDocumentsDrawer';
import { VehicleFleetPickerModal } from '../modals/VehicleFleetPickerModal';
import { RentalExtensionModal } from '../modals/RentalExtensionModal';
import { RentalReturnModal } from '../modals/RentalReturnModal';
import { CreateBookingModal } from '../modals/CreateBookingModal';

export const AppLayout: React.FC = () => {
  const { bookingSuccessMessage, setBookingSuccessMessage } = useWorkspace();

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-100 overflow-hidden font-sans">
      {/* 1. Top Navigation Bar with Centered Module Tabs */}
      <NavigationTabs />

      {/* Global Booking Success Notification Toast */}
      {bookingSuccessMessage && (
        <div className="fixed top-4 right-4 z-[9999] bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center space-x-3 border border-emerald-400 animate-fade-in max-w-md">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-bold text-xs">Booking Created Successfully</div>
            <div className="text-[11px] text-emerald-100 font-mono truncate">{bookingSuccessMessage}</div>
          </div>
          <button
            onClick={() => setBookingSuccessMessage(null)}
            className="text-white/80 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 2. Main Flex Workspace (Fits Window 100% with Clean Rails) */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Left Customer 360 Column (Full or Mini-Rail) */}
        <CustomerSidebar />

        {/* Center Workspace (Page Content + Communication Dock) */}
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden bg-[#f4f6f9] relative">
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <ErrorBoundary>
              <Suspense
                fallback={
                  <div className="p-3 space-y-3">
                    <SkeletonCard lines={2} />
                    <SkeletonCard lines={3} />
                  </div>
                }
              >
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </div>
        </main>

        {/* Right Customer Activity Timeline Column (Commented out for now) */}
        {/* <CustomerActivitySidebar /> */}
      </div>

      {/* Global Modals & Drawers */}
      <CustomerEditModal />
      <TransferCallModal />
      <AddPaymentCardModal />
      <CustomerDocumentsDrawer />
      <VehicleFleetPickerModal />
      <RentalExtensionModal />
      <RentalReturnModal />
      <CreateBookingModal />
    </div>
  );
};
