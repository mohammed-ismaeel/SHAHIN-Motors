import React from 'react';

export function CatalogFiltersSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      data-testid="catalog-filters-skeleton"
      className="w-full p-4 sm:p-6 bg-obsidian-900/80 border border-white/10 shadow-luxury-card space-y-4 animate-pulse motion-reduce:animate-none"
    >
      <span className="sr-only">Loading catalog filters...</span>

      {/* Top Filter Bar: Search Input + Select Dropdowns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="h-10 bg-obsidian-950 border border-white/10" />
        <div className="h-10 bg-obsidian-950 border border-white/10" />
        <div className="h-10 bg-obsidian-950 border border-white/10" />
        <div className="h-10 bg-obsidian-950 border border-white/10" />
      </div>

      {/* Bottom Filter Controls: Secondary Filters & Clear Button */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="h-8 w-24 bg-white/5 border border-white/10" />
          <div className="h-8 w-28 bg-white/5 border border-white/10" />
          <div className="h-8 w-24 bg-white/5 border border-white/10" />
        </div>
        <div className="h-8 w-28 bg-white/5 border border-white/10" />
      </div>
    </div>
  );
}
