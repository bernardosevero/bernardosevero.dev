import type { Locator } from '@playwright/test';

/**
 * The most characters any rendered line of the element holds, counted from the layout boxes
 * of each character, so it measures what the reader sees rather than a CSS `ch` estimate.
 */
export async function longestRenderedLine(element: Locator): Promise<number> {
  return element.evaluate((root) => {
    const lines = new Map<number, number>();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent ?? '';
      for (let index = 0; index < text.length; index += 1) {
        range.setStart(node, index);
        range.setEnd(node, index + 1);
        const box = range.getClientRects()[0];
        if (!box || box.width === 0) continue;
        // Lines sit more than 20px apart; 8px buckets absorb bold or icon baseline shifts.
        const line = Math.round(box.top / 8);
        lines.set(line, (lines.get(line) ?? 0) + 1);
      }
    }
    if (lines.size === 0) throw new Error('The element has no rendered text to measure.');
    return Math.max(...lines.values());
  });
}
