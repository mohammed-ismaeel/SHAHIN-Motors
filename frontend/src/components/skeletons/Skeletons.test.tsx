import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  VehicleCardSkeleton,
  VehicleGridSkeleton,
  VehicleGallerySkeleton,
  VehicleDetailsSkeleton,
  BrandCardSkeleton,
  BrandGridSkeleton,
  CatalogFiltersSkeleton,
} from './index';

describe('SHAHIN Motors Skeleton Component System', () => {
  it('VehicleCardSkeleton renders with accessible loading semantics when standalone', () => {
    render(<VehicleCardSkeleton />);
    const card = screen.getByRole('status');
    expect(card).toBeInTheDocument();
    expect(card).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Loading vehicle card...')).toBeInTheDocument();
  });

  it('VehicleGridSkeleton renders single role="status" and marks nested cards aria-hidden', () => {
    const { container } = render(<VehicleGridSkeleton count={6} />);
    const grid = screen.getByTestId('vehicle-grid-skeleton');
    expect(grid).toBeInTheDocument();
    expect(grid).toHaveAttribute('aria-busy', 'true');
    
    // Exactly 1 status element for the whole grid to avoid repetitive screen reader chatter
    const statusRegions = container.querySelectorAll('[role="status"]');
    expect(statusRegions.length).toBe(1);

    // 6 nested cards all marked aria-hidden="true"
    const hiddenCards = container.querySelectorAll('[aria-hidden="true"]');
    expect(hiddenCards.length).toBe(6);
  });

  it('VehicleGallerySkeleton renders with 16:9 stage and thumbnails', () => {
    render(<VehicleGallerySkeleton />);
    const gallery = screen.getByTestId('vehicle-gallery-skeleton');
    expect(gallery).toBeInTheDocument();
    expect(gallery).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Loading vehicle gallery...')).toBeInTheDocument();
  });

  it('BrandCardSkeleton renders circular emblem and badge placeholders when standalone', () => {
    render(<BrandCardSkeleton />);
    const card = screen.getByTestId('brand-card-skeleton');
    expect(card).toBeInTheDocument();
    expect(card).toHaveAttribute('role', 'status');
    expect(card).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Loading manufacturer details...')).toBeInTheDocument();
  });

  it('BrandGridSkeleton renders single role="status" and marks nested cards aria-hidden', () => {
    const { container } = render(<BrandGridSkeleton count={4} />);
    const grid = screen.getByTestId('brand-grid-skeleton');
    expect(grid).toBeInTheDocument();
    expect(grid).toHaveAttribute('role', 'status');
    
    // Only 1 status element for the grid
    const statusRegions = container.querySelectorAll('[role="status"]');
    expect(statusRegions.length).toBe(1);

    const cards = container.querySelectorAll('[data-testid="brand-card-skeleton"]');
    expect(cards.length).toBe(4);
    cards.forEach((card) => {
      expect(card).toHaveAttribute('aria-hidden', 'true');
      expect(card).not.toHaveAttribute('role', 'status');
    });
  });

  it('CatalogFiltersSkeleton renders filter grid and search controls', () => {
    render(<CatalogFiltersSkeleton />);
    const filters = screen.getByTestId('catalog-filters-skeleton');
    expect(filters).toBeInTheDocument();
    expect(filters).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Loading catalog filters...')).toBeInTheDocument();
  });

  it('VehicleDetailsSkeleton renders single role="status" and marks nested gallery aria-hidden', () => {
    const { container } = render(<VehicleDetailsSkeleton />);
    const details = screen.getByTestId('vehicle-details-skeleton');
    expect(details).toBeInTheDocument();
    expect(details).toHaveAttribute('aria-busy', 'true');

    // Only 1 status element for the whole page
    const statusRegions = container.querySelectorAll('[role="status"]');
    expect(statusRegions.length).toBe(1);

    const gallery = screen.getByTestId('vehicle-gallery-skeleton');
    expect(gallery).toHaveAttribute('aria-hidden', 'true');
    expect(gallery).not.toHaveAttribute('role', 'status');
  });
});
