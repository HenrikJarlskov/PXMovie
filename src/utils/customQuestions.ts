import type { CustomHostQuestion, OrderCriterion } from '../types/quiz';

const STORAGE_KEY = 'pxmovie_host_custom_questions_v1';

export const ORDER_CRITERION_META: Record<
  OrderCriterion,
  {
    label: string;
    asc: { directionLabel: string; topLabel: string; bottomLabel: string };
    desc: { directionLabel: string; topLabel: string; bottomLabel: string };
    valuePlaceholder: string;
  }
> = {
  release_year: {
    label: 'Release Year',
    asc: {
      directionLabel: 'Oldest to Newest',
      topLabel: 'Oldest',
      bottomLabel: 'Newest',
    },
    desc: {
      directionLabel: 'Newest to Oldest',
      topLabel: 'Newest',
      bottomLabel: 'Oldest',
    },
    valuePlaceholder: 'e.g. 1994',
  },
  premiere_revenue: {
    label: 'Premiere Revenue',
    asc: {
      directionLabel: 'Lowest to Highest Opening',
      topLabel: 'Lowest',
      bottomLabel: 'Highest',
    },
    desc: {
      directionLabel: 'Highest to Lowest Opening',
      topLabel: 'Highest',
      bottomLabel: 'Lowest',
    },
    valuePlaceholder: 'e.g. $357.1M',
  },
  oscars: {
    label: 'Number of Oscars',
    asc: {
      directionLabel: 'Fewest to Most Oscars',
      topLabel: 'Fewest',
      bottomLabel: 'Most',
    },
    desc: {
      directionLabel: 'Most to Fewest Oscars',
      topLabel: 'Most',
      bottomLabel: 'Fewest',
    },
    valuePlaceholder: 'e.g. 11 Oscars',
  },
  series_count: {
    label: 'Movies in the Series',
    asc: {
      directionLabel: 'Fewest to Most Movies',
      topLabel: 'Fewest',
      bottomLabel: 'Most',
    },
    desc: {
      directionLabel: 'Most to Fewest Movies',
      topLabel: 'Most',
      bottomLabel: 'Fewest',
    },
    valuePlaceholder: 'e.g. 8 movies',
  },
};

export function createCustomUid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `cq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function loadCustomQuestions(): CustomHostQuestion[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is CustomHostQuestion =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof item.uid === 'string' &&
          typeof item.category === 'string' &&
          typeof item.prompt === 'string'
      )
      .map((item) => ({
        ...item,
        category:
          item.mode === 'MULTI_SELECT_CHARACTERS' && item.category === 'In Character'
            ? 'Role Call'
            : item.category,
        difficulty:
          (item.difficulty as string) === 'Medium' ? 'Normal' : item.difficulty,
      }));
  } catch {
    return [];
  }
}

export function saveCustomQuestions(list: CustomHostQuestion[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export function getActiveCustomQuestions(): CustomHostQuestion[] {
  return loadCustomQuestions().filter((q) => q.enabled);
}
