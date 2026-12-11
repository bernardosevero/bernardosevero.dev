import type { Locator } from '@playwright/test';

/**
 * The most characters any rendered line of the element holds, counted from the layout boxes
 * of each character, so it measures what the reader sees rather than a CSS `ch` estimate.
 */
export async function longestRenderedLine(element: Locator): Promise<number> {
  return element.evaluate((root) => {
    const lines = new Map<string, number>();
    let column = 0;
    let previousTop = -Infinity;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent ?? '';
      for (let index = 0; index < text.length; index += 1) {
        range.setStart(node, index);
        range.setEnd(node, index + 1);
        const box = range.getClientRects()[0];
        if (!box || box.width === 0) continue;
        // Text only moves up at a column break; the next column's lines share heights with this one's.
        if (box.top < previousTop - 20) column += 1;
        previousTop = box.top;
        // Lines sit more than 20px apart; 8px buckets absorb bold or icon baseline shifts.
        const line = `${column}:${Math.round(box.top / 8)}`;
        lines.set(line, (lines.get(line) ?? 0) + 1);
      }
    }
    if (lines.size === 0) throw new Error('The element has no rendered text to measure.');
    return Math.max(...lines.values());
  });
}
