---
title: "The cube and group theory"
description: "Why mathematicians love the Rubik's Cube: moves, inverses and commutators."
pubDate: 2026-11-10
tags: ["math", "science"]
cover: ../../../assets/gallery/pattern-checkerboard.png
coverAlt: "Checkerboard pattern"
---


To a mathematician, the moves of the cube form a **group**: a set of actions you can combine, with an "undo" for each one.

## Inverses

Every algorithm has an inverse. To undo `R U R' U'`, read it backwards and flip each move: `U R U' R'`. That's exactly how
our 3D players set up each case — they apply the inverse of the algorithm to a solved cube.

## Order

Repeat any algorithm enough times and the cube comes back to solved. `R U R' U'` needs 6 repeats; `R U` needs 105. This
number is called the **order** of the move sequence.

## Commutators

A sequence like `A B A' B'` is called a **commutator**. If A and B affect almost the same pieces, the commutator changes only
a few pieces and leaves the rest untouched. Many algorithms — and nearly all blindfolded solving — are built this way.

Next time you learn an algorithm, look for its structure. It's usually a few simple ideas combined.
