/**
 * MappingResult - accessor for mapping results.
 */

import { computeAllMultiPeriod } from './kpi-calculator';

export interface MappingResultData {
  metadata: Record<string, unknown>;
  data: Record<string, unknown> | Record<string, Record<string, unknown>>;
  mapping_report: Record<string, unknown>;
}

export class MappingResult {
  constructor(private database: MappingResultData) {}

  getData(): Record<string, unknown> | Record<string, Record<string, unknown>> {
    return this.database.data ?? {};
  }

  getReport(): Record<string, unknown> {
    return this.database.mapping_report ?? {};
  }

  getMetadata(): Record<string, unknown> {
    return this.database.metadata ?? {};
  }

  getKpis(): Record<string, Record<string, number | null>> {
    return computeAllMultiPeriod(this.getData() as Record<string, unknown>);
  }
}
