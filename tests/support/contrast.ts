function relativeLuminance(rgb: string): number {
  const channels = rgb
    .match(/\d+(\.\d+)?/g)
    ?.slice(0, 3)
    .map(Number);
  if (!channels || channels.length !== 3) throw new Error(`Unexpected color: ${rgb}`);
  const [red, green, blue] = channels.map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function contrastRatio(foreground: string, background: string): number {
  const [light, dark] = [relativeLuminance(foreground), relativeLuminance(background)].sort(
    (a, b) => b - a,
  );
  return (light + 0.05) / (dark + 0.05);
}

/** The lowest ratio between text and any color stop of a gradient background. */
export function lowestGradientContrast(foreground: string, backgroundImage: string): number {
  const stops = backgroundImage.match(/rgba?\([^)]*\)/g);
  if (!stops) throw new Error(`No color stops in: ${backgroundImage}`);
  return Math.min(...stops.map((stop) => contrastRatio(foreground, stop)));
}
