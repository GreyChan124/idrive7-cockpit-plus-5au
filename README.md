# idrive7-cockpit-plus-5au（个人自用修改版）

> **本仓库仅供我自己个人使用，非官方版本。**
>
> 本仓库基于 [Hyperionism（国境线）](https://github.com/Hyperionism/idrive7-cockpit-plus) 大佬的 **Cockpit+** 修改而来（基于上游 v0.10.7 / `waze-on-cluster 2.9.16`）。
>
> - **原作者**：Hyperionism（国境线）— [Hyperionism/idrive7-cockpit-plus](https://github.com/Hyperionism/idrive7-cockpit-plus)（Copyright (C) 2026 Hyperionism（国境线））
> - **修改者**：GreyChan124 — [GreyChan124/idrive7-cockpit-plus-5au](https://github.com/GreyChan124/idrive7-cockpit-plus-5au)
> - **修改日期**：2026-12-25
> - 本仓库与原作者及官方仓库无关，不代表官方，请勿当作官方 Cockpit+ 使用或分发。
> - 协议仍为 **GPL-3.0-only**，原 `LICENSE` 与 `NOTICE` 原样保留。

原版的功能说明、安装步骤、已知问题请看[原作者官方仓库](https://github.com/Hyperionism/idrive7-cockpit-plus)，本文不再重复，只记录**我自己加的改动**。

---

## 我加的改动

### v0.10.7 起（个人默认设置）

- **HUD 极简透明地图**：`HUD 路口模式` 新增两种并设为默认——「HUD 极简透明地图（导航常驻 · 2D 无天空）」与「HUD 极简透明地图（巡航也常驻 · 2D 无天空）」。HUD 上只显示无天空的 2D 线框地图，仪表右侧 BC 仍保留 3D 实景路口。
- **转向卡与 5AU 口袋**：顶部转向卡默认改为「宝马原厂深炭黑卡片」，另新增「极简超薄悬浮风（5AU 最小遮挡）」；转向卡与车道条合并为一体，并加入 5AU 安全区防裁切与路口接近进度条。
- **高德车道**：默认改为「融入顶部转向卡（原厂一体）」。

### v0.10.8

- **HUD 2A 分栏布局（默认）**：左侧转向条 + 右侧超大 HUD 地图；旧版右侧堆叠的「经典布局」仍可在设置里选回。
- **HUD 极简地图大小**：标准 / 大号 / 超大（默认超大）。
- **高德红绿灯**：从 CarPlay 中控画面识别高德红绿灯与倒计时，HUD 上安静显示倒计时；停车时红灯变绿灯，仪表卡片绿色脉冲 3 秒（无提示音）。
- **高德同步限速牌**：识别高德限速牌，显示在数字车速旁边（避开 5AU 区域）。
- **极简仪表（默认开）**：仪表只保留专辑封面与能耗卡片。
- **红色「我的定制 (5AU/HUD)」菜单页**：首页新增第 7 个入口，5AU / HUD 相关设置集中到这一页并用红色标出。
- **专辑封面修复**：切歌后，上一首尚未完成的封面请求不再阻塞新歌的封面刷新。

### v0.10.9

- **HUD 地图缩放与清晰度**：新增 广角 0.8x / 标准 1.0x / 高清 1:1 放大 1.3x（默认）/ 路口特写 1.6x。
- **HUD 地图改宽屏并锁定纵横比**：标准 `256×160` / 大号 `280×176` / 超大 `304×192`，裁剪比例与 HUD 显示比例一致，画面不再拉伸。
- **高德红绿灯 / 限速牌识别增强**：同时兼容顶部气泡与地图内悬浮倒计时气泡（数字可在左或在右）；限速牌左右两侧自适应识别，修复误识别。
- **胎压 / 12V / 变速箱智能异常提醒默认关闭**（`Smart anomaly alerts` 需手动打开）。

### 当前组件版本（v0.10.9）

| 组件 | 版本 |
| :--- | :--- |
| `id7_cockpit_plus` | `0.10.9` |
| `cockpit-fullview` | `1.2.26` |
| `waze-on-cluster` | `2.9.18` |
| `cluster-render` | `2.9.12` |

---

## 许可与署名

- 原项目 Copyright (C) 2026 **Hyperionism（国境线）** — [Hyperionism/idrive7-cockpit-plus](https://github.com/Hyperionism/idrive7-cockpit-plus)，GPL-3.0-only（详见 [`LICENSE`](LICENSE) 与 [`NOTICE`](NOTICE)）。
- 本仓库是对原项目的修改版，与官方无关；如要再分发，请保留原作者署名及 `LICENSE` / `NOTICE` 文件。

[English](README_EN.md)
