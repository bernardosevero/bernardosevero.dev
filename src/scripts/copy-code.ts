// Progressive enhancement for CopyCode.astro. Without this script the value stays
// selectable text and the Copy button stays hidden.

const COPIED_MESSAGE = 'Copied';
const FAILED_MESSAGE = 'Copy failed. Select the text to copy it.';
// Long enough to read the confirmation; the live region has already announced it.
const STATUS_CLEAR_DELAY_MS = 2400;

// CopyCode.astro renders this markup. Failing before any enhancement leaves the
// button hidden and the value selectable instead of a button that does nothing.
function requireElement(root: ParentNode, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Copy code markup is missing ${selector}.`);
  return element;
}

function enhanceCopyCode(root: HTMLElement): void {
  const button = requireElement(root, '[data-copy-button]');
  const status = requireElement(root, '[data-copy-status]');
  let clearTimer: number | undefined;

  const announce = (message: string) => {
    window.clearTimeout(clearTimer);
    // Emptying first makes a repeated identical message a change screen readers announce.
    status.textContent = '';
    window.requestAnimationFrame(() => {
      status.textContent = message;
      clearTimer = window.setTimeout(() => {
        status.textContent = '';
      }, STATUS_CLEAR_DELAY_MS);
    });
  };

  button.addEventListener('click', () => {
    // The attribute holds the exact value; the rendered text may carry template whitespace.
    const value = root.dataset.copyText;
    if (value === undefined) throw new Error('Copy code markup is missing data-copy-text.');
    navigator.clipboard.writeText(value).then(
      () => announce(COPIED_MESSAGE),
      (error: unknown) => {
        // The visitor can still select the text by hand; the failure stays visible.
        announce(FAILED_MESSAGE);
        console.error('Copying to the clipboard failed.', error);
      },
    );
  });
  button.hidden = false;
}

export function enhanceCopyCodes(): void {
  // The Clipboard API exists only in secure contexts; elsewhere selection is the way to copy.
  if (!navigator.clipboard) return;
  document
    .querySelectorAll<HTMLElement>('[data-copy-code]:not([data-copy-ready])')
    .forEach((root) => {
      root.dataset.copyReady = '';
      enhanceCopyCode(root);
    });
}
