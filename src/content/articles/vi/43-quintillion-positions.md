---
title: '43 tỷ tỷ: đếm số trạng thái của cube'
description: Con số nổi tiếng 43.252.003.274.489.856.000 đến từ đâu.
pubDate: 2026-11-25T00:00:00.000Z
tags:
  - toán học
cover: ../../../assets/gallery/scrambled-3x3.png
coverAlt: Khối 3×3 đã xáo trộn
i18n:
  source: en
  sourceHash: 3baa0f1f41671ec5
  machine: true
  reviewed: false
  translatedAt: '2026-12-12'
  model: claude-opus-5-5
---


Rubik 3×3 có **43.252.003.274.489.856.000** trạng thái. Đây là cách đếm.

## Góc

Có 8 góc. Chúng sắp xếp được 8! = 40.320 cách, mỗi góc xoay được 3 hướng: 3⁸. Nhưng hướng của góc cuối cùng bị quyết định
bởi các góc còn lại, nên chia cho 3.

## Cạnh

Có 12 cạnh: 12! cách sắp xếp và 2¹² cách lật. Tương tự, hướng của cạnh cuối bị quyết định bởi các cạnh khác: chia cho 2.

## Tính chẵn lẻ

Cuối cùng, góc và cạnh phải đổi chỗ "cùng nhau": bạn không thể chỉ đổi chỗ hai cạnh. Điều đó chia đôi tổng số thêm một lần.

## Gộp lại

8! × 3⁸ × 12! × 2¹² ÷ (3 × 2 × 2) = 43.252.003.274.489.856.000.

Nếu tháo cube ra rồi lắp lại ngẫu nhiên, bạn sẽ có một trong số trạng thái nhiều gấp 12 lần — và trong 11/12 trường hợp,
cube không bao giờ giải được bằng cách xoay. Đó là lý do Solver của chúng tôi cảnh báo khi có cạnh bị lật hay góc bị xoay lệch.
