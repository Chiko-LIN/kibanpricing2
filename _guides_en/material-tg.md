---
key: material-tg
order: 10
title: "Base material and TG (FR-4, aluminum, flex)"
seo_title: "PCB base material and TG value: FR-4, aluminum and flex"
description: "What PCB base materials (FR-4, aluminum, flex) and TG value mean, and when to consider something other than FR-4."
short: "FR-4 is enough for most projects. Consider other materials only for heat, bending or RF."
related: [thickness, layers]
---
### What it is
The insulating material the board is built on. The standard is **FR-4** (glass fiber with epoxy resin). It offers the best balance of cost and performance and covers most prototypes.

### Common materials

| Material | Traits and use |
|---|---|
| FR-4 | Standard; most rigid boards |
| Aluminum core | Good heat dissipation; LED lighting, power. Mostly single-layer |
| Copper core | Even better heat transfer for high power; expensive |
| Flexible (FPC) | Thin, bendable boards for connectors and wearables |
| Rigid-flex | Rigid and flexible parts in one board; costly and slower |
| High-frequency | Low dielectric loss for RF/microwave |

### TG (glass transition temperature)
A rough measure of the temperature at which the board starts to soften. Common grades are TG130, TG150 and TG170; higher is more heat resistant. Choose higher TG for repeated reflow, hot environments or high layer counts. Ordinary projects rarely need it, and it costs more.

### Things to watch
- Changing the material often changes available thickness, layer counts and finishes.
- Aluminum, flex and RF boards may not be supported by a standard FR-4 quote form.
