import { useEffect, useRef, useCallback } from 'react';

/**
 * useFollowupNotifications
 * -------------------------
 * Polls every 30 seconds. When the current time matches a transaction's
 * `followupDateISO` (format: "YYYY-MM-DDTHH:MM"):
 *   1. A browser OS Notification is fired (if permission granted).
 *   2. `onInAppNotify(notifObject)` is called so it appears in the header bell.
 * Clicking either opens the transaction detail drawer via `onSelectTransaction`.
 *
 * @param {Array}    transactions        – live transaction array from state
 * @param {Function} onSelectTransaction – callback(tx) to open detail drawer
 * @param {Function} onInAppNotify       – callback(notif) to push to header bell list
 */
export function useFollowupNotifications(transactions, onSelectTransaction, onInAppNotify) {
  const onSelectRef = useRef(onSelectTransaction);
  useEffect(() => { onSelectRef.current = onSelectTransaction; }, [onSelectTransaction]);

  const onInAppRef = useRef(onInAppNotify);
  useEffect(() => { onInAppRef.current = onInAppNotify; }, [onInAppNotify]);

  const txRef = useRef(transactions);
  useEffect(() => { txRef.current = transactions; }, [transactions]);

  // Track which notification keys we've already fired (survives re-renders)
  const shownRef = useRef(() => {
    try {
      const raw = sessionStorage.getItem('_shown_followup_notifs');
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  });
  if (typeof shownRef.current === 'function') {
    shownRef.current = shownRef.current();
  }

  const markShown = useCallback((key) => {
    shownRef.current.add(key);
    try {
      sessionStorage.setItem(
        '_shown_followup_notifs',
        JSON.stringify([...shownRef.current])
      );
    } catch { /* quota exceeded */ }
  }, []);

  // Request permission once on mount (non-blocking)
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    const check = () => {
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const nowISO = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;

      txRef.current.forEach((tx) => {
        if (!tx.followupDateISO) return;

        const key = `${tx.id}::${tx.followupDateISO}`;
        if (shownRef.current.has(key)) return;
        if (tx.followupDateISO !== nowISO) return;

        markShown(key);

        const amountFormatted = tx.amount
          ? `₹${Number(tx.amount).toLocaleString('en-IN')}`
          : '';

        // 1. Push to in-app bell notification list
        if (onInAppRef.current) {
          onInAppRef.current({
            id: key,
            txId: tx.id,
            tx: tx,
            title: `⏰ Follow-up: ${tx.name}`,
            message: `${tx.id} • ${amountFormatted} • ${tx.status} — Click to view details`,
            time: 'Just now',
            type: 'followup',
            read: false,
            createdAt: Date.now(),
          });
        }

        // 2. OS browser notification (if permission granted)
        if ('Notification' in window && Notification.permission === 'granted') {
          const notification = new Notification(
            `⏰ Follow-up Reminder — ${tx.name}`,
            {
              body: `${tx.id} • ${amountFormatted} • Status: ${tx.status}\nTap to view full details`,
              icon: tx.avatar || '/favicon.ico',
              badge: '/favicon.ico',
              tag: key,
              requireInteraction: true,
              silent: false,
            }
          );

          notification.onclick = () => {
            if (window.focus) window.focus();
            const freshTx = txRef.current.find((t) => t.id === tx.id) || tx;
            onSelectRef.current(freshTx);
            notification.close();
          };
        }
      });
    };

    check();
    const interval = setInterval(check, 30_000);
    return () => clearInterval(interval);
  }, []); // intentionally empty — uses refs
}
