# Plan: 搜索优化 + 库存看板

## 背景
数据库清洗（分类/定价/拼音/搜索索引）已完工 95%。剩最后两个功能点。

## 任务

### Step 1: 智能搜索工具 `.omo/search.py`
- **实现**: jieba 分词 + FTS5 拼音搜索 + LIKE 回退
- **接口**: `python3 .omo/search.py <关键词>`
- **支持**: 中文 (`扳手`)、拼音 (`banshou`)、混合 (`LED`、`电焊条`)
- **依赖**: jieba (已安装 v0.42.1)

### Step 2: HTML 库存看板 `.omo/dashboard.html`
- **数据源**: SQLite → JSON 预生成脚本 `.omo/gen_data.py`
- **内容**: 总览卡片、品类分布图、缺货TOP、价格异常TOP、未分类清单
- **样式**: 自包含 HTML，无外部依赖，离线可开

### Step 3: 验证
- 搜索测试: `扳手` / `banshou` / `电焊` 各返回 5+ 条结果
- 看板测试: 浏览器打开可见完整数据

## 计划文件
- `.omo/plans/04-search-and-dashboard.md` ← 本计划
- `.omo/search.py` ← 搜索工具（产品代码）
- `.omo/dashboard.html` ← 看板（产品代码）
- `.omo/gen_data.py` ← 数据生成（产品代码）

## 依赖
- Python 3, jieba 0.42.1
- DB: `/root/.openclaw/workspace/laowang3/data/wujin.db`
