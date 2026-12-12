---
title: Khối Rubik và lý thuyết nhóm
description: 'Vì sao các nhà toán học yêu khối Rubik: nước xoay, phép ngược và hoán tử.'
pubDate: 2026-11-10T00:00:00.000Z
tags:
  - toán học
  - khoa học
cover: ../../../assets/gallery/pattern-checkerboard.png
coverAlt: Họa tiết bàn cờ
i18n:
  source: en
  sourceHash: eb6943eb38ce71fb
  machine: true
  reviewed: false
  translatedAt: '2026-12-12'
  model: claude-opus-5-5
---


Với nhà toán học, các nước xoay của cube tạo thành một **nhóm**: tập hợp các thao tác có thể kết hợp, và mỗi thao tác có một
phép "hoàn tác".

## Phép ngược

Mọi công thức đều có công thức ngược. Để hoàn tác `R U R' U'`, đọc ngược và đổi chiều từng nước: `U R U' R'`. Đó chính là cách
các trình phát 3D của chúng tôi dựng từng trường hợp — áp công thức ngược lên cube đã giải.

## Bậc

Lặp lại một công thức đủ nhiều lần thì cube trở về trạng thái giải. `R U R' U'` cần 6 lần; `R U` cần 105 lần. Con số này gọi là
**bậc** của chuỗi nước.

## Hoán tử

Chuỗi dạng `A B A' B'` gọi là **hoán tử**. Nếu A và B gần như tác động lên cùng các mảnh, hoán tử chỉ thay đổi vài mảnh và giữ
nguyên phần còn lại. Nhiều công thức — và gần như mọi kỹ thuật giải bịt mắt — được xây theo cách này.

Lần tới khi học một công thức, hãy tìm cấu trúc của nó. Thường nó chỉ là vài ý tưởng đơn giản ghép lại.
