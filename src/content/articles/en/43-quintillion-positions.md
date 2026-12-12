---
title: "43 quintillion: counting the positions of the cube"
description: "Where the famous number 43,252,003,274,489,856,000 comes from."
pubDate: 2026-11-25
tags: ["math"]
cover: ../../../assets/gallery/scrambled-3x3.png
coverAlt: "A scrambled 3×3 cube"
---


The 3×3 has **43,252,003,274,489,856,000** possible positions. Here is how to count them.

## Corners

There are 8 corners. They can be arranged in 8! = 40,320 ways, and each can be twisted 3 ways: 3⁸. But the twist of the
last corner is fixed by the others, so we divide by 3.

## Edges

There are 12 edges: 12! arrangements and 2¹² flips. Again the last edge's flip is fixed by the others: divide by 2.

## Parity

Finally, corners and edges must be swapped "together": you can't swap just two edges. That halves the total once more.

## Putting it together

8! × 3⁸ × 12! × 2¹² ÷ (3 × 2 × 2) = 43,252,003,274,489,856,000.

If you took the cube apart and put it back randomly, you would get one of 12 times as many positions — and in 11 out of 12
cases the cube could never be solved by turning. That is why our [solver](../../tools/solver/) warns you about a flipped edge or twisted corner.
