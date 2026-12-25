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

For the original features, installation steps and known issues, see the [official repository](https://github.com/Hyperionism/idrive7-cockpit-plus). This README only lists **my own changes**.

---

## My Changes

### Since v0.10.7 (personal defaults)

- **HUD minimal transparent map**: two new `HUD junction view` modes, set as default — "HUD minimal map (nav + 3D junction · 2D sky-free)" and "HUD minimal map (always on · 2D sky-free)". The HUD shows only a sky-free 2D wireframe map; the cluster right BC card still keeps the 3D junction view.
- **Turn card & 5AU pocket**: the top turn card now defaults to the BMW OEM dark card, plus a new "Stealth ultra-thin float (5AU minimal)" option; the turn card and lane bar are docked as one unit, with a 5AU safe-zone guard and a junction approach progress bar.
- **Amap lanes**: now default to "Docked in top turn card (OEM combo)".

### v0.10.8

- **HUD 2A split layout (default)**: turn strip on the left + extra-large HUD map on the right; the old right-stacked "Classic" layout is still selectable.
- **HUD minimal map size**: Standard / Large / Extra Large (default Extra Large).
- **Amap traffic light**: detects the Amap traffic light and its countdown from the CarPlay CID frame and shows a quiet countdown on the HUD; when stopped and the light turns green, the cluster card pulses green for 3 seconds (no audio).
- **Amap synced speed limit sign**: detects the Amap speed-limit sign and shows it next to the digital speed (clear of the 5AU area).
- **Minimal cluster (default on)**: the cluster keeps only the album cover and efficiency cards.
- **Red "My Custom (5AU & HUD)" menu page**: a 7th home entry that groups all 5AU / HUD settings on one red-highlighted page.
- **Album cover fix**: an unfinished cover request from the previous track no longer blocks the new track's cover refresh.

### v0.10.9

- **HUD map zoom & sharpness**: Wide 0.8x / Standard 1.0x / Sharp 1:1 (1.3x, default) / Close-up 1.6x.
- **Wide HUD map with locked aspect ratio**: Standard `256×160` / Large `280×176` / Extra Large `304×192`; the crop ratio now matches the HUD display ratio, so the map is never stretched.
- **Amap traffic light / speed limit detection improvements**: supports both top-bar pills and floating in-map countdown bubbles (digits on either side); the speed-limit badge scans both left and right edges with adaptive radius, fixing false positives.
- **Smart anomaly alerts (TPMS / 12V / Gearbox) now default OFF** (enable `Smart anomaly alerts` manually).

### Component versions (v0.10.9)

| Component | Version |
| :--- | :--- |
| `id7_cockpit_plus` | `0.10.9` |
| `cockpit-fullview` | `1.2.26` |
| `waze-on-cluster` | `2.9.18` |
| `cluster-render` | `2.9.12` |

---

## License & Attribution

- Original project Copyright (C) 2026 **Hyperionism (国境线)** — [Hyperionism/idrive7-cockpit-plus](https://github.com/Hyperionism/idrive7-cockpit-plus), GPL-3.0-only (see [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE)).
- This repository is a modified fork and is not affiliated with the official project. If you redistribute it, keep the original author attribution and the `LICENSE` / `NOTICE` files.

[简体中文](README.md)
