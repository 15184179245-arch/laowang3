#!/bin/bash
# validate_blueprint.sh — 蓝图宪法校验器
# 验证物理系统与 LAOWANG3-BLUEPRINT.md 的一致性
# 退出码: 0=通过, 1=失败

set -e
FAIL=0
BLUEPRINT="/root/老王3.0/.omo/plans/LAOWANG3-BLUEPRINT.md"
MCP_SRC="/root/.openclaw/workspace/laowang3/src/mcp_server.py"
DB="/root/.openclaw/workspace/laowang3/data/wujin.db"
SKILL="/root/.openclaw/plugin-skills/laowang3-hardware/SKILL.md"

info()  { echo "  ✅ $1"; }
warn()  { echo "  ⚠️  $1"; }
error() { echo "  ❌ $1"; FAIL=1; }

echo "=== 蓝图宪法校验 v4.3 ==="
echo ""

# === 1. 服务 ===
echo "[1/7] 服务状态"
systemctl is-active laowang3-mcp.service &>/dev/null && info "MCP Server 运行中" || error "MCP Server 未运行"
ss -tlnp 2>/dev/null | grep -q :18766 && info "端口 18766 监听" || error "端口 18766 未监听"

# === 2. 数据库 ===
echo "[2/7] 数据库"
[ -f "$DB" ] && info "数据库文件存在" || error "数据库文件不存在"
INTEGRITY=$(sqlite3 "$DB" "PRAGMA integrity_check" 2>/dev/null)
[ "$INTEGRITY" = "ok" ] && info "完整性检查通过" || error "完整性检查失败: $INTEGRITY"
PROD_COUNT=$(sqlite3 "$DB" "SELECT COUNT(*) FROM products" 2>/dev/null)
[ "$PROD_COUNT" = "11655" ] && info "产品数 $PROD_COUNT (匹配蓝图)" || warn "产品数 $PROD_COUNT (蓝图: 11655)"

# === 3. 工具 ===
echo "[3/7] MCP 工具"
TOOL_COUNT=$(python3 -c "
import re
with open('$MCP_SRC') as f:
    tools = re.findall(r'@mcp\.tool.*?\ndef (\w+)\(', f.read(), re.DOTALL)
print(len(tools))
")
[ "$TOOL_COUNT" = "33" ] && info "工具数 $TOOL_COUNT (匹配蓝图)" || error "工具数 $TOOL_COUNT (蓝图: 33)"

# 检查蓝图中的工具名与代码一致
BLUEPRINT_MISMATCH=$(python3 -c "
import re
with open('$MCP_SRC') as f:
    code_tools = set(re.findall(r'@mcp\.tool.*?\ndef (\w+)\(', f.read(), re.DOTALL))
with open('$BLUEPRINT') as f:
    bp = f.read()
# 从 1.7 节表格提取工具名
table = re.search(r'### 1\.7 工具清单.*?(?=^## )', bp, re.DOTALL)
if table:
    bp_tools = set(re.findall(r'\`(\w+)\`', table.group()))
    missing_in_bp = code_tools - bp_tools
    extra_in_bp = bp_tools - code_tools
    if missing_in_bp: print(f'代码中有但蓝图缺: {missing_in_bp}')
    if extra_in_bp: print(f'蓝图中有但代码无: {extra_in_bp}')
")
[ -z "$BLUEPRINT_MISMATCH" ] && info "工具名蓝图与代码一致" || error "工具名不一致: $BLUEPRINT_MISMATCH"

# === 4. SKILL.md ===
echo "[4/7] SKILL.md"
[ -f "$SKILL" ] && info "SKILL.md 存在" || error "SKILL.md 不存在"

# 检查 SKILL.md 工具引用完整性
SKILL_COVERAGE=$(python3 -c "
import re
with open('$MCP_SRC') as f:
    code_tools = set(re.findall(r'@mcp\.tool.*?\ndef (\w+)\(', f.read(), re.DOTALL))
with open('$SKILL') as f:
    skill = f.read()
skill_tools = set(re.findall(r'\`(\w+)\(', skill)) | set(re.findall(r'\`(\w+)\`', skill))
found = code_tools & skill_tools
missing = code_tools - skill_tools
print(f'{len(found)}/{len(code_tools)}')
if missing: print(f'MISSING: {sorted(missing)}')
")
echo "  SKILL.md 工具引用: $SKILL_COVERAGE"

# 检查模板数
TMPL_COUNT=$(python3 -c "
import re
with open('$SKILL') as f:
    text = f.read()
idx = text.index('## 回复模板')
after = text[idx:]
# 只统计 ### 三级标题, 遇到下一个 ## 二级标题停止
templates = []
for line in after.split('\n'):
    if line.startswith('## ') and '回复模板' not in line:
        break
    if line.startswith('### '):
        templates.append(line)
print(len(templates))
")
[ "$TMPL_COUNT" = "9" ] && info "回复模板 $TMPL_COUNT (匹配蓝图)" || warn "回复模板 $TMPL_COUNT (蓝图: 9)"

# === 5. QA ===
echo "[5/7] QA 测试"
QA_RESULT=$(python3 /root/老王3.0/scripts/qa_runner.py 2>&1 | tail -1)
echo "  $QA_RESULT"
echo "$QA_RESULT" | grep -q "FAIL: 0" && info "QA 全部通过" || error "QA 有失败项"

# === 6. 磁盘/内存 ===
echo "[6/7] 资源"
DISK=$(df / | tail -1 | awk '{print $5}' | sed 's/%//')
[ "$DISK" -lt 90 ] && info "磁盘使用率 ${DISK}% (<90%)" || error "磁盘使用率 ${DISK}% (>=90%)"
MEM=$(systemctl show laowang3-mcp.service --property=MemoryMax 2>/dev/null | cut -d= -f2)
[ "$MEM" = "524288000" ] && info "MemoryMax=500M 已配置" || warn "MemoryMax=$MEM (预期 524288000)"

# === 7. git 基线 ===
echo "[7/7] git 基线"
GIT_DIRTY=$(git -C /root/老王3.0 status --porcelain | wc -l)
[ "$GIT_DIRTY" -eq 0 ] && info "项目仓库干净" || warn "项目仓库有 $GIT_DIRTY 个未追踪/修改文件"
MCP_GIT_DIRTY=$(git -C /root/.openclaw/workspace/laowang3 status --porcelain src/ | wc -l)
[ "$MCP_GIT_DIRTY" -eq 0 ] && info "MCP 源码仓库干净" || warn "MCP 源码仓库有 $MCP_GIT_DIRTY 个修改"

echo ""
echo "=== 校验完成 ==="
exit $FAIL
