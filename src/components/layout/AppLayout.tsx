import React, { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { CustomerSidebar } from './CustomerSidebar';
// import { CustomerActivitySidebar } from './CustomerActivitySidebar';
import { NavigationTabs } from '../common/NavigationTabs';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { CustomerEditModal } from '../modals/CustomerEditModal';
import { TransferCallModal } from '../modals/TransferCallModal';
import { AddPaymentCardModal } from '../modals/AddPaymentCardModal';
import { CustomerDocumentsDrawer } from '../modals/CustomerDocumentsDrawer';
import { VehicleFleetPickerModal } from '../modals/VehicleFleetPickerModal';
import { RentalExtensionModal } from '../modals/RentalExtensionModal';
import { RentalReturnModal } from '../modals/RentalReturnModal';
import { CreateBookingModal } from '../modals/CreateBookingModal';
import { useWorkspace } from '../../context/WorkspaceContext';

export const AppLayout: React.FC = () => {
  const { isLoadingCustomer, customerMode, agreementResults, activeNavTab } = useWorkspace();

  const isPendingRedirect =
    ((customerMode === 'new' || (customerMode === 'idle' && !isLoadingCustomer)) &&
      ['rentals', 'billing', 'operations'].includes(activeNavTab)) ||
    (customerMode === 'existing' && agreementResults.length === 0 && activeNavTab === 'rentals');

  return (
    <div className="h-screen w-screen flex flex-col pastel-mesh-bg overflow-hidden font-sans">
      {/* 1. Top Navigation Bar with Centered Module Tabs */}
      <NavigationTabs />

      {/* 2. Main Flex Workspace (Fits Window 100% with Clean Rails) */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Left Customer 360 Column (shown only when a registered customer profile is loaded) */}
        {customerMode === 'existing' && <CustomerSidebar />}

        {/* Center Workspace (Page Content + Communication Dock) */}
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden bg-transparent relative">
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {isLoadingCustomer || isPendingRedirect ? (
              <div className="flex-1 flex items-center justify-center text-xs text-indigo-400">
                Loading...
              </div>
            ) : (
              <ErrorBoundary>
                <Suspense
                  fallback={
                    <div className="flex-1 flex items-center justify-center text-xs text-indigo-400">
                      Loading...
                    </div>
                  }
                >
                  <Outlet />
                </Suspense>
              </ErrorBoundary>
            )}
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
