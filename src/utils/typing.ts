/** The slowest pace, used when the text is short enough to finish early anyway. */
export const maxCharacterDelayMs = 28;

/** The longest the Home dialogue types before its choices appear, whatever its length. */
export const typingDurationMs = 1200;

/** Milliseconds per character, so the whole text finishes within the duration cap. */
export function typingCharacterDelay(totalCharacters: number): number {
  if (totalCharacters <= 0) return maxCharacterDelayMs;
  return Math.min(maxCharacterDelayMs, typingDurationMs / totalCharacters);
}
