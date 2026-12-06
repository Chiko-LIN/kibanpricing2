---
key: impedance
order: 11
title: "Impedance control"
seo_title: "PCB impedance control: when you need it"
description: "What PCB impedance control is, when it is needed (high-speed or RF signals), what to check when ordering and the effect on price."
short: "Only needed for high-speed or RF signals such as fast USB, DDR or antennas. Not needed for ordinary boards."
related: [layers, thickness, trace-space]
---
### What it is
High-speed traces must match a target characteristic impedance (for example 50 Ω single-ended or 90/100 Ω differential). That value depends on trace width, copper thickness, dielectric thickness and material. Impedance control means the manufacturer tunes these and verifies the result with test coupons.

### When you need it
- High-speed interfaces such as USB 3.x, HDMI, DDR, Ethernet
- RF feed lines to antennas
- Long traces where reflections can corrupt data

### When you usually do not
Low-speed digital signals, power, sensors and short USB 2.0 traces normally work without it.

### Things to watch
- It adds cost and production time.
- Achievable trace widths depend on the stack-up (layers and thickness). Check the manufacturer's stack-up table for the width that gives your target impedance.
- Designs are generally easier on 4+ layers than on 2.
