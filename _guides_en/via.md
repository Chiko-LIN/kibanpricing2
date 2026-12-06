---
key: via
order: 13
title: "Via types (through, blind, plugged)"
seo_title: "PCB via types: through, blind and plugged vias"
description: "Differences between through, blind and plugged vias, how to choose and how each affects price."
short: "Vias are small holes that connect layers. Standard through vias are enough for most boards; special processing is for dense or BGA designs."
related: [trace-space, solder-mask, drill-size]
---
### What vias are
Small plated holes that connect traces on different layers. Type and treatment change the price.

### Types

| Type | Description |
|---|---|
| Through via | Goes through the whole board; standard and cheapest |
| Blind via | From an outer layer to an inner layer only; for dense designs; costly |
| Buried via | Connects inner layers only; invisible from outside |

### Surface treatment
| Treatment | Description |
|---|---|
| Tented | Covered by solder mask; standard; prevents shorts and debris |
| Open | Left exposed, for example for probing |
| Plugged (mask or resin) | Hole filled; for via-in-pad under BGAs or to stop solder wicking |

### How to choose
- Typical boards: through vias, tented
- Via-in-pad under a BGA: resin plugging or similar; confirm manufacturer support
- Blind/buried vias raise layers, price and lead time sharply. Look for layout alternatives first.
