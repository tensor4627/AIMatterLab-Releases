---
name: energy-statistics
title: 能量序列统计
description: 跳过指定数量的初始数据，计算单列能量序列的平均值与总体标准差。
version: "1.0.0"
category: analysis
inputs:
  - {name: energy, format: txt, path: energy.txt, required: true}
outputs:
  - {name: summary, format: json, path: summary.json}
parameters:
  - {name: skip, label: 跳过的有效数据行, type: integer, tier: 1, default: 0}
command: "{executable} {script} {energy} {summary} {skip}"
---

# 能量序列统计

用于快速检查一列等权能量数据，不判断模拟平衡或收敛。总体标准差描述数据波动，不能直接用作相关时间序列的均值误差。

## 接入

需要 Python 3.9 或更高版本，仅使用标准库。先阅读[示例脚本](examples/energy_stats.py)，确认后单独保存到目标资源。将 Python 解释器登记为 executable，将脚本路径登记为 script。

## 输入与输出

每行一个有限实数，忽略空行与以 # 开头的注释。所有数值应使用相同单位。skip 为非负整数，按有效数据行计数。输出 count、mean 和 population_std，后两项沿用输入单位。没有剩余数据、输入为多列或目标文件已存在时停止。

## 最小测试

在空目录使用仅含一行 -2 的文件，设 skip 为 0。预期 count 为 1、mean 为 -2、population_std 为 0。

## 样例测试

用[示例数据](examples/energy.txt)在空目录执行 `python energy_stats.py energy.txt summary.json 1`。跳过第一项后，预期 count 为 2、mean 为 -3、population_std 为 1。
