---
name: sample-series-stride
title: 单列数据等间隔抽样
description: 从单列数值文件的第一项起按指定间隔抽样，输出保留的数值。
version: "1.0.0"
category: data
inputs:
  - {name: series, format: txt, path: series.txt, required: true}
outputs:
  - {name: sampled, format: txt, path: sampled.txt}
parameters:
  - {name: stride, label: 抽样间隔, type: integer, tier: 1, default: 2}
command: "{executable} {script} --input {series} --output {sampled} --stride {stride}"
---

# 单列数据等间隔抽样

这是一份填写示例。投稿时替换为实际工具的入口、依赖、适用版本与用途。

## 输入和输出

每行一个数值，所有数值采用同一单位。输出保留输入单位和原有顺序。stride 应为正整数。

## 接入与调用

示例假设目标资源已经将 Python 和抽样脚本登记为 executable 和 script。先核对程序支持的参数。示例调用为 `python sample.py --input series.txt --output sampled.txt --stride 2`。

## 最小测试

输入仅含 3 的一行，间隔为 1，输出应为 3。

## 样例测试

输入依次为 2、4、6、8，每行一项，间隔为 2。预期输出为 2、6。本示例未执行。
