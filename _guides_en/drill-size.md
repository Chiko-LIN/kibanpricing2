---
key: drill-size
order: 16
title: "Minimum drill size"
seo_title: "PCB minimum drill size: how to choose and how it affects cost"
description: "How to choose PCB minimum drill size, why smaller holes cost more, and how to match holes to component leads."
short: "Smaller holes cost more. Match hole size to component leads and avoid going smaller than needed."
related: [via, trace-space]
---
### What it is
The smallest drilled hole diameter on the board, relevant for vias and small component holes. Smaller holes need thinner drill bits that break easily and take more effort, so price goes up.

### Rough guide
Around 0.3 mm is common on a standard line, about 0.2 mm on fine processes, and around 0.15 mm is typically handled by advanced services. Exact figures vary, so check each manufacturer's specification.

### Design tips
- Component holes: lead diameter plus roughly 0.2–0.3 mm
- Vias: thinner boards allow smaller holes (there is a limit on the thickness-to-hole ratio)
- Check whether a stated size is the finished hole or the drill size (plating makes holes smaller)

### Things to watch
- Combined with minimum trace/space, some option combinations may be unavailable.
- Some manufacturers limit trace-width choices when a very small drill size is selected.
