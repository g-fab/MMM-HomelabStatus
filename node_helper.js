/* node_helper de MMM-HomelabStatus
 * Interroge l'API publique de la page de statut Kuma côté serveur (pas de CORS),
 * sans authentification ni dépendance npm (fetch natif, Node >= 18).
 */
const NodeHelper = require("node_helper");

module.exports = NodeHelper.create({
  start() {
    this.timers = {};
  },

  socketNotificationReceived(notification, payload) {
    if (notification !== "HLS_CONFIG") return;
    const cfg = payload;
    clearInterval(this.timers[cfg.id]);
    const run = () => this.poll(cfg);
    run();
    this.timers[cfg.id] = setInterval(run, cfg.updateInterval);
  },

  async poll(cfg) {
    const base = String(cfg.kumaUrl).replace(/\/+$/, "");
    const slug = encodeURIComponent(cfg.slug);
    try {
      const [page, hb] = await Promise.all([
        this.getJson(`${base}/api/status-page/${slug}`),
        this.getJson(`${base}/api/status-page/heartbeat/${slug}`)
      ]);

      const heartbeats = (hb && hb.heartbeatList) || {};
      const seen = new Set();
      const monitors = [];

      for (const group of (page && page.publicGroupList) || []) {
        for (const m of group.monitorList || []) {
          if (seen.has(m.id)) continue;     // une sonde peut être dans plusieurs groupes
          seen.add(m.id);
          const beats = heartbeats[m.id] || heartbeats[String(m.id)] || [];
          // Dernier battement = horodatage le plus récent, quel que soit l'ordre renvoyé
          const last = beats.reduce((a, b) => (a && String(a.time) > String(b.time) ? a : b), null);
          monitors.push({ id: m.id, name: m.name, status: last ? last.status : null });
        }
      }

      this.sendSocketNotification("HLS_DATA", { id: cfg.id, data: monitors });
    } catch (e) {
      this.sendSocketNotification("HLS_ERROR", { id: cfg.id, error: String((e && e.message) || e) });
    }
  },

  async getJson(url) {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Error(`HTTP ${res.status} sur ${url}`);
    return res.json();
  }
});
