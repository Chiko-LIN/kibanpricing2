---
key: trace-space
order: 7
title: "Min. trace/space (such as 6/6 mil)"
seo_title: "PCB minimum trace width and spacing: why 6/6 mil is standard"
description: "What minimum trace/space (such as 6/6 mil) means, why finer rules cost more, and how to choose."
short: "6/6 mil (about 0.15 mm) is standard. Finer rules cost more."
related: [copper-weight, surface-finish]
---
### What it is
The narrowest trace width and the smallest gap between traces on the board. "6/6 mil" means 6 mil trace and 6 mil space. 1 mil = 0.0254 mm, so 6 mil is about 0.15 mm.

### How to choose
- **6/6 mil or wider**: standard; usually no surcharge.
- **4/4 to 5/5 mil**: for fine-pitch parts; may cost extra.
- **3/3 mil**: for dense designs; fewer manufacturers and higher prices.

### Things to watch
- Quote with a value equal to or finer than the minimum in your design rule check (DRC).
- Thicker copper makes fine traces harder.
- Finer rules lower yield, so price and lead time rise.
