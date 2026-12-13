type EventPayloadMap = {
  'os:notification': {
    title: string;
    message: string;
    level: 'info' | 'success' | 'warning' | 'danger';
  };
  'story:broadcast': {
    sender: string;
    lines: string[];
  };
  'app:opened': {
    appId: string;
  };
};

type Listener<T> = (payload: T) => void;

class EventBus {
  private listeners = new Map<keyof EventPayloadMap, Set<Listener<never>>>();

  on<K extends keyof EventPayloadMap>(
    event: K,
    listener: Listener<EventPayloadMap[K]>
  ): () => void {
    const existing = this.listeners.get(event) ?? new Set<Listener<never>>();
    existing.add(listener as Listener<never>);
    this.listeners.set(event, existing);
    return () => {
      existing.delete(listener as Listener<never>);
    };
  }

  emit<K extends keyof EventPayloadMap>(event: K, payload: EventPayloadMap[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    set.forEach((fn) => {
      (fn as Listener<EventPayloadMap[K]>)(payload);
    });
  }
}

export const eventBus = new EventBus();
