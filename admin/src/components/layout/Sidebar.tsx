import React, { useRef, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { useI18n, TranslationKey } from '../../i18n/I18nContext';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/utils';
import { queryClient, QUERY_POLICIES } from '../../lib/queryClient';
import { getDashboardOverview } from '../../api/dashboard';
import { vehicleApi } from '../../api/vehicles';
import { brandsApi } from '../../api/brands';
import { inquiriesApi } from '../../api/inquiries';
import { appointmentsApi } from '../../api/appointments';
import { getDamascusTodayYmd } from '../../utils/timezone';
import {
  LayoutDashboard,
  Car,
  Tag,
  Mail,
  Calendar,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  User as UserIcon,
} from 'lucide-react';

interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  to: string;
  labelKey: TranslationKey;
  icon: React.ElementType;
}

const navItems: NavItem[] = [
  { to: '/', labelKey: 'navOverview', icon: LayoutDashboard },
  { to: '/vehicles', labelKey: 'navVehicles', icon: Car },
  { to: '/brands', labelKey: 'navBrands', icon: Tag },
  { to: '/inquiries', labelKey: 'navInquiries', icon: Mail },
  { to: '/appointments', labelKey: 'navAppointments', icon: Calendar },
  { to: '/settings', labelKey: 'navSettings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
}) => {
  const { t, direction } = useI18n();
  const { user, logout } = useAuth();

  const isRtl = direction === 'rtl';

  // Hover intent debounce timer & chunk deduplication set
  const hoverTimerRef = useRef<NodeJS.Timeout | null>(null);
  const prefetchedChunksRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  const handlePrefetch = (to: string) => {
    // Protected API data must never be prefetched when unauthenticated
    if (!user) return;

    // Deduplicate dynamic chunk imports per session
    if (!prefetchedChunksRef.current.has(to)) {
      prefetchedChunksRef.current.add(to);
      switch (to) {
        case '/':
          import('../../pages/overview/OverviewPage');
          break;
        case '/vehicles':
          import('../../pages/vehicles/VehiclesPage');
          break;
        case '/brands':
          import('../../pages/brands/BrandsPage');
          break;
        case '/inquiries':
          import('../../pages/inquiries/InquiriesPage');
          break;
        case '/appointments':
          import('../../pages/appointments/AppointmentsPage');
          break;
        case '/settings':
          import('../../pages/settings/SettingsPage');
          break;
      }
    }

    // Prefetch primary query data into TanStack Query cache using exact policies
    switch (to) {
      case '/':
        queryClient.prefetchQuery({
          queryKey: ['admin', 'dashboard', 'overview'],
          queryFn: ({ signal }) => getDashboardOverview(signal),
          ...QUERY_POLICIES.overview,
        });
        break;
      case '/vehicles':
        queryClient.prefetchQuery({
          queryKey: ['admin-vehicles', 1, '', '', '', undefined, 'createdAt_desc'],
          queryFn: ({ signal }) =>
            vehicleApi.getVehicles({ page: 1, limit: 10, sortBy: 'createdAt_desc' }, signal),
          ...QUERY_POLICIES.catalogList,
        });
        queryClient.prefetchQuery({
          queryKey: ['admin-brands', 'select'],
          queryFn: ({ signal }) => vehicleApi.getBrands(signal),
          ...QUERY_POLICIES.dropdownList,
        });
        break;
      case '/brands':
        queryClient.prefetchQuery({
          queryKey: ['admin-brands', 1, '', undefined],
          queryFn: ({ signal }) =>
            brandsApi.getBrands({
              page: 1,
              limit: 10,
              sortBy: 'name',
              sortOrder: 'asc',
            }, signal),
          ...QUERY_POLICIES.catalogList,
        });
        break;
      case '/inquiries':
        queryClient.prefetchQuery({
          queryKey: ['admin-inquiries', 1, 10, '', 'ALL', 'ALL', '', '', 'createdAt', 'desc'],
          queryFn: ({ signal }) =>
            inquiriesApi.getInquiries({
              page: 1,
              limit: 10,
              sortBy: 'createdAt',
              sortOrder: 'desc',
            }, signal),
          ...QUERY_POLICIES.operationalList,
        });
        break;
      case '/appointments':
        {
          const todayStr = getDamascusTodayYmd();
          queryClient.prefetchQuery({
            queryKey: [
              'admin-appointments',
              1,
              10,
              '',
              'ALL',
              'ALL',
              'ALL',
              todayStr,
              '',
              'appointmentDate',
              'asc',
            ],
            queryFn: ({ signal }) =>
              appointmentsApi.getAppointments({
                page: 1,
                limit: 10,
                startDate: todayStr,
                sortBy: 'appointmentDate',
                sortOrder: 'asc',
              }, signal),
            ...QUERY_POLICIES.operationalList,
          });
        }
        break;
      case '/settings':
        break;
    }
  };

  // 150ms hover intent delay prevents incidental mouse-overs from triggering network requests
  const handleMouseEnter = (to: string) => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
    }
    hoverTimerRef.current = setTimeout(() => {
      handlePrefetch(to);
    }, 150);
  };

  const handleMouseLeave = () => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={cn(
          'fixed inset-y-0 z-50 flex flex-col bg-obsidian-950 border-white/10 transition-all duration-300 ease-in-out',
          isRtl ? 'right-0 border-l' : 'left-0 border-r',
          isCollapsed ? 'w-20' : 'w-64',
          // Mobile responsive classes
          'lg:translate-x-0',
          isMobileOpen
            ? 'translate-x-0'
            : isRtl
              ? 'translate-x-full lg:translate-x-0'
              : '-translate-x-full lg:translate-x-0',
        )}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/10 bg-obsidian-900/60">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 shrink-0 rounded border border-white/15 bg-black flex items-center justify-center overflow-hidden transition-all duration-300 hover:border-racing-red/60 hover:shadow-glow-red">
              <img
                src="/brand/logo.png"
                alt="SHAHIN Motors Official Logo"
                className="w-full h-full object-contain"
              />
            </div>
            {!isCollapsed && (
              <div className="flex flex-col truncate">
                <span className="text-sm font-bold tracking-widest text-white uppercase truncate">
                  {t('brandName')}
                </span>
                <span className="text-[10px] text-racing-red font-semibold tracking-wider uppercase truncate">
                  {t('brandTagline')}
                </span>
              </div>
            )}
          </div>

          {/* Desktop Collapse Toggle */}
          <button
            onClick={onToggleCollapse}
            className="hidden lg:flex p-1.5 rounded-md text-titanium-muted hover:text-white hover:bg-white/5 transition-colors"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? (
              isRtl ? (
                <ChevronLeft className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )
            ) : isRtl ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onCloseMobile}
                onMouseEnter={() => handleMouseEnter(item.to)}
                onMouseLeave={handleMouseLeave}
                onFocus={() => handlePrefetch(item.to)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3.5 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-150 group relative',
                    isActive
                      ? 'bg-racing-red/15 text-white font-semibold shadow-sm border border-racing-red/30'
                      : 'text-titanium-muted hover:bg-white/[0.04] hover:text-white',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {/* Active Accent Indicator */}
                    {isActive && (
                      <span
                        className={cn(
                          'absolute inset-y-1.5 w-1 rounded-full bg-racing-red shadow-glow-red',
                          isRtl ? 'right-0' : 'left-0',
                        )}
                      />
                    )}
                    <Icon
                      className={cn(
                        'w-5 h-5 shrink-0 transition-colors',
                        isActive
                          ? 'text-racing-red'
                          : 'text-titanium-muted group-hover:text-chrome',
                      )}
                    />
                    {!isCollapsed && (
                      <span className="truncate">{t(item.labelKey)}</span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* User Footer Profile & Logout */}
        <div className="p-3 border-t border-white/10 bg-obsidian-900/60">
          <div
            className={cn(
              'flex items-center gap-3 p-2 rounded-md bg-obsidian-850/80 border border-white/10',
              isCollapsed && 'justify-center p-1.5',
            )}
          >
            <div className="w-8 h-8 rounded-full bg-obsidian-800 border border-white/15 flex items-center justify-center shrink-0">
              <UserIcon className="w-4 h-4 text-racing-red" />
            </div>
            {!isCollapsed && (
              <div className="flex-1 truncate">
                <p className="text-xs font-semibold text-white truncate">
                  {user?.name || t('ownerRole')}
                </p>
                <p className="text-[11px] text-titanium-muted truncate">
                  {user?.email}
                </p>
              </div>
            )}
            <button
              onClick={() => logout()}
              title={t('logout')}
              className="p-1.5 text-titanium-muted hover:text-racing-red hover:bg-white/5 rounded transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
