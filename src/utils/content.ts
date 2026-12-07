interface EditorialEntry {
  data: { draft: boolean };
}

export function hasDistinctValues(values: readonly unknown[]): boolean {
  return new Set(values).size === values.length;
}

export function isVisibleContent(entry: EditorialEntry): boolean {
  return !entry.data.draft;
}
