---
key: castellated
order: 12
title: "Castellated holes (half-cut holes)"
seo_title: "PCB castellated holes (half-cut holes) explained"
description: "What castellated (half-cut) holes are, when to use them to solder one board onto another, and what to watch for."
short: "Plated holes cut in half along the board edge, so one board can be soldered onto another like a module."
related: [surface-finish, trace-space]
---
### What it is
Plated holes are placed along the board edge and cut in half during outline routing. This lets the board be surface-mounted onto another board as a component, like an ESP32 module. Also called castellations or edge pads.

### Typical use
- Soldering your own module board onto a carrier board
- Connecting boards without connectors

### Design and ordering notes
- Manufacturers set minimum hole size, pitch and edge clearance.
- The extra processing normally adds cost and time.
- Copper burrs can occur; a flat finish such as ENIG is a safe choice.
- Select the castellated option explicitly in the order form; otherwise the holes may be treated as ordinary through-holes.
