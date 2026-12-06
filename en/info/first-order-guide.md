---
layout: kp-article
lang: en
nav: guide
title: "Your first overseas PCB order: from Gerber export to delivery"
seo_title: "First overseas PCB order guide | Gerber export, quotes, payment and delivery"
description: "Ordering PCBs from an overseas manufacturer for the first time: Gerber files, specs, comparing quotes, payment, shipping, taxes and checking the boards."
permalink: /en/info/first-order-guide/
updated: "2026-12-06"
---
This page walks through ordering boards from an overseas PCB manufacturer for the first time, **from preparing data to receiving the boards**. Screens and terms differ by manufacturer, but the overall steps are similar. We are a comparison and information site; orders are placed on the manufacturer's official website.

## Overview

1. Design the board and export Gerber files
2. Decide specs (layers, thickness, surface finish, etc.)
3. Compare quotes from several manufacturers
4. Upload data, order and pay on the official site
5. Wait for production and shipping (track progress on the manufacturer's page)
6. Pay taxes, receive the boards and inspect them

## 1. Prepare Gerber data

Most manufacturers accept **a ZIP of Gerber files plus drill data** exported from your design software. KiCad, EAGLE, Fusion and EasyEDA all have Gerber export.

- Export: each copper layer, solder mask, silkscreen, board outline and drill files.
- Required layers and file naming differ by manufacturer, so check the **official guide for your design software**.
- Open the output in a Gerber viewer and **check outline, holes and patterns**. It is the most effective way to prevent mistakes before ordering.
- The order page usually shows a preview of the uploaded data; check it there too.

## 2. Decide specs

See the guides for details.

- [Layers]({{ '/en/guide/layers/' | relative_url }}): if unsure, 2 layers; consider 4+ when routing is dense.
- [Board thickness]({{ '/en/guide/thickness/' | relative_url }}): 1.6 mm is standard.
- [Surface finish]({{ '/en/guide/surface-finish/' | relative_url }}): if unsure, lead-free HASL; ENIG is a candidate for fine-pitch parts.
- [Solder mask and silkscreen]({{ '/en/guide/solder-mask/' | relative_url }}): colour can affect price or lead time.
- [Size and quantity]({{ '/en/guide/size-quantity/' | relative_url }}): small runs still carry fixed costs.

For a first order, **stick to standard specs**. Special specs mean more checking of price, lead time and availability.

## 3. Compare quotes

The same data gives different totals and lead times by manufacturer and shipping method. Compare the sum of:

- Board price (may include engineering fees)
- Shipping ([shipping methods]({{ '/en/info/shipping-methods/' | relative_url }}))
- Customs duty and consumption tax ([customs and tax basics]({{ '/en/info/customs-tax/' | relative_url }})), which are generally not in the listed price
- Lead time (production plus shipping)

See also the [manufacturer comparison]({{ '/en/info/vendor-comparison/' | relative_url }}). Our [quote comparison]({{ '/en/' | relative_url }}) shows totals including shipping side by side.

## 4. Order and pay

- Create an account on the official site, upload your data and choose specs.
- Enter your Japanese address in **English**. Include the country code in your phone number so the courier can reach you.
- Payment methods vary (PayPal, credit card, bank transfer, etc.). Each manufacturer page summarizes what we confirmed from official information.
- After ordering, the manufacturer may **contact you about your data**. Watch your email; slow replies delay production.

## 5. Production and shipping

You can usually follow production and shipping on the manufacturer's page. A tracking number arrives after dispatch. Production time depends on specs and quantity ([lead time guide]({{ '/en/guide/lead-time/' | relative_url }})).

## 6. Receive and inspect

- International shipments may require **payment of customs duty, consumption tax and handling fees** at delivery or by later invoice. Amounts and process vary by carrier and conditions.
- On arrival, check **quantity, outline, hole positions, surface finish and silkscreen text**. If possible, solder a few parts to test.
- If there is a problem, **take photos** and contact the manufacturer. Deadlines and conditions differ, so read the terms before ordering.

## First-order checklist

- [ ] Checked Gerbers in a viewer
- [ ] Thickness, finish and colours are as intended
- [ ] Compared totals including shipping and tax
- [ ] Schedule has some margin
- [ ] Entered an English address and a reachable phone and email
- [ ] Started with a small, standard-spec order

## About this page

This is a general outline; screens and conditions differ by manufacturer and may change. Always check the official site for the latest information before ordering.
