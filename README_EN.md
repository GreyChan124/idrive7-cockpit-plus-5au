# idrive7-cockpit-plus-5au (Personal Fork)

> **This repository is for my own personal use only. It is not an official release.**
>
> This is a modified fork of **Cockpit+** by [Hyperionism (国境线)](https://github.com/Hyperionism/idrive7-cockpit-plus), based on upstream v0.10.7 / `waze-on-cluster 2.9.16`.
>
> - **Original author**: Hyperionism (国境线) — [Hyperionism/idrive7-cockpit-plus](https://github.com/Hyperionism/idrive7-cockpit-plus) (Copyright (C) 2026 Hyperionism (国境线))
> - **Modifier**: GreyChan124 — [GreyChan124/idrive7-cockpit-plus-5au](https://github.com/GreyChan124/idrive7-cockpit-plus-5au)
> - **Modified on**: 2026-12-25
> - Not affiliated with or endorsed by the original author. Do not treat it as the official Cockpit+.
> - License remains **GPL-3.0-only**; the original `LICENSE` and `NOTICE` are kept unchanged.

For the original features, installation steps and known issues, see the [official repository](https://github.com/Hyperionism/idrive7-cockpit-plus). This README only lists **my own features** (updated automatically on every release).

---

## Feature List (newest first)

<!-- FEATURE_LIST_START -->
### v0.10.15

- **Media rapid-skip cover refresh fix**: prevent stale bytes in a reused `coverFile` from clearing `_coverPending` and `_coverFileWatch` during rapid track skips, and keep querying MediaPlayer while `_coverPending` is active.
- **HUD junction daytime keying optimization**: improve daytime scene detection in `fullview-patch.js` using bright neutral pixel ratio (`bright_pct >= 18%`), zero out transparent background luma, and blend route pixels cleanly.
- **FullView Companion bump**: update bundled `cockpit-fullview` requirement to `1.2.27`.

### v0.10.14

- **fix(v0.10.13): stabilize cover art, prioritize HV electric range & optimize HUD nav**

### v0.10.13

- **Album cover stability fix**: tighten `trackGen` generation checks on cover decode/refetch, detect inline `coverBytes` hash changes, and clear stale covers on timeout during rapid track switches.
- **Electric remaining range fix**: prioritize native HV `electricRange` over `displayRangeElectricVehicle` fallback and recompute unit conversions dynamically when display units change.
- **HUD navigation optimizations**: improve traffic chip fusion, speed interpolation, split_2a cluster junction view, ETA display, zero-jump lane guidance, junction mask caching, multi-turn hold breaking, and add `ETA / Remain dist` option to HUD lines.

### v0.10.12

- **Fix graphical settings menu fallback**: expose `tripTracker` from `createBackgroundRuntime` to the foreground STUDIO menu in `main.js`, fixing the v0.10.11 `ReferenceError` that fell back to the classic list menu when focusing "My Custom (5AU & HUD)".
- **Two-line ETA pill for destination range**: keep row 1 of the cluster and native-map ETA pill dedicated to the 3 ETA items (arrival time | remaining time | distance), and render the destination remaining-range estimate (`LEFT XXX km` / `SHORT XX km`) on a centered second line below while preserving bottom and lane-bar clearance.

### v0.10.11

- **Dynamic overspeed alert**: compares live speed against the recognized speed limit — amber above `max(3 km/h, 5%)`, red flashing above `max(8 km/h, 12%)` (1.5 km/h hysteresis); shows an `OVER` chip on the HUD and recolors the speed-limit pill and cluster speed-limit badge.
- **Traffic-light pass advice**: uses 1.0 s reaction time + 3.0 m/s² comfortable deceleration and time-to-stop-line vs. red/green/amber countdown + 1.2 s safety margin; HUD shows PASS / GREEN ENDS / STOP / WAIT / GREEN SOON / GO / BRAKE within 350 m.
- **Destination range estimate**: compares remaining route distance with live remaining range (`frangeKm` for ICE, `erangeKm` for EV, both summed for PHEV) and appends arrival range or "short by" to the cluster ETA pill and HUD; EV also shows arrival SoC %.
- **Scene HUD auto-hide**: by default the HUD map hides below 15 km/h while turn/lane guidance stays; options for hiding all HUD overlays at low speed or in Park, or off. Long-press BC for 1.2 s toggles the whole HUD overlay set (restored after sleep).
- **Trip summary**: auto-finalized after parking in P for 5 s (or vehicle sleep); a 15 s summary card on cluster and HUD shows distance, duration, average speed, average consumption and total fuel/energy, persisted and replayable from the red custom menu.
- **Red "My Custom (5AU & HUD)" menu**: adds the 6 new switches and a "View trip summary" row.

### v0.10.10

- **Fix HUD minimal transparent map default not taking effect**: one-time reset markers added to `HUD junction view` (`hudJunctionMode`) and `Amap cluster lanes` (`amapLaneOutput`), so cars upgraded from older releases move to "HUD minimal map (nav + 3D junction)" and "Docked in top turn card (OEM combo)" instead of staying on the old saved `auto`.

### v0.10.9

- **HUD map zoom & sharpness**: Wide 0.8x / Standard 1.0x / Sharp 1:1 (1.3x, default) / Close-up 1.6x.
- **Wide HUD map with locked aspect ratio**: Standard `256×160` / Large `280×176` / Extra Large `304×192`; the crop ratio now matches the HUD display ratio, so the map is never stretched.
- **Amap traffic light / speed limit detection improvements**: supports both top-bar pills and floating in-map countdown bubbles (digits on either side); the speed-limit badge scans both left and right edges with adaptive radius, fixing false positives.
- **Smart anomaly alerts (TPMS / 12V / Gearbox) now default OFF** (enable `Smart anomaly alerts` manually).

### v0.10.8

- **HUD 2A split layout (default)**: turn strip on the left + extra-large HUD map on the right; the old right-stacked "Classic" layout is still selectable.
- **HUD minimal map size**: Standard / Large / Extra Large (default Extra Large).
- **Amap traffic light**: detects the Amap traffic light and its countdown from the CarPlay CID frame and shows a quiet countdown on the HUD; when stopped and the light turns green, the cluster card pulses green for 3 seconds (no audio).
- **Amap synced speed limit sign**: detects the Amap speed-limit sign and shows it next to the digital speed (clear of the 5AU area).
- **Minimal cluster (default on)**: the cluster keeps only the album cover and efficiency cards.
- **Red "My Custom (5AU & HUD)" menu page**: a 7th home entry that groups all 5AU / HUD settings on one red-highlighted page.
- **Album cover fix**: an unfinished cover request from the previous track no longer blocks the new track's cover refresh.

### v0.10.7

- **HUD minimal transparent map**: two new `HUD junction view` modes, set as default — "HUD minimal map (nav + 3D junction · 2D sky-free)" and "HUD minimal map (always on · 2D sky-free)". The HUD shows only a sky-free 2D wireframe map; the cluster right BC card still keeps the 3D junction view.
- **Turn card & 5AU pocket**: the top turn card now defaults to the BMW OEM dark card, plus a new "Stealth ultra-thin float (5AU minimal)" option; the turn card and lane bar are docked as one unit, with a 5AU safe-zone guard and a junction approach progress bar.
- **Amap lanes**: now default to "Docked in top turn card (OEM combo)".
<!-- FEATURE_LIST_END -->

---

## License & Attribution

- Original project Copyright (C) 2026 **Hyperionism (国境线)** — [Hyperionism/idrive7-cockpit-plus](https://github.com/Hyperionism/idrive7-cockpit-plus), GPL-3.0-only (see [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE)).
- This repository is a modified fork and is not affiliated with the official project. If you redistribute it, keep the original author attribution and the `LICENSE` / `NOTICE` files.

[简体中文](README.md)
