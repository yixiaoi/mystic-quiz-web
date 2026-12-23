(() => {
  const endpoint = document.currentScript?.dataset.endpoint || '/api/attempt';
  const retentionMs = 90 * 24 * 60 * 60 * 1000;
  const pending = new Map();
  const sent = new Map();
  let timer;

  function flush() {
    clearTimeout(timer);
    for (const snapshot of pending.values()) {
      if (sent.get(snapshot.id) === snapshot.revision) continue;
      sent.set(snapshot.id, snapshot.revision);
      fetch(endpoint, {
        method: 'POST',
        credentials: 'omit',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(snapshot)
      }).then(response => {
        if (!response.ok) throw new Error('Statistics unavailable');
        if (pending.get(snapshot.id) === snapshot) pending.delete(snapshot.id);
      }).catch(() => {
        if (sent.get(snapshot.id) === snapshot.revision) sent.delete(snapshot.id);
      });
    }
  }

  window.quizAnalytics = {
    start(enabled) {
      return enabled && typeof crypto.randomUUID === 'function'
        ? { id: crypto.randomUUID(), createdAt: Date.now(), revision: 0, reached: 1, signature: '', result: null }
        : null;
    },
    save(state, immediate = false) {
      const tracking = state?.tracking;
      if (!tracking) return;
      if (!tracking.createdAt || Date.now() - tracking.createdAt >= retentionMs) return;
      tracking.reached = Math.max(tracking.reached, state.i + 1);
      const { id, reached } = tracking;
      const result = state.g === JSON.stringify(state.a) ? tracking.result : null;
      const answers = Object.fromEntries(Object.entries(state.a).filter(([, choices]) => choices.length));
      const signature = JSON.stringify([reached, answers, result]);
      if (tracking.signature !== signature) {
        tracking.revision += 1;
        tracking.signature = signature;
      }
      const revision = tracking.revision;
      if (sent.get(id) === revision) return;
      pending.set(id, { id, revision, reached, answers, result });
      if (immediate) flush();
      else {
        clearTimeout(timer);
        timer = setTimeout(flush, 450);
      }
    }
  };

  addEventListener('online', flush);
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
})();
