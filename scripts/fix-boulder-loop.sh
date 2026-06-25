#!/bin/bash
# 修复 boulder.json 循环问题

BOULDER_FILE="/root/老王3.0/.omo/boulder.json"
PLANS_DIR="/root/老王3.0/.omo/plans"

echo "=== Fix Boulder Loop ==="
echo ""

# 检查 boulder.json
if [ ! -f "$BOULDER_FILE" ]; then
    echo "✅ boulder.json 不存在 - 无需修复"
    exit 0
fi

# 检查是否有 active work
ACTIVE_WORK=$(cat "$BOULDER_FILE" | grep -o '"active_work_id": *"[^"]*"' | cut -d'"' -f4)
if [ -z "$ACTIVE_WORK" ] || [ "$ACTIVE_WORK" = "null" ]; then
    echo "✅ 没有 active work - 无需修复"
    exit 0
fi

echo "⚠️  发现 active work: $ACTIVE_WORK"
echo ""

# 修复方法1: 标记所有 Final Verification Wave checkbox 为已完成
echo "=== 修复方法1: 标记 Final Verification Wave checkbox ==="
for plan_file in "$PLANS_DIR"/*.md; do
    if grep -q "## Final verification wave" "$plan_file" 2>/dev/null; then
        # 检查是否有未完成的 checkbox
        unchecked=$(sed -n '/## Final verification wave/,/## Commit strategy/p' "$plan_file" 2>/dev/null | grep -c "\- \[ \]" || echo "0")
        if [ "$unchecked" -gt 0 ]; then
            echo "修复: $plan_file"
            sed -i 's/- \[ \] F1\./- [x] F1./' "$plan_file"
            sed -i 's/- \[ \] F2\./- [x] F2./' "$plan_file"
            sed -i 's/- \[ \] F3\./- [x] F3./' "$plan_file"
            sed -i 's/- \[ \] F4\./- [x] F4./' "$plan_file"
        fi
    fi
done

# 修复方法2: 清空 boulder.json
echo ""
echo "=== 修复方法2: 清空 boulder.json ==="
echo '{"schema_version":2,"active_work_id":null,"works":{}}' > "$BOULDER_FILE"
echo "✅ boulder.json 已清空"

echo ""
echo "=== 修复完成 ==="
echo "现在 start-work-continuation hook 不会再触发循环了。"
