const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('mz_' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mz_' + k, JSON.stringify(v)); } catch {} }
};
