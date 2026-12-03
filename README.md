# MMM-HomelabStatus

A [MagicMirror²](https://magicmirror.builders/) module that shows your homelab status from an **Uptime Kuma** status page, "by exception": it stays discreet when everything is fine and only speaks up when something is wrong.

| Situation | Display |
| --- | --- |
| Everything is up | ✅ Homelab OK (grey, discreet) |
| A monitor is pending (Kuma is retrying) | 🟠 Checking… + monitor name |
| One or more monitors are down | 🔴 N service(s) down + list |
| Kuma unreachable | ⚠ Monitoring unreachable (orange) |

## Behaviour

![No Alert](hmlb_status_ok.png)
![Alert check](hmlb_status_check.png)
![Service down](hmlb_status_no_ok.png)


## How it works

- The `node_helper` queries the **public** status page API of Uptime Kuma (no credentials needed):
  - `GET /api/status-page/<slug>` → list of monitors (`publicGroupList`)
  - `GET /api/status-page/heartbeat/<slug>` → latest heartbeats (`heartbeatList`)
- Requests are made server-side by MagicMirror: no CORS issues.
- No npm dependencies: uses Node.js native `fetch` (**Node ≥ 18**).
- Kuma statuses: `0` down, `1` up, `2` pending, `3` maintenance.

## Requirements

- Uptime Kuma (tested with v2) with a **published status page** containing the monitors you want to display.
- The MagicMirror host must be able to reach Kuma. Check from the mirror:

```bash
curl -s http://<kuma-ip>:3001/api/status-page/<slug> | grep -o '"publicGroupList"'
```

## Installation

```bash
cd ~/MagicMirror/modules
git clone https://github.com/g-fab/MMM-HomelabStatus.git
```

Add this block to the `modules` array in `~/MagicMirror/config/config.js` (mind the comma between two blocks):

```js
{
  module: "MMM-HomelabStatus",
  position: "middle_center",
  config: {
    kumaUrl: "http://<kuma-ip>:3001",
    slug: "<your-status-page-slug>"
  }
},
```

Then:

```bash
cd ~/MagicMirror && npm run config:check
pm2 restart mm      # or however you start MagicMirror
```

## Options

| Option | Default | Description |
| --- | --- | --- |
| `kumaUrl` | `http://192.168.xxx.yyy:3001` | Uptime Kuma URL (set your own) |
| `slug` | `dashboard` | Status page slug |
| `updateInterval` | `60000` | Refresh interval (ms) |
| `okText` | `Homelab OK` | Text shown when everything is up |
| `showPending` | `true` | Show pending monitors (orange) |
| `showMaintenance` | `false` | Show monitors in maintenance |

> The module's on-screen texts are in French by default ("en panne", "en attente"…). `okText` can be changed in the config; the other strings are in `MMM-HomelabStatus.js`.

## Troubleshooting

- **"Supervision injoignable" (monitoring unreachable)**: Kuma stopped, host down, or wrong `kumaUrl` / `slug`. The exact error is in the MagicMirror logs:

  ```bash
  pm2 logs mm --lines 50 | grep -i HomelabStatus
  ```

- **The mirror doesn't start after editing `config.js`**: syntax error (often a missing comma). Run `npm run config:check`.
- **A monitor doesn't show up**: it must be added to the Kuma status page, not just exist as a monitor.

## Uninstall

Remove the block from `config.js`, delete the `modules/MMM-HomelabStatus` folder, then restart MagicMirror.

## Credits

Inspired by [MMM-uptimekuma](https://github.com/MikeBishop/MMM-uptimekuma) by MikeBishop.
Written with the help of Claude (Anthropic). Provided as-is, feedback and PRs are welcome.

## License

MIT
