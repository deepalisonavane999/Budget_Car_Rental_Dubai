import React, { lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';

// Optimized Lazy Loaded Page Components
const RentalsPage = lazy(() =>
  import('../pages/RentalsPage').then((m) => ({ default: m.RentalsPage }))
);
const ReservationsPage = lazy(() =>
  import('../pages/ReservationsPage').then((m) => ({ default: m.ReservationsPage }))
);
const BillingPage = lazy(() =>
  import('../pages/BillingPage').then((m) => ({ default: m.BillingPage }))
);
const OperationsPage = lazy(() =>
  import('../pages/OperationsPage').then((m) => ({ default: m.OperationsPage }))
);
const CasesPage = lazy(() =>
  import('../pages/CasesPage').then((m) => ({ default: m.CasesPage }))
);
const CXPulsePage = lazy(() =>
  import('../pages/CXPulsePage').then((m) => ({ default: m.CXPulsePage }))
);
const FunnelFlowPage = lazy(() =>
  import('../pages/FunnelFlowPage').then((m) => ({ default: m.FunnelFlowPage }))
);

const RedirectToDefault: React.FC = () => {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const hasCustomerParam = Boolean(params.get('mobile') || params.get('email'));
  const target = hasCustomerParam ? '/rentals' : '/reservations';
  return <Navigate to={`${target}${location.search}`} replace />;
};

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<AppLayout />}>
        {/* Default route: Reservations when no customer in URL, Rentals when customer screen-popped */}
        <Route index element={<RedirectToDefault />} />
        <Route path="rentals" element={<RentalsPage />} />
        <Route path="reservations" element={<ReservationsPage />} />
        <Route path="billing" element={<BillingPage />} />
        <Route path="operations" element={<OperationsPage />} />
        <Route path="cases" element={<CasesPage />} />
        <Route path="cx-pulse" element={<CXPulsePage />} />
        <Route path="funnel-flow" element={<FunnelFlowPage />} />
        {/* Catch-all redirect to avoid 404 on refresh, preserving search query */}
        <Route path="*" element={<RedirectToDefault />} />
      </Route>
    </Routes>
  );
};
