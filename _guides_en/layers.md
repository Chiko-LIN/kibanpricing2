---
key: layers
order: 1
title: "Number of layers (1, 2, 4...)"
seo_title: "How to choose PCB layer count: 1, 2 or 4 layers"
description: "How to choose the number of PCB layers (1, 2, 4 or more): when 2 layers is enough, when you need 4, and how it affects price and lead time."
short: "When in doubt, choose 2 layers. Go to 4 or more when routing is dense or noise matters."
related: [thickness, trace-space, copper-weight]
---
### What it is
The number of copper routing layers. 1 layer is single-sided, 2 layers is double-sided (connected by plated through-holes), and 4+ layers are multilayer boards with inner planes for power and ground.

### How to choose

| Layers | Typical use |
|---|---|
| 1 | Very simple circuits; cheapest |
| 2 | The default for prototypes, hobby projects, sensor boards |
| 4 | High-speed signals (fast USB, RF, DDR) or dense routing; power/ground planes reduce noise |
| 6+ | High-density designs such as fine-pitch BGAs |

### Effect on price
More layers raise both price and production time substantially. Going from 2 to 4 layers can multiply the price several times for the same quantity. First check whether the design can be routed on 2 layers.

### Things to watch
- Some manufacturers limit available thickness or minimum trace width depending on layer count.
- Try rearranging parts before adding layers.
