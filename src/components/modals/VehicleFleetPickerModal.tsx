import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Car,
  Check,
  RefreshCw,
  Search,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Gauge,
  Fuel,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { CompactSearchDropdown } from '../common/CompactSearchDropdown';
import { useDebouncedCallback } from '../../hooks/useDebounce';
import {
  apiService,
  VehicleItem,
  LocationItem,
  MakeModelItem,
  VehicleSpecificationItem,
  GetVehiclesParams,
} from '../../services/apiService';

interface RegistrationStatusInfo {
  status: 'valid' | 'expiring_soon' | 'expired' | 'unknown';
  label: string;
  badgeVariant: 'green' | 'amber' | 'red' | 'gray';
  daysLeft?: number;
}

const VEHICLE_STATUS_OPTIONS = [
  { value: '', label: 'Select status' },
  { value: '1', label: 'Available' },
  { value: '2', label: 'Not Ready' },
  { value: '8', label: 'Custody' },
];

const FLEET_TYPE_OPTIONS = [
  { value: '', label: 'Select fleet type' },
  { value: '1', label: 'Rental' },
  { value: '2', label: 'Lease' },
  { value: '3', label: 'Replacement' },
  { value: '5', label: 'Workshop' },
  { value: '8', label: 'Lease to Own' },
  { value: '9', label: 'Rental Used Car Sale' },
  { value: '10', label: 'Lease Used Car Sale' },
];

const PAGE_SIZE = 10;

interface FilterState {
  status: string;
  vehicleGroupId: string;
  locationId: string;
  makeId: string;
  modelId: string;
  specifications: string;
  fleetType: string;
  plateNo: string;
  fleetCode: string;
  chassisNo: string;
  modelYear: string;
}

const DEFAULT_FILTERS: FilterState = {
  status: '',
  vehicleGroupId: '',
  locationId: '',
  makeId: '',
  modelId: '',
  specifications: '',
  fleetType: '',
  plateNo: '',
  fleetCode: '',
  chassisNo: '',
  modelYear: '',
};

export const VehicleFleetPickerModal: React.FC = () => {
  const {
    vehicleGroups,
    setVehicleGroups,
    locations,
    isFleetPickerOpen,
    setIsFleetPickerOpen,
    selectVehicleForQuote,
    reservationQuote,
  } = useWorkspace();

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);

  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [loadingVehicles, setLoadingVehicles] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Reference datasets
  const [availableLocations, setAvailableLocations] = useState<LocationItem[]>(locations || []);
  const [makeModels, setMakeModels] = useState<MakeModelItem[]>([]);
  const [specifications, setSpecifications] = useState<VehicleSpecificationItem[]>([]);
  const [loadingSpecs, setLoadingSpecs] = useState(false);

  const requestSeqRef = useRef(0);
  const hasInitializedRef = useRef(false);

  const getRegStatus = (dateStr?: string): RegistrationStatusInfo => {
    if (!dateStr) {
      return { status: 'unknown', label: 'No Reg Date', badgeVariant: 'gray' };
    }
    const targetDate = new Date(dateStr);
    if (isNaN(targetDate.getTime())) {
      return { status: 'unknown', label: 'Invalid Date', badgeVariant: 'gray' };
    }

    const today = new Date();
    const targetMidnight = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
    const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const diffDays = Math.round((targetMidnight.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return {
        status: 'expired',
        label: `Expired (${Math.abs(diffDays)}d ago)`,
        badgeVariant: 'red',
        daysLeft: diffDays,
      };
    } else if (diffDays <= 30) {
      return {
        status: 'expiring_soon',
        label: `Expiring (${diffDays}d left)`,
        badgeVariant: 'amber',
        daysLeft: diffDays,
      };
    } else {
      const formattedMonth = targetDate.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
      return {
        status: 'valid',
        label: `Valid until ${formattedMonth}`,
        badgeVariant: 'green',
        daysLeft: diffDays,
      };
    }
  };

  // Deduplicated & sorted reference dropdown lists
  const uniqueLocations = useMemo(() => {
    const map = new Map<number, LocationItem>();
    for (const loc of availableLocations) {
      if (loc.id && loc.name?.trim() && !map.has(loc.id)) {
        map.set(loc.id, loc);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [availableLocations]);

  const uniqueMakes = useMemo(() => {
    const map = new Map<number, string>();
    for (const item of makeModels) {
      const mId = item.makes?.id ?? item.makeId;
      const mName = item.makes?.name?.trim();
      if (mId && mName && !map.has(mId)) {
        map.set(mId, mName);
      }
    }
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [makeModels]);

  const filteredModels = useMemo(() => {
    const selectedMake = Number(filters.makeId);
    const list = selectedMake > 0
      ? makeModels.filter((m) => (m.makes?.id ?? m.makeId) === selectedMake)
      : makeModels;
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [makeModels, filters.makeId]);

  const executeVehicleSearch = async (targetFilters: FilterState, page = 1) => {
    const seq = ++requestSeqRef.current;
    setLoadingVehicles(true);
    setErrorMsg(null);
    setCurrentPage(page);

    try {
      const params: GetVehiclesParams = {
        pageNumber: page,
      };
      if (targetFilters.status) params.status = Number(targetFilters.status);
      if (targetFilters.vehicleGroupId) params.vehicleGroupId = Number(targetFilters.vehicleGroupId);
      if (targetFilters.locationId) params.locationId = Number(targetFilters.locationId);
      if (targetFilters.makeId) params.makeId = Number(targetFilters.makeId);
      if (targetFilters.modelId) params.modelId = Number(targetFilters.modelId);
      if (targetFilters.specifications) params.specifications = Number(targetFilters.specifications);
      if (targetFilters.fleetType) params.fleetType = Number(targetFilters.fleetType);
      if (targetFilters.plateNo.trim()) params.plateNo = targetFilters.plateNo.trim();
      if (targetFilters.fleetCode.trim()) params.fleetCode = targetFilters.fleetCode.trim();
      if (targetFilters.chassisNo.trim()) params.chassisNo = targetFilters.chassisNo.trim();
      if (targetFilters.modelYear.trim()) params.modelYear = targetFilters.modelYear.trim();

      const res = await apiService.getVehicles(params);
      if (seq !== requestSeqRef.current) return;

      if (res.success && res.result) {
        const items = res.result.items || [];
        setVehicles(items);
        setTotalCount(res.result.totalCount ?? items.length);
      } else {
        setVehicles([]);
        setTotalCount(0);
        setErrorMsg(res.error || 'No vehicles found.');
      }
    } catch {
      if (seq !== requestSeqRef.current) return;
      setVehicles([]);
      setTotalCount(0);
      setErrorMsg('Unable to load vehicles right now.');
    } finally {
      if (seq === requestSeqRef.current) {
        setLoadingVehicles(false);
      }
    }
  };

  const debouncedVehicleSearch = useDebouncedCallback(
    (targetFilters: FilterState, page = 1) => {
      executeVehicleSearch(targetFilters, page);
    },
    350
  );

  const debouncedTextFilterSearch = useDebouncedCallback(
    (targetFilters: FilterState, page = 1) => {
      executeVehicleSearch(targetFilters, page);
    },
    450
  );

  // Load vehicle list immediately + reference dropdowns in background when modal opens
  useEffect(() => {
    if (!isFleetPickerOpen) return;

    // Prioritize initial vehicle search so cards appear immediately without waiting for dropdown APIs
    if (!hasInitializedRef.current) {
      hasInitializedRef.current = true;
      executeVehicleSearch(filters, 1);
    }

    apiService.getVehicleGroups(1, 100).then((res) => {
      if (res.success && res.result?.items?.length) {
        setVehicleGroups(res.result.items);
      }
    });

    if (!locations || locations.length === 0) {
      apiService.getLocations(1, 200).then((locRes) => {
        if (locRes.success && locRes.result?.items) {
          setAvailableLocations(locRes.result.items);
        }
      });
    } else {
      setAvailableLocations(locations);
    }

    if (makeModels.length === 0) {
      apiService.getMakeAndModel(1, 500).then((mmRes) => {
        if (mmRes.success && mmRes.result?.items) {
          setMakeModels(mmRes.result.items);
        }
      });
    }
  }, [isFleetPickerOpen]);

  // Load vehicle specifications dynamically based on selected VehicleGroupId (debounced)
  useEffect(() => {
    if (!isFleetPickerOpen) return;
    let active = true;
    const gid = filters.vehicleGroupId ? Number(filters.vehicleGroupId) : undefined;
    const timer = window.setTimeout(() => {
      setLoadingSpecs(true);
      apiService
        .getVehicleSpecifications(gid)
        .then((res) => {
          if (!active) return;
          if (res.success && res.result?.items) {
            setSpecifications(res.result.items);
          } else {
            setSpecifications([]);
          }
        })
        .finally(() => {
          if (active) setLoadingSpecs(false);
        });
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [isFleetPickerOpen, filters.vehicleGroupId]);

  const extraFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.makeId) count++;
    if (filters.modelId) count++;
    if (filters.specifications) count++;
    if (filters.fleetType) count++;
    if (filters.plateNo.trim()) count++;
    if (filters.fleetCode.trim()) count++;
    if (filters.chassisNo.trim()) count++;
    if (filters.modelYear.trim()) count++;
    return count;
  }, [filters]);

  const activeFiltersCount = useMemo(() => {
    let count = extraFiltersCount;
    if (filters.status) count++;
    if (filters.vehicleGroupId) count++;
    if (filters.locationId) count++;
    return count;
  }, [filters, extraFiltersCount]);

  const isNonDefault = useMemo(() => {
    return (
      filters.status !== DEFAULT_FILTERS.status ||
      Boolean(filters.vehicleGroupId) ||
      Boolean(filters.locationId) ||
      extraFiltersCount > 0
    );
  }, [filters, extraFiltersCount]);

  const handleFilterChange = (key: keyof FilterState, value: string, immediate = false) => {
    const next: FilterState = { ...filters, [key]: value };
    if (key === 'makeId') {
      next.modelId = '';
    }
    if (key === 'vehicleGroupId') {
      next.specifications = '';
    }
    setFilters(next);
    if (immediate) {
      debouncedTextFilterSearch.cancel();
      debouncedVehicleSearch.run(next, 1);
    } else {
      debouncedVehicleSearch.cancel();
      debouncedTextFilterSearch.run(next, 1);
    }
  };

  const handleSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    debouncedVehicleSearch.cancel();
    debouncedTextFilterSearch.cancel();
    executeVehicleSearch(filters, 1);
  };

  const handleResetFilters = () => {
    debouncedVehicleSearch.cancel();
    debouncedTextFilterSearch.cancel();
    setFilters(DEFAULT_FILTERS);
    executeVehicleSearch(DEFAULT_FILTERS, 1);
  };

  if (!isFleetPickerOpen) return null;

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const startIndex = totalCount > 0 ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const endIndex = Math.min(currentPage * PAGE_SIZE, totalCount);

  const handleSelectCar = (veh: VehicleItem) => {
    const matchedGroup =
      vehicleGroups.find((g) => g.id === veh.vehicleGroupId) ||
      (filters.vehicleGroupId
        ? vehicleGroups.find((g) => g.id === Number(filters.vehicleGroupId))
        : undefined);
    const vehicleTitle =
      veh.tariffGroupTitle ||
      (veh.vehicleGroupName ? `Group ${veh.vehicleGroupName}` : matchedGroup?.name || 'Fleet Vehicle');
    const vehicleCategory =
      veh.vehicleGroupName
        ? `Group ${veh.vehicleGroupName}`
        : matchedGroup?.description || matchedGroup?.name || 'Fleet';

    let resolvedLocationId = veh.locationId;
    if (!resolvedLocationId && veh.locationName) {
      const matchedLoc = availableLocations.find(
        (l) => l.name.toLowerCase() === veh.locationName?.toLowerCase()
      );
      if (matchedLoc) resolvedLocationId = matchedLoc.id;
    }

    const resolvedLocationName =
      veh.locationName ||
      availableLocations.find((l) => l.id === resolvedLocationId)?.name ||
      '';

    selectVehicleForQuote({
      model: vehicleTitle,
      group: vehicleCategory,
      plateNo: veh.plateNo,
      locationId: resolvedLocationId,
      locationName: resolvedLocationName,
      tariffGroupId: veh.tariffGroupId,
      vehicleItem: {
        ...veh,
        locationId: resolvedLocationId ?? veh.locationId,
        locationName: resolvedLocationName || veh.locationName,
      },
    });
    setIsFleetPickerOpen(false);
  };

  const getColorSwatch = (color?: string | null): string => {
    const c = (color || '').toLowerCase();
    if (c.includes('white') || c.includes('pearl')) return '#f8fafc';
    if (c.includes('black') || c.includes('obsidian')) return '#1e293b';
    if (c.includes('grey') || c.includes('gray') || c.includes('graphite')) return '#64748b';
    if (c.includes('silver')) return '#cbd5e1';
    if (c.includes('dark blue') || c.includes('navy')) return '#1e3a8a';
    if (c.includes('blue') || c.includes('sky')) return '#3b82f6';
    if (c.includes('red') || c.includes('maroon') || c.includes('crimson')) return '#dc2626';
    if (c.includes('green') || c.includes('olive')) return '#16a34a';
    if (c.includes('brown') || c.includes('bronze') || c.includes('copper')) return '#92400e';
    if (c.includes('beige') || c.includes('gold') || c.includes('sand') || c.includes('champagne')) return '#d4b483';
    if (c.includes('orange')) return '#ea580c';
    if (c.includes('yellow')) return '#eab308';
    return '#94a3b8';
  };

  const selectCls =
    'px-2.5 py-1.5 bg-white border border-indigo-200/80 rounded-xl text-[11px] focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 focus:outline-hidden cursor-pointer truncate';
  const selectTone = (val: string) => (val ? 'text-slate-800 font-medium' : 'text-slate-400 font-normal');
  const inputCls =
    'w-full px-2.5 py-1.5 bg-white border border-indigo-200/80 rounded-xl text-[11px] text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 focus:outline-hidden';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-3 animate-fade-in">
      <div className="bg-white rounded-2xl shadow-[0_24px_60px_rgba(79,70,229,0.18)] border border-indigo-100/90 w-full max-w-5xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Theme Gradient Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-indigo-600 via-blue-600 to-purple-500 text-white flex items-center justify-between shrink-0 shadow-xs">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 backdrop-blur-xs flex items-center justify-center text-white shadow-2xs">
              <Car className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="font-bold text-sm tracking-tight text-white">
                Search Vehicle Availability
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsFleetPickerOpen(false)}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            title="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Server-Side Filters Bar (All 11 GetVehicles filters visible immediately) */}
        <form
          onSubmit={handleSubmitSearch}
          className="px-5 py-2.5 bg-gradient-to-r from-indigo-50/75 via-white to-purple-50/50 border-b border-indigo-100/90 shrink-0 space-y-2 text-xs"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 items-end">
            {/* Row 1: Status, Vehicle Group, Branch, Fleet Type */}
            <div>
              <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                Status
              </label>
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value, true)}
                className={`${selectCls} ${selectTone(filters.status)} w-full`}
              >
                {VEHICLE_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value || 'all'} value={opt.value} className="text-slate-800">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                Vehicle Group
              </label>
              <CompactSearchDropdown
                value={filters.vehicleGroupId}
                placeholder="Select group"
                searchPlaceholder="Search group..."
                options={vehicleGroups.map((grp) => ({
                  value: String(grp.id),
                  label: grp.description ? `${grp.name} — ${grp.description}` : `Group ${grp.name}`,
                }))}
                onChange={(val) => handleFilterChange('vehicleGroupId', val, true)}
              />
            </div>

            <div>
              <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                Branch
              </label>
              <CompactSearchDropdown
                value={filters.locationId}
                placeholder="Select branch"
                searchPlaceholder="Search branch..."
                options={uniqueLocations.map((loc) => ({
                  value: String(loc.id),
                  label: loc.name,
                }))}
                onChange={(val) => handleFilterChange('locationId', val, true)}
              />
            </div>

            <div>
              <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                Fleet Type
              </label>
              <select
                value={filters.fleetType}
                onChange={(e) => handleFilterChange('fleetType', e.target.value, true)}
                className={`${selectCls} ${selectTone(filters.fleetType)} w-full`}
              >
                {FLEET_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value || 'all'} value={opt.value} className="text-slate-800">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Row 2: Make, Model, Specification, Model Year */}
            <div>
              <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                Make
              </label>
              <CompactSearchDropdown
                value={filters.makeId}
                placeholder="Select make"
                searchPlaceholder="Search make..."
                options={uniqueMakes.map((mk) => ({
                  value: String(mk.id),
                  label: mk.name,
                }))}
                onChange={(val) => handleFilterChange('makeId', val, true)}
              />
            </div>

            <div>
              <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                Model
              </label>
              <CompactSearchDropdown
                value={filters.modelId}
                placeholder="Select model"
                searchPlaceholder="Search model..."
                options={filteredModels.map((md) => ({
                  value: String(md.id),
                  label: filters.makeId
                    ? md.name
                    : md.makes?.name
                    ? `${md.makes.name} — ${md.name}`
                    : md.name,
                }))}
                onChange={(val) => handleFilterChange('modelId', val, true)}
              />
            </div>

            <div>
              <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                Specification {loadingSpecs ? '(Loading...)' : ''}
              </label>
              <CompactSearchDropdown
                value={filters.specifications}
                placeholder="Select specification"
                searchPlaceholder="Search specification..."
                options={specifications.map((sp) => ({
                  value: String(sp.id),
                  label: sp.title,
                }))}
                onChange={(val) => handleFilterChange('specifications', val, true)}
              />
            </div>

            <div>
              <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                Model Year
              </label>
              <input
                type="text"
                value={filters.modelYear}
                onChange={(e) => handleFilterChange('modelYear', e.target.value)}
                placeholder="Year"
                maxLength={4}
                className={`${inputCls} font-mono`}
              />
            </div>

            {/* Row 3: Plate No, Fleet No, Chassis No, Actions */}
            <div>
              <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                Plate No
              </label>
              <input
                type="text"
                value={filters.plateNo}
                onChange={(e) => handleFilterChange('plateNo', e.target.value)}
                placeholder="Plate number"
                className={`${inputCls} font-mono`}
              />
            </div>

            <div>
              <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                Fleet No
              </label>
              <input
                type="text"
                value={filters.fleetCode}
                onChange={(e) => handleFilterChange('fleetCode', e.target.value)}
                placeholder="Fleet code"
                className={`${inputCls} font-mono`}
              />
            </div>

            <div>
              <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                Chassis No (VIN)
              </label>
              <input
                type="text"
                value={filters.chassisNo}
                onChange={(e) => handleFilterChange('chassisNo', e.target.value)}
                placeholder="Chassis number"
                className={`${inputCls} font-mono`}
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              {isNonDefault && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-3 py-1.5 bg-white hover:bg-amber-50 text-slate-600 hover:text-amber-700 border border-slate-200 hover:border-amber-200 rounded-xl font-semibold text-[11px] flex items-center space-x-1 transition-colors cursor-pointer"
                  title="Reset all filters"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}

              <button
                type="submit"
                disabled={loadingVehicles}
                className="px-3.5 py-1.5 soft-btn-primary disabled:opacity-60 text-white rounded-xl font-semibold text-[11px] inline-flex items-center justify-center space-x-1.5 transition-all cursor-pointer shrink-0"
              >
                {loadingVehicles ? (
                  <RefreshCw className="w-3 h-3 animate-spin" />
                ) : (
                  <Search className="w-3 h-3" />
                )}
                <span>Search</span>
              </button>
            </div>
          </div>

          {/* Result Count & Pagination Summary */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-0.5 text-slate-500">
            <div className="flex items-center space-x-2">
              {totalCount > 0 ? (
                <span>
                  Showing <strong className="text-slate-800">{startIndex}–{endIndex}</strong> of{' '}
                  <strong className="text-slate-800">{totalCount.toLocaleString()}</strong> vehicles
                </span>
              ) : (
                <span>
                  Showing <strong className="text-slate-800">0</strong> vehicles
                </span>
              )}
              {activeFiltersCount > 0 && (
                <span className="px-2 py-0.2 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 font-semibold text-[10px]">
                  {activeFiltersCount} filter{activeFiltersCount > 1 ? 's' : ''} active
                </span>
              )}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center space-x-1.5">
                <button
                  type="button"
                  disabled={currentPage <= 1 || loadingVehicles}
                  onClick={() => {
                    debouncedVehicleSearch.cancel();
                    debouncedTextFilterSearch.cancel();
                    executeVehicleSearch(filters, currentPage - 1);
                  }}
                  className="px-2 py-0.5 bg-white hover:bg-indigo-50 disabled:opacity-40 border border-indigo-200/80 rounded-lg text-indigo-700 font-semibold text-[10px] inline-flex items-center space-x-0.5 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-3 h-3" />
                  <span>Prev</span>
                </button>
                <span className="font-mono text-[10px] font-semibold text-slate-600 px-1">
                  Page {currentPage} of {totalPages.toLocaleString()}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages || loadingVehicles}
                  onClick={() => {
                    debouncedVehicleSearch.cancel();
                    debouncedTextFilterSearch.cancel();
                    executeVehicleSearch(filters, currentPage + 1);
                  }}
                  className="px-2 py-0.5 bg-white hover:bg-indigo-50 disabled:opacity-40 border border-indigo-200/80 rounded-lg text-indigo-700 font-semibold text-[10px] inline-flex items-center space-x-0.5 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </form>

        {/* Vehicle List */}
        <div className="p-4 overflow-y-auto flex-1 space-y-3 pastel-mesh-bg">
          {loadingVehicles ? (
            <div className="py-16 text-center text-slate-500 space-y-2.5">
              <RefreshCw className="w-7 h-7 animate-spin mx-auto text-indigo-600" />
              <p className="font-semibold text-sm">Loading...</p>
            </div>
          ) : vehicles.length === 0 ? (
            <div className="py-14 text-center text-slate-500 space-y-3 bg-white/95 rounded-2xl border border-dashed border-indigo-200 p-8">
              <div className="w-12 h-12 bg-indigo-50 rounded-full flex items-center justify-center mx-auto text-indigo-400">
                <Search className="w-6 h-6" />
              </div>
              <p className="font-bold text-slate-700 text-sm">
                {errorMsg || 'No vehicles matched the selected filters'}
              </p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Try widening your filters or click reset to browse available vehicles.
              </p>
              {isNonDefault && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-3.5 py-1.5 soft-btn-primary text-white rounded-xl font-semibold text-xs inline-flex items-center space-x-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {vehicles.map((veh) => {
                const isCurrentActive = reservationQuote.vehicle.plateNo === veh.plateNo;
                const matchedGroup =
                  vehicleGroups.find((g) => g.id === veh.vehicleGroupId) ||
                  (filters.vehicleGroupId
                    ? vehicleGroups.find((g) => g.id === Number(filters.vehicleGroupId))
                    : undefined);
                const vehicleTitle =
                  veh.tariffGroupTitle ||
                  [veh.make, veh.model].filter(Boolean).join(' ') ||
                  (veh.vehicleGroupName ? `Group ${veh.vehicleGroupName}` : matchedGroup?.name || 'Fleet Vehicle');
                const vehicleCategory =
                  veh.vehicleGroupName
                    ? `Group ${veh.vehicleGroupName}`
                    : matchedGroup?.description || matchedGroup?.name || 'Fleet';

                const regInfo = getRegStatus(veh.nextRegistrationDate);
                const fuelPct =
                  veh.fuelLevel !== undefined && veh.fuelLevel !== null
                    ? Math.max(0, Math.min(100, Math.round(veh.fuelLevel * 100)))
                    : null;
                const normalizedVehStatus = (veh.status || '').replace(/\s+/g, '').toLowerCase();
                const isAvailableStatus = normalizedVehStatus === 'available';
                const isAllowedBadge =
                  normalizedVehStatus === 'available' || normalizedVehStatus === 'custody';
                const expectedStatusMap: Record<string, string> = {
                  '1': 'available',
                  '2': 'notready',
                  '8': 'custody',
                };
                const expectedStatus = filters.status ? expectedStatusMap[filters.status] : '';
                const showStatusBadge = Boolean(
                  isAllowedBadge && (!expectedStatus || normalizedVehStatus === expectedStatus)
                );

                return (
                  <div
                    key={`${veh.id ?? ''}-${veh.fleetCode}-${veh.plateNo}`}
                    onClick={() => {
                      if (window.getSelection()?.toString().trim()) {
                        return;
                      }
                      handleSelectCar(veh);
                    }}
                    className={`relative overflow-hidden p-4 rounded-2xl border transition-all select-text flex flex-col justify-between space-y-3 bg-white cursor-pointer ${
                      isCurrentActive
                        ? 'border-indigo-400 ring-2 ring-indigo-500/20 shadow-[0_10px_28px_rgba(99,102,241,0.14)]'
                        : 'border-indigo-100/90 shadow-[0_6px_22px_rgba(99,102,241,0.06)] hover:border-indigo-300/90 hover:shadow-[0_10px_28px_rgba(99,102,241,0.12)]'
                    }`}
                  >
                    {/* Subtle faint car silhouette watermark */}
                    <svg
                      className="absolute right-2 top-6 w-28 h-16 text-indigo-400 opacity-[0.05] pointer-events-none select-none"
                      viewBox="0 0 120 56"
                      fill="currentColor"
                    >
                      <path d="M16 36h88c3 0 6-2 6-6v-5c0-3-2-5-5-6l-14-3-14-11c-3-2-7-4-11-4H44c-5 0-9 2-12 5L20 18l-8 2c-3 1-5 3-5 6v4c0 4 4 6 9 6zm16-18 10-9c2-2 4-2 6-2h18c3 0 5 1 7 2l11 9H32z" />
                      <circle cx="31" cy="39" r="9" />
                      <circle cx="89" cy="39" r="9" />
                    </svg>

                    {/* Top Row: Group, Year, Color Swatch & Status */}
                    <div className="relative z-10 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center flex-wrap gap-1.5 min-w-0">
                          <span className="px-2.5 py-0.5 bg-indigo-50/80 text-indigo-700 border border-indigo-200/80 font-bold rounded-lg text-[10px] select-text">
                            {vehicleCategory}
                          </span>
                          {veh.modelYear && (
                            <span className="text-[11px] text-slate-500 font-medium select-text">
                              Year {veh.modelYear}
                            </span>
                          )}
                          {veh.exteriorColor && (
                            <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 font-medium select-text">
                              <span className="text-slate-300">•</span>
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-slate-300/90 shrink-0"
                                style={{ backgroundColor: getColorSwatch(veh.exteriorColor) }}
                              />
                              <span>{veh.exteriorColor}</span>
                            </span>
                          )}
                        </div>

                        {showStatusBadge && (
                          <span
                            className={`px-2.5 py-0.5 rounded-lg text-[10px] font-semibold border shrink-0 select-text ${
                              isAvailableStatus
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200/90'
                                : 'bg-amber-50 text-amber-700 border-amber-200/90'
                            }`}
                          >
                            {veh.status || veh.statusId}
                          </span>
                        )}
                      </div>

                      <h4
                        className="font-bold text-slate-900 text-xs leading-snug line-clamp-1 select-text cursor-text"
                        title={vehicleTitle}
                      >
                        {vehicleTitle}
                      </h4>
                    </div>

                    {/* Middle Recessed Spec Box: Plate, Fleet, VIN / Chassis */}
                    <div className="relative z-10 bg-indigo-50/35 px-3 py-2.5 rounded-xl border border-indigo-100/85 grid grid-cols-3 gap-2 text-[10px] select-text items-center">
                      <div>
                        <span className="text-[8px] text-slate-400 block font-bold uppercase tracking-wider mb-1">
                          Plate Number
                        </span>
                        <span className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded-lg border border-indigo-200/80 inline-block shadow-2xs select-text cursor-text">
                          {veh.plateNo}
                        </span>
                      </div>
                      <div>
                        <span className="text-[8px] text-slate-400 block font-bold uppercase tracking-wider mb-1">
                          Fleet ID
                        </span>
                        <span className="font-mono font-bold text-slate-800 text-[11px] block select-text cursor-text">
                          {veh.fleetCode}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <span className="text-[8px] text-slate-400 block font-bold uppercase tracking-wider mb-1">
                          Chassis (VIN)
                        </span>
                        <span
                          className="font-mono text-slate-600 block truncate select-text cursor-text"
                          title={veh.chassisNo || 'No Chassis Number'}
                        >
                          {veh.chassisNo ? veh.chassisNo : '—'}
                        </span>
                      </div>
                    </div>

                    {/* Meta Row: Branch Location & Registration Status */}
                    <div className="relative z-10 flex items-center justify-between gap-2 text-[10px]">
                      <div className="flex items-center space-x-1.5 text-slate-700 min-w-0" title={veh.locationName || '—'}>
                        <MapPin className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                        <span className="truncate font-semibold">{veh.locationName || '—'}</span>
                      </div>

                      <span
                        className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-[10px] font-semibold border shrink-0 ${
                          regInfo.badgeVariant === 'green'
                            ? 'bg-emerald-50/80 text-emerald-700 border-emerald-200/90'
                            : regInfo.badgeVariant === 'amber'
                            ? 'bg-amber-50/80 text-amber-700 border-amber-200/90'
                            : regInfo.badgeVariant === 'red'
                            ? 'bg-rose-50/80 text-rose-700 border-rose-200/90'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {regInfo.badgeVariant === 'green' && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
                        {regInfo.badgeVariant === 'amber' && <AlertTriangle className="w-3 h-3 text-amber-500" />}
                        {regInfo.badgeVariant === 'red' && <AlertCircle className="w-3 h-3 text-rose-500" />}
                        <span>{regInfo.label}</span>
                      </span>
                    </div>

                    {/* Perforated Ticket Seam with Side Cutout Notches */}
                    <div className="relative flex items-center -mx-4 py-0.5">
                      <span className="w-3.5 h-3.5 rounded-full bg-[#f4f7ff] border border-indigo-100 -ml-2 shrink-0" />
                      <div className="flex-1 border-t border-dashed border-indigo-200/90 mx-1.5" />
                      <span className="w-3.5 h-3.5 rounded-full bg-[#f4f7ff] border border-indigo-100 -mr-2 shrink-0" />
                    </div>

                    {/* Bottom Status: Odometer, Fuel Bar & Gradient Pill Action */}
                    <div className="relative z-10 flex justify-between items-center gap-2 text-[10px]">
                      <div className="flex items-center space-x-3 text-slate-600 font-mono">
                        <span className="flex items-center space-x-1" title="Current Odometer">
                          <Gauge className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                          <span className="font-semibold">{veh.kMs !== undefined && veh.kMs !== null ? `${veh.kMs.toLocaleString()} km` : '—'}</span>
                        </span>
                        <span className="flex items-center space-x-1.5" title="Fuel Level">
                          <Fuel className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          {fuelPct !== null ? (
                            <>
                              <span className="w-9 h-1.5 rounded-full bg-emerald-100 overflow-hidden inline-block">
                                <span
                                  className="block h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400"
                                  style={{ width: `${fuelPct}%` }}
                                />
                              </span>
                              <span className="font-semibold">{fuelPct}%</span>
                            </>
                          ) : (
                            <span>—</span>
                          )}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectCar(veh);
                        }}
                        className={`px-3.5 py-1.5 rounded-full font-semibold text-[10px] flex items-center space-x-1.5 text-white transition-all cursor-pointer shrink-0 ${
                          isCurrentActive
                            ? 'bg-gradient-to-r from-emerald-400 to-teal-600 hover:from-emerald-500 hover:to-teal-700 shadow-[0_4px_14px_rgba(16,185,129,0.34)]'
                            : 'bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-600 hover:from-sky-500 hover:via-blue-600 hover:to-indigo-700 shadow-[0_4px_14px_rgba(59,130,246,0.34)]'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                        <span>{isCurrentActive ? 'Selected Car' : 'Select for Quote'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-white border-t border-indigo-100/90 flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center space-x-2 text-slate-500 text-[11px] min-w-0">
            <span className="shrink-0">Active Quote Vehicle:</span>
            <strong className="text-indigo-700 font-mono bg-indigo-50/80 px-2 py-0.5 rounded-lg border border-indigo-200/80 shrink-0">
              {reservationQuote.vehicle.plateNo || 'None'}
            </strong>
            <span className="text-slate-700 font-semibold truncate max-w-xs">
              {reservationQuote.vehicle.model}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsFleetPickerOpen(false)}
            className="px-4 py-1.5 bg-indigo-50/80 hover:bg-indigo-100 border border-indigo-200/80 rounded-xl text-indigo-700 font-semibold text-xs transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
