import { createActor, createMachine } from 'xstate';
import type { OrderState, OrderTimelineStep } from '@campus-plus/schemas';
export const ORDER_STEPS_ORDER: Array<{
  state: Exclude<OrderState, 'cancelled'>;
  label: string;
  detail: string;
}> = [
  {
    state: 'placed',
    label: 'Order Placed',
    detail: 'The kitchen has received your order.',
  },
  {
    state: 'preparing',
    label: 'Preparing',
    detail: 'Your meal is being prepared.',
  },
  {
    state: 'pickedUp',
    label: 'Picked Up',
    detail: 'Your delivery partner has picked up the order.',
  },
  {
    state: 'outForDelivery',
    label: 'Out for Delivery',
    detail: 'On the way to your delivery point',
  },
  {
    state: 'delivered',
    label: 'Delivered',
    detail: 'Handed over at your delivery point — enjoy your meal!',
  },
];

export const orderLifecycleMachine = createMachine({
  id: 'campusOrder',
  initial: 'placed',
  states: {
    placed: {
      on: {
        ADVANCE: 'preparing',
        CANCEL: 'cancelled',
      },
    },
    preparing: {
      on: {
        ADVANCE: 'pickedUp',
        CANCEL: 'cancelled',
      },
    },
    pickedUp: {
      on: {
        ADVANCE: 'outForDelivery',
      },
    },
    outForDelivery: {
      on: {
        ADVANCE: 'delivered',
      },
    },
    delivered: {
      type: 'final',
    },
    cancelled: {
      type: 'final',
    },
  },
});

/**
 * Computes deterministic transition offsets in milliseconds based on restaurant ETA
 * and demo speed multiplier (1x, 30x, 60x).
 */
export function getStepDurationsMs(etaMin: number, speedMultiplier: number): number[] {
  const safeSpeed = Math.max(1, speedMultiplier);
  const totalRealMs = etaMin * 60 * 1000;
  // Fractions: placed->preparing (10%), preparing->pickedUp (35%), pickedUp->out (20%), out->delivered (35%)
  const fractions = [0.1, 0.35, 0.2, 0.35];
  // Playback speed is expressed relative to the modelled ETA.
  const scaleFactor = safeSpeed === 1 ? 1 : safeSpeed;
  return fractions.map((f) => Math.max(800, Math.round((totalRealMs * f) / scaleFactor)));
}

export function buildTimeline(
  currentState: OrderState,
  baseTimestampMs: number,
  stepDurationsMs: number[],
): OrderTimelineStep[] {
  if (currentState === 'cancelled') {
    return [
      {
        state: 'placed',
        label: 'Order Placed',
        detail: 'Received by restaurant',
        completed: true,
        active: false,
        timestamp: new Date(baseTimestampMs).toISOString(),
      },
      {
        state: 'cancelled',
        label: 'Cancelled',
        detail: 'Simulated order cancelled',
        completed: true,
        active: true,
        timestamp: new Date(baseTimestampMs + 1000).toISOString(),
      },
    ];
  }

  const activeIdx = ORDER_STEPS_ORDER.findIndex((s) => s.state === currentState);
  let elapsed = 0;

  return ORDER_STEPS_ORDER.map((step, idx) => {
    if (idx > 0) {
      elapsed += stepDurationsMs[idx - 1] ?? 1500;
    }
    const completed = idx < activeIdx || currentState === 'delivered';
    const active = idx === activeIdx && currentState !== 'delivered';
    const ts = idx <= activeIdx ? new Date(baseTimestampMs + elapsed).toISOString() : undefined;
    return {
      state: step.state,
      label: step.label,
      detail: step.detail,
      completed,
      active,
      timestamp: ts,
    };
  });
}

// Replay from the saved timestamp so refresh and serverless restarts preserve progress.
export function progress(
  created: number,
  eta: number,
  speed: number,
  now: number,
  cancelled = false,
) {
  const durations = getStepDurationsMs(eta, speed),
    actor = createActor(orderLifecycleMachine).start();
  let elapsed = now - created;
  for (const ms of durations) {
    if (elapsed < ms) break;
    elapsed -= ms;
    actor.send({ type: 'ADVANCE' });
  }
  const state = cancelled ? 'cancelled' : (actor.getSnapshot().value as OrderState);
  actor.stop();
  return {
    state,
    timeline: buildTimeline(state, created, durations),
    remaining: cancelled
      ? 0
      : Math.max(0, Math.ceil((created + durations.reduce((a, b) => a + b, 0) - now) / 1000)),
  };
}
