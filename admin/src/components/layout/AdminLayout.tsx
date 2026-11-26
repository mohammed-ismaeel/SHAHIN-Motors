import React, { useState, Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useI18n } from '../../i18n/I18nContext';
import { cn } from '../../lib/utils';
import { RouteLoadingFallback } from '../common/RouteLoadingFallback';

export const AdminLayout: React.FC = () => {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);
  const { direction } = useI18n();

  const isRtl = direction === 'rtl';

  return (
    <div className="min-h-screen bg-obsidian-950 text-white flex flex-col selection:bg-racing-red selection:text-white">
      {/* Sidebar Navigation */}
      <Sidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      {/* Main Content Area */}
      <div
        className={cn(
          'flex-1 flex flex-col transition-all duration-300 ease-in-out',
          isRtl
            ? isCollapsed
              ? 'lg:mr-20'
              : 'lg:mr-64'
            : isCollapsed
              ? 'lg:ml-20'
              : 'lg:ml-64',
        )}
      >
        <Header onOpenMobile={() => setIsMobileOpen(true)} />
        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
          <Suspense fallback={<RouteLoadingFallback />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
};
