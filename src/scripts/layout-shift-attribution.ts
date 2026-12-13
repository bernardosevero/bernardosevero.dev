// PostHog's web vitals give a page's CLS but not what moved. When a page leaves CLS's "good"
// band, this names the elements behind its worst burst of shifts, so the cause can be found.

const goodLimit = 0.1;
const reportedShifts = 5;
const sourcesPerShift = 3;

interface ShiftSource {
  node: Node | null;
  previousRect: DOMRectReadOnly;
  currentRect: DOMRectReadOnly;
}

interface Shift {
  value: number;
  startTime: number;
  sources: ShiftSource[];
}

interface LayoutShiftEntry extends PerformanceEntry {
  value: number;
  hadRecentInput: boolean;
  sources: ShiftSource[];
}

function isLayoutShift(entry: PerformanceEntry): entry is LayoutShiftEntry {
  return (
    'value' in entry &&
    typeof entry.value === 'number' &&
    'hadRecentInput' in entry &&
    typeof entry.hadRecentInput === 'boolean' &&
    'sources' in entry &&
    Array.isArray(entry.sources)
  );
}

/** The burst CLS scores: shifts under 1s apart, within 5s of the first. */
function worstSessionWindow(shifts: readonly Shift[]): { value: number; shifts: Shift[] } {
  let worst: { value: number; shifts: Shift[] } = { value: 0, shifts: [] };
  let current: { value: number; shifts: Shift[] } = { value: 0, shifts: [] };
  for (const shift of shifts) {
    const [first] = current.shifts;
    const last = current.shifts.at(-1);
    const startsNewWindow =
      first === undefined ||
      last === undefined ||
      shift.startTime - last.startTime > 1000 ||
      shift.startTime - first.startTime > 5000;
    current = startsNewWindow
      ? { value: shift.value, shifts: [shift] }
      : { value: current.value + shift.value, shifts: [...current.shifts, shift] };
    if (current.value > worst.value) worst = current;
  }
  return worst;
}

function selectorOf(element: Element): string {
  const id = element.id ? `#${element.id}` : '';
  const classes = [...element.classList]
    .slice(0, 3)
    .map((name) => `.${name}`)
    .join('');
  return `${element.localName}${id}${classes}`;
}

function describeNode(node: Node | null): string {
  if (node === null) return 'removed node';
  const element = node instanceof Element ? node : node.parentElement;
  if (element === null) return 'detached text';
  const self = node instanceof Element ? selectorOf(element) : `text in ${selectorOf(element)}`;
  return element.parentElement ? `${selectorOf(element.parentElement)} > ${self}` : self;
}

function describeRect({ x, y, width, height }: DOMRectReadOnly): string {
  return `${Math.round(x)},${Math.round(y)} ${Math.round(width)}x${Math.round(height)}`;
}

function describeSource({ node, previousRect, currentRect }: ShiftSource): string {
  return `${describeNode(node)}: ${describeRect(previousRect)} -> ${describeRect(currentRect)}`;
}

const round = (value: number) => Math.round(value * 10_000) / 10_000;

const shifts: Shift[] = [];
let reported = false;

function recordShifts(entries: PerformanceEntryList) {
  for (const entry of entries) {
    // CLS ignores shifts just after a click or key press: the visitor expects those.
    if (isLayoutShift(entry) && !entry.hadRecentInput) shifts.push(entry);
  }
}

function reportPoorLayoutShift(observer: PerformanceObserver) {
  const posthog = window.posthog;
  if (reported || posthog === undefined) return;
  // Entries reach the observer a frame late; a shift just before leaving is still queued.
  recordShifts(observer.takeRecords());
  const worst = worstSessionWindow(shifts);
  if (worst.value <= goodLimit) return;

  const largest = [...worst.shifts].sort((a, b) => b.value - a.value).slice(0, reportedShifts);
  const [firstSource] = largest[0]?.sources ?? [];
  posthog.capture(
    'poor_layout_shift',
    {
      cls: round(worst.value),
      shift_count: worst.shifts.length,
      largest_shift_source: firstSource ? describeSource(firstSource) : undefined,
      shifts: JSON.stringify(
        largest.map((shift) => ({
          value: round(shift.value),
          at_ms: Math.round(shift.startTime),
          sources: shift.sources.slice(0, sourcesPerShift).map(describeSource),
        })),
      ),
    },
    // Sent as the page is left, so it must outlive the page.
    { transport: 'sendBeacon' },
  );
  reported = true;
}

if (PerformanceObserver.supportedEntryTypes.includes('layout-shift')) {
  const observer = new PerformanceObserver((list) => recordShifts(list.getEntries()));
  observer.observe({ type: 'layout-shift', buffered: true });

  addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') reportPoorLayoutShift(observer);
  });
  addEventListener('pagehide', () => reportPoorLayoutShift(observer));
}
