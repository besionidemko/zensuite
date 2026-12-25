/** Writes a file's size the way people read it. */
const STEP = 1024;
const units = ['B', 'KB', 'MB'] as const;

export function formatFileSize(bytes: number, formatNumber: (value: number) => string) {
  let size = bytes;
  let unit = 0;
  while (size >= STEP && unit < units.length - 1) {
    size /= STEP;
    unit += 1;
  }
  // One decimal helps for small numbers and only distracts for large ones.
  const rounded = size < 10 ? Math.round(size * 10) / 10 : Math.round(size);
  return `${formatNumber(rounded)} ${units[unit] ?? ''}`;
}
