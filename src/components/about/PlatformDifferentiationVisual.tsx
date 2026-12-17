import React from 'react';
import { Building2, Eye, Layers, Sparkles, TrendingUp } from 'lucide-react';

export function PlatformDifferentiationVisual() {
  const layers = [
    {
      code: 'LAYER 01',
      title: 'Multi-Tenant Institutional Core',
      detail: 'Scoped campus workspaces, departments, and verified memberships',
      icon: Building2,
    },
    {
      code: 'LAYER 02',
      title: '4-Tier Granular Visibility Engine',
      detail: 'Private -> Institution -> Selected Investors -> Public Showcase',
      icon: Eye,
    },
    {
      code: 'LAYER 03',
      title: 'Unified Execution & Gemini AI Studio',
      detail: 'Kanban sprints, file vaults, roadmaps, and advisory review',
      icon: Sparkles,
    },
    {
      code: 'LAYER 04',
      title: 'Global Venture & Investor Bridge',
      detail: 'Curated pitch access, diligence bookmarks, and meeting requests',
      icon: TrendingUp,
    },
  ];

  return (
    <div className="relative rounded-2xl border border-neutral-200 dark:border-[#272727] bg-white dark:bg-[#151515] p-6 sm:p-7 overflow-hidden">
      {/* Ambient top-right orange accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-[radial-gradient(circle,rgba(245,166,35,0.18),transparent_70%)]"
      />

      <div className="relative z-10 flex items-center justify-between gap-4 pb-5 border-b border-neutral-200 dark:border-[#272727]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#F5A623]/15 border border-[#F5A623]/40 flex items-center justify-center text-[#C25E00] dark:text-[#F5A623]">
            <Layers className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-neutral-500 dark:text-[#A1A1AA]">
              Architecture Stack
            </p>
            <p className="text-sm font-semibold text-neutral-900 dark:text-white">
              Hybrid Ecosystem Blueprint
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono uppercase tracking-wider text-[#C25E00] dark:text-[#F5A623]">
          V2.0
        </span>
      </div>

      <div className="relative z-10 mt-6 space-y-3">
        {layers.map((layer, index) => {
          const Icon = layer.icon;
          return (
            <div key={layer.code} className="relative">
              {index < layers.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute left-6 top-14 bottom-[-14px] w-px bg-gradient-to-b from-[#F5A623]/55 to-[#272727]"
                />
              )}
              <div className="group flex items-start gap-4 rounded-xl border border-neutral-200 dark:border-[#272727] bg-neutral-50/70 dark:bg-[#111111] p-4 hover:border-[#F5A623]/60 transition-colors">
                <div className="w-10 h-10 rounded-lg border border-neutral-200 dark:border-[#272727] bg-white dark:bg-[#151515] flex items-center justify-center text-[#C25E00] dark:text-[#F5A623] shrink-0 group-hover:border-[#F5A623]/60 transition-colors">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-[#C25E00] dark:text-[#FF8C32]">
                      {layer.code}
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#F5A623]/70 group-hover:bg-[#FF8C32] transition-colors" />
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-neutral-900 dark:text-white">
                    {layer.title}
                  </h3>
                  <p className="mt-1 text-xs text-neutral-600 dark:text-[#A1A1AA] leading-relaxed">
                    {layer.detail}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
