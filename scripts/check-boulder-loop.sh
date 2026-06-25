#!/bin/bash
# 检查 boulder.json 是否可能导致循环

BOULDER_FILE="/root/老王3.0/.omo/boulder.json"
PLANS_DIR="/root/老王3.0/.omo/plans"

echo "=== Boulder Loop Check ==="
echo ""

# 检查 boulder.json
if [ ! -f "$BOULDER_FILE" ]; then
    echo "✅ boulder.json 不存在 - 安全"
    exit 0
fi

echo "📋 boulder.json 内容:"
cat "$BOULDER_FILE"
echo ""

# 检查是否有 active work
ACTIVE_WORK=$(cat "$BOULDER_FILE" | grep -o '"active_work_id": *"[^"]*"' | cut -d'"' -f4)
if [ -z "$ACTIVE_WORK" ] || [ "$ACTIVE_WORK" = "null" ]; then
    echo "✅ 没有 active work - 安全"
    exit 0
fi

echo "⚠️  发现 active work: $ACTIVE_WORK"

# 检查对应的 plan 文件
PLAN_FILE=$(cat "$BOULDER_FILE" | grep -o '"active_plan": *"[^"]*"' | cut -d'"' -f4)
if [ -z "$PLAN_FILE" ]; then
    echo "❌ 无法找到 active_plan"
    exit 1
fi

FULL_PLAN_PATH="/root/老王3.0/$PLAN_FILE"
if [ ! -f "$FULL_PLAN_PATH" ]; then
    echo "❌ Plan 文件不存在: $FULL_PLAN_PATH"
    exit 1
fi

echo "📋 Plan 文件: $FULL_PLAN_PATH"

# 检查未完成的 checkbox
echo ""
echo "=== 检查未完成的 checkbox ==="

# 检查 TODOs 部分
TODO_UNCHECKED=$(sed -n '/## Todos/,/## Final verification wave/p' "$FULL_PLAN_PATH" 2>/dev/null | grep -c "\- \[ \]" || echo "0")
echo "TODOs 部分未完成: $TODO_UNCHECKED 个"

# 检查 Final Verification Wave 部分
FVW_UNCHECKED=$(sed -n '/## Final verification wave/,/## Commit strategy/p' "$FULL_PLAN_PATH" 2>/dev/null | grep -c "\- \[ \]" || echo "0")
echo "Final Verification Wave 部分未完成: $FVW_UNCHECKED 个"

# 判断是否会导致循环
TOTAL_UNCHECKED=$((TODO_UNCHECKED + FVW_UNCHECKED))
if [ "$TOTAL_UNCHECKED" -gt 0 ]; then
    echo ""
    echo "⚠️  警告: 发现 $TOTAL_UNCHECKED 个未完成的 checkbox"
    echo "   这可能导致 start-work-continuation hook 触发循环！"
    echo ""
    echo "修复方法:"
    echo "1. 完成所有 TODO 任务"
    echo "2. 标记 Final Verification Wave 的 F1-F4 为 - [x]"
    echo "3. 或者清空 boulder.json: echo '{\"schema_version\":2,\"active_work_id\":null,\"works\":{}}' > $BOULDER_FILE"
else
    echo ""
    echo "✅ 所有 checkbox 都已完成 - 安全"
fi
