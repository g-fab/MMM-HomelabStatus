/* MMM-HomelabStatus
 * Affiche l'état d'une page de statut Uptime Kuma, en mode "par exception" :
 *  - tout va bien  -> une seule ligne discrète
 *  - sonde(s) KO   -> la liste des services concernés
 * Statuts Kuma : 0 = DOWN, 1 = UP, 2 = PENDING, 3 = MAINTENANCE
 */
Module.register("MMM-HomelabStatus", {
  defaults: {
    kumaUrl: "http://192.168.1.107:3001",
    slug: "dashboard",
    updateInterval: 60 * 1000,   // ms
    okText: "Homelab OK",
    showPending: true,           // afficher aussi les sondes "en attente" (orange)
    showMaintenance: false       // afficher les sondes en maintenance
  },

  start() {
    this.monitors = null;
    this.error = null;
    this.sendSocketNotification("HLS_CONFIG", { id: this.identifier, ...this.config });
  },

  getStyles() {
    return ["MMM-HomelabStatus.css"];
  },

  socketNotificationReceived(notification, payload) {
    if (!payload || payload.id !== this.identifier) return;
    if (notification === "HLS_DATA") {
      this.monitors = payload.data;
      this.error = null;
    } else if (notification === "HLS_ERROR") {
      this.error = payload.error;
      Log.warn(`[MMM-HomelabStatus] ${payload.error}`);
    }
    this.updateDom(500);
  },

  getDom() {
    const wrapper = document.createElement("div");
    wrapper.className = "hls";

    if (this.error) {
      wrapper.classList.add("hls-warn");
      wrapper.textContent = "⚠ Supervision injoignable";
      return wrapper;
    }

    if (!this.monitors) {
      wrapper.classList.add("dimmed");
      wrapper.textContent = "…";
      return wrapper;
    }

    const bad = this.monitors.filter((m) =>
      m.status === 0 ||
      (this.config.showPending && m.status === 2) ||
      (this.config.showMaintenance && m.status === 3)
    );

    if (bad.length === 0) {
      wrapper.classList.add("hls-ok");
      wrapper.textContent = `✅ ${this.config.okText}`;
      return wrapper;
    }

    const downCount = bad.filter((m) => m.status === 0).length;
    wrapper.classList.add(downCount > 0 ? "hls-down" : "hls-warn");

    const title = document.createElement("div");
    title.className = "hls-title";
    title.textContent = downCount > 0
      ? `🔴 ${downCount} service${downCount > 1 ? "s" : ""} en panne`
      : "🟠 Vérification en cours";
    wrapper.appendChild(title);

    const list = document.createElement("ul");
    list.className = "hls-list";
    for (const m of bad) {
      const li = document.createElement("li");
      if (m.status === 2) {
        li.className = "hls-pending";
        li.textContent = `${m.name} (en attente)`;
      } else if (m.status === 3) {
        li.className = "hls-maint";
        li.textContent = `${m.name} (maintenance)`;
      } else {
        li.textContent = m.name;
      }
      list.appendChild(li);
    }
    wrapper.appendChild(list);
    return wrapper;
  }
});
