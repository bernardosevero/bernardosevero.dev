interface Window {
  posthog?: {
    capture(
      event: string,
      properties?: Record<string, string | number | undefined>,
      options?: { transport?: 'XHR' | 'fetch' | 'sendBeacon' },
    ): void;
  };
}
