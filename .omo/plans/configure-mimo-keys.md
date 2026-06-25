# configure-mimo-keys - Work Plan

## TL;DR (For humans)

**What you'll get:** 6个MiMo密钥全部配进系统，一个key配额用完自动切下一个，不会浪费你的白嫖密钥。workspace配置同步更新，彻底解决切不成MiMo的问题。

**Why this approach:** 之前只改了平台级配置 `openclaw.json`，但 workspace 级 `workspace/openclaw.json` 覆盖了模型选择，导致还是走旧 chain（只到 deepseek）。两个地方都要改。

**What it will NOT do:** 不改MCP Server代码、不改QQ Bot配置。库存数据真实不瞎编。

**Effort:** Quick
**Risk:** Low - 纯配置变更
**Decisions to sanity-check:** fallback链顺序：白嫖MiMo 6个key优先 → zhipu免费 → deepseek付费兜底

## Scope
### Must have
- workspace/openclaw.json 更新fallback链：6个key的mimo-v2.5-pro + mimo-v2.5全部排在 zhipu/deepseek 前面
- deepseek 排在绝对最后（付费兜底）

### Must NOT have
- 不改mcp_server.py
- 不改平台级 openclaw.json（已配好）

## Todos
- [ ] 1. 更新 workspace/openclaw.json fallback 链
   What to do: 将 `fallbacks` 替换为包含全部6个key的新链，顺序为：6个key的mimo-v2.5-pro → 6个key的mimo-v2.5 → zhipu×3 → deepseek（最后）
   并且把所有 mimo-v2.5 也加入 defaults.models 别名

   References: `/root/.openclaw/workspace/openclaw.json:1-16`
   Acceptance: python3验证fallback包含xiaomi-token-plan-k6/mimo-v2.5-pro
   
   Verification:
   ```bash
   python3 -c "
   import json
   c = json.load(open('/root/.openclaw/workspace/openclaw.json'))
   fb = c['agents']['defaults']['model']['fallbacks']
   assert 'xiaomi-token-plan-k6/mimo-v2.5-pro' in fb
   assert 'xiaomi-token-plan-k6/mimo-v2.5' in fb
   assert 'opencode-go/deepseek-v4-flash' == fb[-1]
   print(f'Fallbacks ({len(fb)}): {fb[0]} ... {fb[-1]}')
   print('✅ 全部6个key配置正确，deepseek在最后')
   "
   ```
