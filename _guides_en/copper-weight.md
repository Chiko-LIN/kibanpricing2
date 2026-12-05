---
key: copper-weight
order: 3
title: "Copper weight (1 oz, 2 oz...)"
short: "Usually 1 oz. Consider 2 oz or more only for high-current boards."
article: true
related: [trace-space, thickness]
---
### What it is
The thickness of the copper foil used for traces. 1 oz is about 35 µm, 0.5 oz about 17.5 µm, 2 oz about 70 µm. The quote form specifies the outer-layer copper weight.

### How to choose
- **0.5 oz**: fine patterns; carries less current.
- **1 oz**: the standard and enough for most designs.
- **2 oz or more**: power lines, motor drivers and other high-current boards.

### Current rule of thumb
By the IPC-2221 formula, a 1 mm wide trace on a 1 oz outer layer carries roughly 2.4 A at a 10 °C temperature rise (about 1.2 A on an inner layer). Leave margin, and check real designs with a calculator.

### Things to watch
- Thicker copper makes fine traces harder, so minimum trace/space gets larger.
- Thick copper costs more. Widening only the power traces on 1 oz is often enough.
