import React, { Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AdminLayout } from './components/layout/AdminLayout';
import { RouteLoadingFallback } from './components/common/RouteLoadingFallback';
import { ChunkErrorBoundary } from './components/common/ChunkErrorBoundary';
import { lazyWithRetry } from './utils/lazyWithRetry';

// Route-level code splitting with automatic chunk retry and error handling
const LoginPage = lazyWithRetry(() =>
  import('./pages/login/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const OverviewPage = lazyWithRetry(() =>
  import('./pages/overview/OverviewPage').then((m) => ({ default: m.OverviewPage })),
);
const VehiclesPage = lazyWithRetry(() =>
  import('./pages/vehicles/VehiclesPage').then((m) => ({ default: m.VehiclesPage })),
);
const BrandsPage = lazyWithRetry(() =>
  import('./pages/brands/BrandsPage').then((m) => ({ default: m.BrandsPage })),
);
const InquiriesPage = lazyWithRetry(() =>
  import('./pages/inquiries/InquiriesPage').then((m) => ({ default: m.InquiriesPage })),
);
const AppointmentsPage = lazyWithRetry(() =>
  import('./pages/appointments/AppointmentsPage').then((m) => ({ default: m.AppointmentsPage })),
);
const SettingsPage = lazyWithRetry(() =>
  import('./pages/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const NotFoundPage = lazyWithRetry(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);

export const App: React.FC = () => {
  return (
    <ChunkErrorBoundary>
      <Routes>
        {/* Public Login Route */}
        <Route
          path="/login"
          element={
            <Suspense fallback={<RouteLoadingFallback fullScreen />}>
              <LoginPage />
            </Suspense>
          }
        />

        {/* Protected Admin Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route
              path="/"
              element={
                <Suspense fallback={<RouteLoadingFallback variant="overview" />}>
                  <OverviewPage />
                </Suspense>
              }
            />
            <Route
              path="/dashboard"
              element={
                <Suspense fallback={<RouteLoadingFallback variant="overview" />}>
                  <OverviewPage />
                </Suspense>
              }
            />
            <Route
              path="/vehicles"
              element={
                <Suspense fallback={<RouteLoadingFallback variant="vehicles" />}>
                  <VehiclesPage />
                </Suspense>
              }
            />
            <Route
              path="/brands"
              element={
                <Suspense fallback={<RouteLoadingFallback variant="brands" />}>
                  <BrandsPage />
                </Suspense>
              }
            />
            <Route
              path="/inquiries"
              element={
                <Suspense fallback={<RouteLoadingFallback variant="inquiries" />}>
                  <InquiriesPage />
                </Suspense>
              }
            />
            <Route
              path="/appointments"
              element={
                <Suspense fallback={<RouteLoadingFallback variant="appointments" />}>
                  <AppointmentsPage />
                </Suspense>
              }
            />
            <Route
              path="/settings"
              element={
                <Suspense fallback={<RouteLoadingFallback variant="settings" />}>
                  <SettingsPage />
                </Suspense>
              }
            />
            <Route
              path="*"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <NotFoundPage />
                </Suspense>
              }
            />
          </Route>
        </Route>
      </Routes>
    </ChunkErrorBoundary>
  );
};
