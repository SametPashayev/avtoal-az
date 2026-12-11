import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, X, Check, Minus } from 'lucide-react';
import { getStructuredModelsForBrand } from '../data/carCatalog';

export default function ModelMultiSelect({ brand, selectedModels, onChange, extraModels = [] }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef(null);

  const structuredEntries = useMemo(
    () => getStructuredModelsForBrand(brand, extraModels),
    [brand, extraModels]
  );

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Close & clear search when brand changes
  useEffect(() => {
    setOpen(false);
    setSearch('');
  }, [brand]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return structuredEntries;

    const result = [];
    for (const item of structuredEntries) {
      if (typeof item === 'string') {
        if (item.toLowerCase().includes(q)) result.push(item);
      } else if (item && Array.isArray(item.models)) {
        const groupMatches = item.group.toLowerCase().includes(q);
        const matchingSub = groupMatches
          ? item.models
          : item.models.filter((m) => m.toLowerCase().includes(q));
        if (matchingSub.length > 0) {
          result.push({ group: item.group, models: matchingSub });
        }
      }
    }
    return result;
  }, [structuredEntries, search]);

  const toggleModel = (modelName) => {
    if (selectedModels.includes(modelName)) {
      onChange(selectedModels.filter((m) => m !== modelName));
    } else {
      onChange([...selectedModels, modelName]);
    }
  };

  const toggleGroup = (groupModels) => {
    const allSelected = groupModels.every((m) => selectedModels.includes(m));
    if (allSelected) {
      onChange(selectedModels.filter((m) => !groupModels.includes(m)));
    } else {
      const merged = Array.from(new Set([...selectedModels, ...groupModels]));
      onChange(merged);
    }
  };

  const summaryText =
    selectedModels.length === 0
      ? ''
      : selectedModels.length <= 2
      ? selectedModels.join(', ')
      : `${selectedModels.length} model seçilib`;

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        onClick={() => {
          if (brand) setOpen(true);
        }}
        className={`w-full flex items-center gap-1.5 px-3.5 py-3 rounded-xl border transition ${
          !brand
            ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
            : open
            ? 'border-[#0057FF] bg-white ring-2 ring-[#0057FF]/15'
            : 'border-slate-200 bg-slate-50 hover:bg-white cursor-pointer'
        }`}
      >
        <input
          type="text"
          disabled={!brand}
          value={open ? search : summaryText}
          onFocus={() => {
            if (brand) setOpen(true);
          }}
          onChange={(e) => {
            setSearch(e.target.value);
            if (!open) setOpen(true);
          }}
          placeholder={!brand ? 'Əvvəl marka seçin' : 'Modeli yazın'}
          className={`w-full bg-transparent text-sm font-semibold focus:outline-none ${
            !brand
              ? 'cursor-not-allowed text-slate-400 placeholder:text-slate-400'
              : 'text-[#0A0D14] placeholder:text-slate-400'
          }`}
        />

        {brand && selectedModels.length > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange([]);
              setSearch('');
            }}
            title="Modelləri təmizlə"
            className="text-slate-400 hover:text-[#FF6B00] p-0.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          disabled={!brand}
          onClick={(e) => {
            e.stopPropagation();
            if (brand) setOpen((v) => !v);
          }}
          className="text-slate-500 hover:text-[#0A0D14] p-0.5 cursor-pointer disabled:cursor-not-allowed"
        >
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {open && brand && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 bg-white border border-slate-200 rounded-2xl shadow-2xl max-h-72 overflow-y-auto py-1.5">
          {filteredEntries.length === 0 ? (
            <div className="px-4 py-3 text-xs text-slate-500 text-center">
              "{search}" üzrə model tapılmadı
            </div>
          ) : (
            filteredEntries.map((item) => {
              if (typeof item === 'string') {
                const checked = selectedModels.includes(item);
                return (
                  <button
                    type="button"
                    key={item}
                    onClick={() => toggleModel(item)}
                    className={`w-full px-4 py-2.5 flex items-center justify-between text-left text-sm transition cursor-pointer ${
                      checked ? 'bg-blue-50/70 font-bold text-[#0057FF]' : 'hover:bg-slate-50 text-[#0A0D14] font-medium'
                    }`}
                  >
                    <span>{item}</span>
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center transition ${
                        checked
                          ? 'bg-[#0057FF] border-[#0057FF] text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                    </span>
                  </button>
                );
              }

              // Grouped series + sub-models (Turbo.az style!)
              const groupModels = item.models;
              const selectedInGroup = groupModels.filter((m) => selectedModels.includes(m)).length;
              const allChecked = selectedInGroup === groupModels.length && groupModels.length > 0;
              const partialChecked = selectedInGroup > 0 && !allChecked;

              return (
                <div key={item.group} className="border-b border-slate-100 last:border-b-0">
                  {/* Group Header */}
                  <button
                    type="button"
                    onClick={() => toggleGroup(groupModels)}
                    className="w-full px-4 py-2.5 flex items-center justify-between text-left text-sm font-bold text-[#0A0D14] hover:bg-slate-50 cursor-pointer"
                  >
                    <span>{item.group}</span>
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center transition ${
                        allChecked || partialChecked
                          ? 'bg-[#0057FF] border-[#0057FF] text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {allChecked && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                      {partialChecked && <Minus className="w-3.5 h-3.5" strokeWidth={3} />}
                    </span>
                  </button>

                  {/* Sub-models with bullet */}
                  <div>
                    {groupModels.map((subModel) => {
                      const subChecked = selectedModels.includes(subModel);
                      return (
                        <button
                          type="button"
                          key={`${item.group}-${subModel}`}
                          onClick={() => toggleModel(subModel)}
                          className={`w-full pl-7 pr-4 py-2 flex items-center justify-between text-left text-sm transition cursor-pointer ${
                            subChecked
                              ? 'bg-blue-50/70 font-bold text-[#0057FF]'
                              : 'hover:bg-slate-50 text-slate-700 font-medium'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#0A0D14]" />
                            <span>{subModel}</span>
                          </span>
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center transition ${
                              subChecked
                                ? 'bg-[#0057FF] border-[#0057FF] text-white'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {subChecked && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
