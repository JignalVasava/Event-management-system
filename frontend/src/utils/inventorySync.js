const CHANNEL_NAME = 'spark_inventory_sync';
const LOCAL_EVENT_NAME = 'spark:inventory-changed';
const STORAGE_KEY = 'spark_inventory_sync_event';

function canUseBroadcastChannel() {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator?.userAgent || '';
  if (/jsdom/i.test(ua)) return false;
  return typeof window.BroadcastChannel === 'function';
}

export function broadcastInventoryChange(payload) {
  if (typeof window === 'undefined') return;

  window.dispatchEvent(new CustomEvent(LOCAL_EVENT_NAME, { detail: payload }));

  try {
    window.localStorage?.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...payload, emittedAt: Date.now() })
    );
  } catch {
    // Ignore storage quota or private-mode errors
  }

  if (canUseBroadcastChannel()) {
    try {
      const channel = new window.BroadcastChannel(CHANNEL_NAME);
      channel.postMessage(payload);
      channel.close();
    } catch {
      // Ignore BroadcastChannel restriction errors in restricted environments
    }
  }
}

export function subscribeInventoryChange(handler) {
  if (typeof window === 'undefined') return () => {};

  const onLocal = (event) => {
    if (event?.detail) handler(event.detail);
  };
  window.addEventListener(LOCAL_EVENT_NAME, onLocal);

  const onStorage = (event) => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try {
      const parsed = JSON.parse(event.newValue);
      if (parsed) handler(parsed);
    } catch {
      // Ignore malformed storage entries
    }
  };
  window.addEventListener('storage', onStorage);

  let channel = null;
  if (canUseBroadcastChannel()) {
    try {
      channel = new window.BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (event) => {
        if (event?.data) handler(event.data);
      };
    } catch {
      channel = null;
    }
  }

  return () => {
    window.removeEventListener(LOCAL_EVENT_NAME, onLocal);
    window.removeEventListener('storage', onStorage);
    if (channel) {
      channel.close();
    }
  };
}
