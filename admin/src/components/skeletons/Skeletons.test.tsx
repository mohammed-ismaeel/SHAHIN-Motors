import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  Skeleton,
  SkeletonText,
  SkeletonCircle,
  SkeletonButton,
  DataTableSkeleton,
  DashboardSkeleton,
  VehicleManagementSkeleton,
  BrandManagementSkeleton,
  InquiryListSkeleton,
  AppointmentListSkeleton,
  SettingsSkeleton,
} from './index';

describe('Admin Skeleton System - Accessibility & Semantics', () => {
  describe('Base Primitives', () => {
    it('renders base Skeleton as decorative aria-hidden="true" by default', () => {
      render(<Skeleton className="w-20 h-6" data-testid="base-skeleton" />);
      const el = screen.getByTestId('base-skeleton');
      expect(el).toBeInTheDocument();
      expect(el).toHaveAttribute('aria-hidden', 'true');
      expect(el).not.toHaveAttribute('role');
      expect(el).not.toHaveAttribute('aria-busy');
    });

    it('renders base Skeleton with status semantics when asStatus is true', () => {
      render(<Skeleton asStatus label="Loading metric..." data-testid="status-skeleton" />);
      const el = screen.getByTestId('status-skeleton');
      expect(el).toBeInTheDocument();
      expect(el).toHaveAttribute('role', 'status');
      expect(el).toHaveAttribute('aria-busy', 'true');
      expect(screen.getByText('Loading metric...')).toHaveClass('sr-only');
    });

    it('renders SkeletonText as decorative aria-hidden="true"', () => {
      const { container } = render(<SkeletonText lines={4} data-testid="text-skel" />);
      const textContainer = screen.getByTestId('text-skel');
      expect(textContainer).toBeInTheDocument();
      expect(textContainer).toHaveAttribute('aria-hidden', 'true');
      const lines = container.querySelectorAll('.bg-white\\/\\[0\\.08\\]');
      expect(lines.length).toBe(4);
    });

    it('renders SkeletonCircle as decorative with rounded-full', () => {
      render(<SkeletonCircle size="w-12 h-12" data-testid="circle" />);
      const circle = screen.getByTestId('circle');
      expect(circle).toHaveAttribute('aria-hidden', 'true');
      expect(circle).toHaveClass('rounded-full');
      expect(circle).toHaveClass('w-12');
      expect(circle).toHaveClass('h-12');
    });

    it('renders SkeletonButton as decorative with proper dimensions', () => {
      render(<SkeletonButton size="lg" data-testid="btn" />);
      const btn = screen.getByTestId('btn');
      expect(btn).toHaveAttribute('aria-hidden', 'true');
      expect(btn).toHaveClass('h-11');
      expect(btn).toHaveClass('w-32');
    });
  });

  describe('DataTableSkeleton Semantics', () => {
    it('renders exactly ONE role="status" and marks all child cells aria-hidden', () => {
      const { container } = render(<DataTableSkeleton columns={5} rows={4} data-testid="table-skel" />);
      const table = screen.getByTestId('table-skel');
      expect(table).toBeInTheDocument();
      expect(table).toHaveAttribute('role', 'status');
      expect(table).toHaveAttribute('aria-busy', 'true');

      // Crucial accessibility rule: only 1 status region per table
      const statusRegions = container.querySelectorAll('[role="status"]');
      expect(statusRegions.length).toBe(1);

      // Verify English announcement
      expect(screen.getByText('Loading table records...')).toBeInTheDocument();

      // Rows are rendered
      const rows = table.querySelectorAll('tbody tr');
      expect(rows.length).toBe(4);
    });

    it('supports Arabic RTL announcement without duplicating status role', () => {
      const { container } = render(<DataTableSkeleton isRtl data-testid="rtl-table" />);
      const table = screen.getByTestId('rtl-table');
      expect(table).toHaveAttribute('dir', 'rtl');
      expect(screen.getByText('جاري تحميل سجلات الجدول...')).toBeInTheDocument();

      const statusRegions = container.querySelectorAll('[role="status"]');
      expect(statusRegions.length).toBe(1);
    });
  });

  describe('Page Level Skeletons - Single Status Region Verification', () => {
    it('DashboardSkeleton has exactly one status region and supports RTL', () => {
      const { container } = render(<DashboardSkeleton isRtl />);
      const dashboard = screen.getByTestId('dashboard-skeleton');
      expect(dashboard).toBeInTheDocument();
      expect(dashboard).toHaveAttribute('role', 'status');
      expect(dashboard).toHaveAttribute('aria-busy', 'true');
      expect(screen.getByText('جاري تحميل لوحة التحكم التنفيذية...')).toBeInTheDocument();

      // No nested role="status"
      const statusRegions = container.querySelectorAll('[role="status"]');
      expect(statusRegions.length).toBe(1);
    });

    it('VehicleManagementSkeleton has single status region and supports RTL', () => {
      const { container } = render(<VehicleManagementSkeleton rows={3} isRtl />);
      const root = screen.getByTestId('vehicle-management-skeleton');
      expect(root).toBeInTheDocument();
      expect(screen.getByText('جاري تحميل مخزون المركبات...')).toBeInTheDocument();

      const statusRegions = container.querySelectorAll('[role="status"]');
      expect(statusRegions.length).toBe(1);

      const rows = root.querySelectorAll('tbody tr');
      expect(rows.length).toBe(3);
    });

    it('BrandManagementSkeleton has single status region and supports RTL', () => {
      const { container } = render(<BrandManagementSkeleton rows={4} isRtl />);
      const root = screen.getByTestId('brand-management-skeleton');
      expect(root).toBeInTheDocument();
      expect(screen.getByText('جاري تحميل العلامات التجارية...')).toBeInTheDocument();

      const statusRegions = container.querySelectorAll('[role="status"]');
      expect(statusRegions.length).toBe(1);

      const rows = root.querySelectorAll('tbody tr');
      expect(rows.length).toBe(4);
    });

    it('InquiryListSkeleton has single status region and supports RTL', () => {
      const { container } = render(<InquiryListSkeleton rows={5} isRtl />);
      const root = screen.getByTestId('inquiry-list-skeleton');
      expect(root).toBeInTheDocument();
      expect(screen.getByText('جاري تحميل استفسارات العملاء...')).toBeInTheDocument();

      const statusRegions = container.querySelectorAll('[role="status"]');
      expect(statusRegions.length).toBe(1);

      const rows = root.querySelectorAll('tbody tr');
      expect(rows.length).toBe(5);
    });

    it('AppointmentListSkeleton has single status region and supports RTL', () => {
      const { container } = render(<AppointmentListSkeleton rows={3} isRtl />);
      const root = screen.getByTestId('appointment-list-skeleton');
      expect(root).toBeInTheDocument();
      expect(screen.getByText('جاري تحميل المواعيد المجدولة...')).toBeInTheDocument();

      const statusRegions = container.querySelectorAll('[role="status"]');
      expect(statusRegions.length).toBe(1);

      const rows = root.querySelectorAll('tbody tr');
      expect(rows.length).toBe(3);
    });

    it('SettingsSkeleton has single status region and supports RTL', () => {
      const { container } = render(<SettingsSkeleton isRtl />);
      const root = screen.getByTestId('settings-skeleton');
      expect(root).toBeInTheDocument();
      expect(root).toHaveAttribute('role', 'status');
      expect(screen.getByText('جاري تحميل إعدادات الصالة...')).toBeInTheDocument();

      const statusRegions = container.querySelectorAll('[role="status"]');
      expect(statusRegions.length).toBe(1);
    });
  });
});
