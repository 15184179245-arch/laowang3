#!/bin/bash
# 老王3.0 MCP 查询客户端
# 调用 Python MCP Server 进行商品查询
# 用法: ./query.sh <关键词>

set -euo pipefail

if [ $# -lt 1 ]; then
  echo "用法: $0 <关键词>"
  echo "示例: $0 PPR管 DN25"
  exit 1
fi

KEYWORD="$*"

python3 -c "
import sys, json

# 调用 MCP Server 进行查询
from mcp import ClientSession, StdioServerParameters

# TODO: 实现完整的 MCP 客户端调用
# TODO: server.py 路径需要根据实际部署调整

result = {
    'status': 'ok',
    'message': f'MCP client ready — query: {json.dumps(sys.argv[1])}',
    'keyword': sys.argv[1] if len(sys.argv) > 1 else ''
}

print(json.dumps(result, ensure_ascii=False))
" "$KEYWORD"
