---
name: xyz-composition
title: XYZ 元素计数
description: 从单帧 XYZ 结构统计原子总数和各元素的原子数，便于核对结构组成。
version: "1.0.0"
category: data
inputs:
  - {name: structure, format: xyz, path: structure.xyz, required: true}
outputs:
  - {name: composition, format: json, path: composition.json}
command: "{executable} {script} {structure} {composition}"
---

# XYZ 元素计数

适用于单帧、以元素符号标识原子的标准 XYZ 文件。输出包含原子总数 `atoms` 与各元素计数 `counts`。不推断价态、化学键或晶胞。

## 接入

需要 Python 3.9 或更高版本，仅使用标准库。阅读[示例脚本](examples/composition.py)，确认后将它单独保存到目标资源。在该资源上将 Python 解释器登记为 executable，将审核过的脚本路径登记为 script。登记手册不会安装脚本。

## 输入与输出

首行为原子数，第二行为注释。其余每行依次为元素符号和三个有限坐标，可带额外列。只接受一个结构。元素名称检查大小写形式，不检查元素周期表。输出文件已存在时停止，避免覆盖。

## 最小测试

在空目录以单个 H 原子作为输入，首行写 1，第二行写说明，第三行写 H 0 0 0。核对输出中的 atoms 和 H 均为 1。

## 样例测试

使用[水分子结构](examples/structure.xyz)，在空目录执行 `python composition.py structure.xyz composition.json`。预期 atoms 为 3，counts 中 H 为 2、O 为 1。多帧轨迹需先拆分。
