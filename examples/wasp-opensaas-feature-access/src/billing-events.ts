export interface VerifiedPlanEvent {
  eventId: string;
  customerKey: string;
  providerOccurredAt: number;
  planKey: string | null;
  accessState: "active" | "inactive";
}

export type ProjectionResult = "applied" | "duplicate" | "stale";

export interface ProjectionStore {
  // Implement this as one durable atomic operation: dedupe event ID and reject older snapshots.
  applyIfCurrent(
    event: VerifiedPlanEvent,
    apply: () => Promise<void>
  ): Promise<ProjectionResult>;
}

export function createBillingProjection(
  store: ProjectionStore,
  applySnapshot: (event: VerifiedPlanEvent) => Promise<void>
) {
  return (event: VerifiedPlanEvent) => store.applyIfCurrent(
    event,
    () => applySnapshot(event)
  );
}

