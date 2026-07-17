/**
 * Simulates Socket.IO real-time events from the Node.js/Express backend.
 *
 * In production this would connect to:
 * const socket = io(process.env.NEXT_PUBLIC_API_URL, { auth: { token } });
 * socket.on('order:new', handler);
 * socket.on('kot:update', handler);
 * socket.on('table:update', handler);
 */

import { useEffect, useRef } from "react";

const KOT_UPDATES = [
  { type: "kot:update",   payload: { kotId: "kot1", status: "ready",     table: 2 } },
  { type: "order:new",    payload: { id: `ord-${Date.now()}`, table: 5, amount: 52.40, orderType: "dine-in" } },
  { type: "table:update", payload: { tableNumber: 9, status: "occupied" } },
  { type: "stock:alert",  payload: { item: "Mascarpone", remaining: 1.5, unit: "kg" } },
  { type: "order:new",    payload: { id: `ord-${Date.now()}`, customer: "Lisa Ray", amount: 38.90, orderType: "delivery" } },
  { type: "kot:update",   payload: { kotId: "kot3", status: "preparing", table: 10 } },
];

let globalHandlers = new Set();
let eventBus = {
  handlers: new Set(),
  subscribe(handler) {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  },
  emit(event) {
    this.handlers.forEach((h) => h(event));
  }
};

let intervalId = null;
let eventIndex = 0;

function startSimulator() {
  if (intervalId) return;
  // Emit a simulated event every 18 seconds
  intervalId = setInterval(() => {
    const event = KOT_UPDATES[eventIndex % KOT_UPDATES.length];
    // Refresh IDs so they feel dynamic
    const live = event.type === "order:new"
      ? { ...event, payload: { ...event.payload, id: `ord-${Date.now()}` } }
      : event;
    eventBus.emit(live);
    eventIndex++;
  }, 18000);
}

function stopSimulator() {
  if (intervalId) { 
    clearInterval(intervalId); 
    intervalId = null; 
  }
}

export function useRealtimeSocket(onEvent, { simulate = false } = {}) {
  const handlerRef = useRef(onEvent);
  // Update ref outside effect so it's always current
  handlerRef.current = onEvent;

  useEffect(() => {
    const stableHandler = (e) => {
      if (typeof handlerRef.current === 'function') {
        handlerRef.current(e);
      }
    };
    
    const unsubscribe = eventBus.subscribe(stableHandler);
    if (simulate) startSimulator();
    
    return () => {
      unsubscribe();
      if (eventBus.handlers.size === 0) stopSimulator();
    };
  }, [simulate]);

  return {
    emit: (event) => eventBus.emit(event)
  };
}