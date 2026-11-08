'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

interface FaqAccordionProps {
  items: FaqItem[];
  locale: string;
}

export function FaqAccordion({ items }: FaqAccordionProps) {
  // Allow multiple or single open items. Tracking open items via Set or array for optimal UX.
  const [openIds, setOpenIds] = useState<string[]>(['q1']); // First item open by default for immediate preview

  const toggleItem = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <div data-testid="faq-accordion" className="w-full space-y-4">
      {items.map((item, index) => {
        const isOpen = openIds.includes(item.id);
        const buttonId = `faq-btn-${item.id}`;
        const panelId = `faq-panel-${item.id}`;

        return (
          <div
            key={item.id}
            data-testid={`faq-item-${item.id}`}
            className="border border-white/10 bg-obsidian-900/80 transition-all duration-300 hover:border-racing-red/40 backdrop-blur-sm shadow-luxury-card"
          >
            <h3 className="text-base font-medium">
              <button
                type="button"
                id={buttonId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleItem(item.id)}
                className="w-full p-5 sm:p-6 text-left rtl:text-right flex items-center justify-between gap-4 focus:outline-none focus-visible:ring-1 focus-visible:ring-racing-red transition-colors group"
              >
                <span className="flex items-center gap-3.5">
                  <span className="font-mono text-xs text-racing-red/80 font-bold shrink-0">
                    {index + 1 < 10 ? `0${index + 1}` : index + 1}
                  </span>
                  <span className="text-sm sm:text-base font-bold text-white group-hover:text-chrome transition-colors">
                    {item.question}
                  </span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-titanium-muted shrink-0 transition-transform duration-300 ${
                    isOpen ? 'rotate-180 text-racing-red' : ''
                  }`}
                />
              </button>
            </h3>

            {isOpen && (
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                data-testid={`faq-answer-${item.id}`}
                className="px-5 sm:px-6 pb-6 pt-1 text-xs sm:text-sm text-titanium-muted leading-relaxed border-t border-white/5 space-y-2 animate-fadeIn"
              >
                <p>{item.answer}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
