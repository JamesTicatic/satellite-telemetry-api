import { TelemetryEntry } from '../models/telemetry';

/**
 * Storage abstraction for telemetry records.
 * Keeping persistence behind an interface allows swapping the in-memory store
 * for SQLite or PostgreSQL without modifying service or HTTP layers.
 */
export interface TelemetryRepository {
  create(entry: TelemetryEntry): TelemetryEntry;
  findAll(): TelemetryEntry[];
  findById(id: string): TelemetryEntry | undefined;
  deleteById(id: string): boolean;
  clear(): void;
}

/**
 * In-memory implementation backed by a Map.
 * A Map provides O(1) lookup and deletion by ID while preserving insertion order
 * throughout the lifetime of the running server process.
 */
export class InMemoryTelemetryRepository implements TelemetryRepository {
  private readonly store = new Map<string, TelemetryEntry>();

  constructor(initialEntries: TelemetryEntry[] = []) {
    for (const entry of initialEntries) {
      this.store.set(entry.id, { ...entry });
    }
  }

  create(entry: TelemetryEntry): TelemetryEntry {
    // Store and return defensive copies so caller mutations cannot corrupt repository state.
    const record: TelemetryEntry = { ...entry };
    this.store.set(record.id, record);
    return { ...record };
  }

  findAll(): TelemetryEntry[] {
    return Array.from(this.store.values(), (entry) => ({ ...entry }));
  }

  findById(id: string): TelemetryEntry | undefined {
    const entry = this.store.get(id);
    return entry ? { ...entry } : undefined;
  }

  deleteById(id: string): boolean {
    return this.store.delete(id);
  }

  clear(): void {
    this.store.clear();
  }
}
