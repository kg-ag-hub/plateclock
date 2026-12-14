// Android / PWA Lock-Screen Rest Timer Notifications + Screen Wake Lock

const REST_TAG = 'plateclock-rest-timer';

export type LockScreenPermission = 'granted' | 'denied' | 'default' | 'unsupported';

export function getLockScreenPermission(): LockScreenPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission as LockScreenPermission;
}

export async function requestLockScreenPermission(): Promise<LockScreenPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    const res = await Notification.requestPermission();
    return res as LockScreenPermission;
  } catch {
    return 'denied';
  }
}

function formatTimeShort(ms: number): string {
  try {
    return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' });
  } catch {
    return '';
  }
}

function formatClockMini(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

async function getSwRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (existing) return existing;
    return await navigator.serviceWorker.ready;
  } catch {
    return null;
  }
}

/**
 * Displays or silently updates the live Rest Timer notification on the Android lock screen.
 */
export async function showLockScreenRestUpdate(params: {
  remainingSeconds: number;
  endsAtMs?: number;
  exerciseName: string;
  setNumber: number;
  paused?: boolean;
}) {
  if (getLockScreenPermission() !== 'granted') return;

  const title = params.paused
    ? `⏸ REST PAUSED ${formatClockMini(params.remainingSeconds)} — ${params.exerciseName}`
    : `⏱ REST ${formatClockMini(params.remainingSeconds)} — ${params.exerciseName}`;
  const readyAt = params.endsAtMs ? ` • Next set at ${formatTimeShort(params.endsAtMs)}` : '';
  const body = `After Set ${params.setNumber}${readyAt} • Tap to return to PlateClock`;

  const options: NotificationOptions & { renotify?: boolean; vibrate?: number[] } = {
    body,
    icon: '/icon-192.png?v=2',
    badge: '/icon-192.png?v=2',
    tag: REST_TAG,
    silent: true,
    renotify: false,
    requireInteraction: false,
  };

  try {
    const reg = await getSwRegistration();
    if (reg) {
      await reg.showNotification(title, options);
    } else {
      new Notification(title, options);
    }
  } catch {
    // ignore if browser blocks background notification
  }
}

/**
 * Pops a loud, vibrating "REST DONE — GO!" alert right onto the lock screen when rest hits 00:00.
 */
export async function showLockScreenRestComplete(params: {
  exerciseName: string;
  setNumber: number;
}) {
  if (getLockScreenPermission() !== 'granted') return;

  const title = `🔔 REST DONE — ATTACK NEXT SET!`;
  const body = `${params.exerciseName} • Time for Set ${params.setNumber + 1}!`;

  const options: NotificationOptions & { renotify?: boolean; vibrate?: number[] } = {
    body,
    icon: '/icon-192.png?v=2',
    badge: '/icon-192.png?v=2',
    tag: REST_TAG,
    silent: false,
    renotify: true,
    requireInteraction: true,
    vibrate: [220, 80, 220, 80, 320],
  };

  try {
    const reg = await getSwRegistration();
    if (reg) {
      await reg.showNotification(title, options);
    } else {
      new Notification(title, options);
    }
  } catch {
    // ignore
  }
}

/**
 * Dismisses the active lock-screen rest timer notification (on Skip or Finish).
 */
export async function clearLockScreenRestNotification() {
  try {
    const reg = await getSwRegistration();
    if (!reg) return;
    const list = await reg.getNotifications({ tag: REST_TAG });
    for (const n of list) n.close();
  } catch {
    // ignore
  }
}

// Keep screen awake during active workouts when supported (Android Chrome / Fold PWA)
interface WakeLockSentinelLike {
  released?: boolean;
  release: () => Promise<void>;
}

let activeWakeLock: WakeLockSentinelLike | null = null;

export async function acquireScreenWakeLock(): Promise<boolean> {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
  };
  if (!nav.wakeLock) return false;
  try {
    if (activeWakeLock && !activeWakeLock.released) return true;
    activeWakeLock = await nav.wakeLock.request('screen');
    return true;
  } catch {
    return false;
  }
}

export async function releaseScreenWakeLock() {
  try {
    if (activeWakeLock && !activeWakeLock.released) {
      await activeWakeLock.release();
    }
  } catch {
    // ignore
  } finally {
    activeWakeLock = null;
  }
}
