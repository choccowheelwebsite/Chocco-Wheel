import React from 'react';

export interface Branch {
  id: string;
  name: string;
  tag: string;
  address: string;
  hours: string;
  phone: string;
  details: string;
  mapsUrl: string;
}

interface FindUsModalProps {
  isOpen: boolean;
  onClose: () => void;
  branches: Branch[];
}

export const FindUsModal: React.FC<FindUsModalProps> = ({
  isOpen,
  onClose,
  branches,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-[#220412]/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6 transition-opacity"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-card bg-[#fbf9f5] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-8 shadow-2xl border border-[#d3c2c7]/50 custom-scrollbar animate-pop-in">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-[#d3c2c7]/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#8d4d3f]/15 flex items-center justify-center text-[#8d4d3f]">
              <span className="material-symbols-outlined text-[24px]">storefront</span>
            </div>
            <div>
              <span className="text-xs text-[#8d4d3f] uppercase font-bold tracking-wider">
                Chocco Wheel Bake House
              </span>
              <h3 className="text-xl sm:text-2xl font-serif font-bold text-[#220412]">
                Our Branches
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-full hover:bg-[#efeeea] text-[#827377] hover:text-[#220412] transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[22px]">close</span>
          </button>
        </div>

        {/* 3 Branches */}
        <div className="space-y-4 pt-6">
          {branches.map((branch) => (
            <div
              key={branch.id}
              className="p-5 rounded-xl bg-[#f5f3ef] border border-[#d3c2c7]/50 hover:border-[#8d4d3f] hover:shadow-md hover:-translate-y-1 transition-all duration-300 shadow-xs"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#8d4d3f] text-white text-[11px] font-bold tracking-wide">
                    {branch.tag}
                  </span>
                  <h4 className="text-base sm:text-lg font-bold text-[#220412]">
                    Chocco Wheel – {branch.name}
                  </h4>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  Open Today
                </span>
              </div>

              <div className="mt-3 space-y-1.5 text-xs sm:text-sm text-[#504447]">
                <p className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-[#8d4d3f]">
                    location_on
                  </span>
                  <span>{branch.address}</span>
                </p>
                <p className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-[#8d4d3f]">
                    schedule
                  </span>
                  <span>{branch.hours}</span>
                </p>
                <p className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-[#8d4d3f]">
                    call
                  </span>
                  <span>{branch.phone}</span>
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#d3c2c7]/40 flex items-center justify-between">
                <span className="text-xs text-[#827377]">{branch.details}</span>
                <a
                  href={branch.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#8d4d3f] hover:underline"
                >
                  <span>Get Directions</span>
                  <span className="material-symbols-outlined text-[14px]">arrow_outward</span>
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* Modal Footer */}
        <div className="pt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-full bg-[#3c1828] text-[#fbf9f5] hover:bg-[#8d4d3f] text-sm font-semibold transition-colors cursor-pointer"
          >
            Close Window
          </button>
        </div>
      </div>
    </div>
  );
};
