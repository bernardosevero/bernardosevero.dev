/** The slowest pace, used when the text is short enough to finish early anyway. */
export const maxCharacterDelayMs = 28;

/** The longest the Home dialogue types before its choices appear, whatever its length. */
export const typingDurationMs = 1200;

/** How long typing takes: the slow pace for short text, never more than the cap. */
export function typingDuration(totalCharacters: number): number {
  return Math.min(maxCharacterDelayMs * totalCharacters, typingDurationMs);
}

/**
 * Characters shown after `elapsedMs`. Working from the duration, rather than a per-character
 * delay, reaches every character exactly when the duration ends, with no rounding left over.
 */
export function typedCharacterCount(elapsedMs: number, totalCharacters: number): number {
  const durationMs = typingDuration(totalCharacters);
  if (elapsedMs >= durationMs) return totalCharacters;
  return Math.floor((elapsedMs * totalCharacters) / durationMs);
}
