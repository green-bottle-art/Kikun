import {
  Armchair,
  Box,
  Cctv,
  Mic,
  Monitor,
  Presentation,
  Projector,
  Snowflake,
  Sofa,
  Table,
  Volume2,
  type LucideIcon,
} from 'lucide-react';

export interface FacilityItem {
  label: string;
  count?: number;
}

export const FACILITY_FILTER_OPTIONS = [
  'LCD Projector',
  'AC',
  'Komputer',
  'Mixer & Mic',
  'Speaker',
  'Papan Tulis',
  'TV',
  'Sofa',
  'Tenis Meja',
] as const;

const FACILITY_FILTER_ALIASES: Record<(typeof FACILITY_FILTER_OPTIONS)[number], string[]> = {
  'LCD Projector': ['lcd projector', 'projector'],
  AC: ['ac', 'air conditioner'],
  Komputer: ['komputer', 'computer', 'workstation', 'pc'],
  'Mixer & Mic': ['mixer', 'mic'],
  Speaker: ['speaker', 'audio system'],
  'Papan Tulis': ['papan tulis', 'whiteboard', 'smartboard'],
  TV: ['tv', 'televisi', 'television', 'screen viewer', 'monitor', 'display'],
  Sofa: ['sofa'],
  'Tenis Meja': ['tenis meja', 'table tennis'],
};

function normalizedLabel(label: string): string {
  return label.toLowerCase().trim().replace(/\s+/g, ' ');
}

export function deduplicateFacilities(facilities: readonly FacilityItem[]): FacilityItem[] {
  const unique = new Map<string, FacilityItem>();
  for (const facility of facilities) {
    const key = normalizedLabel(facility.label);
    if (!key) continue;

    const existing = unique.get(key);
    if (!existing) {
      unique.set(key, { ...facility });
      continue;
    }

    if (existing.count !== undefined || facility.count !== undefined) {
      existing.count = (existing.count ?? 0) + (facility.count ?? 0);
    }
  }
  return Array.from(unique.values());
}

export function getFacilityIcon(label: string): LucideIcon {
  const value = normalizedLabel(label);
  if (value.includes('sofa')) return Sofa;
  if (value.includes('kursi') || value.includes('chair')) return Armchair;
  if (value.includes('meja') || value.includes('table')) return Table;
  if (value.includes('papan tulis') || value.includes('whiteboard') || value.includes('smartboard')) {
    return Presentation;
  }
  if (/\bac\b/.test(value) || value.includes('air conditioner')) return Snowflake;
  if (value.includes('projector')) return Projector;
  if (
    value.includes('screen') ||
    value.includes('monitor') ||
    value.includes('komputer') ||
    value.includes('computer') ||
    value.includes('display') ||
    /\btv\b/.test(value)
  ) {
    return Monitor;
  }
  if (value.includes('mic')) return Mic;
  if (value.includes('speaker') || value.includes('audio') || value.includes('amplifier')) {
    return Volume2;
  }
  if (value.includes('cctv') || value.includes('camera')) return Cctv;
  return Box;
}

export function hasFacility(facilities: readonly FacilityItem[], option: string): boolean {
  const aliases = FACILITY_FILTER_ALIASES[option as (typeof FACILITY_FILTER_OPTIONS)[number]];
  if (!aliases) return false;

  return facilities.some((facility) => {
    const label = normalizedLabel(facility.label);
    return aliases.some((alias) =>
      alias === 'ac' || alias === 'tv' || alias === 'pc'
        ? new RegExp(`\\b${alias}\\b`).test(label)
        : label.includes(alias)
    );
  });
}
