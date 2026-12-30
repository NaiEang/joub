import type { HealthReport } from '@joub/shared';

/** Returns null when the API cannot be reached. */
export async function checkApi(): Promise<HealthReport | null> {
  try {
    const res = await fetch('/api/health', { signal: AbortSignal.timeout(5000) });
    const report = (await res.json()) as HealthReport;
    return report.checks ? report : null;
  } catch {
    return null;
  }
}
