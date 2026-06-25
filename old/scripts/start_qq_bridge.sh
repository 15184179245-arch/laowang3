#!/bin/bash
# QQ Bridge 启动脚本
# 用法: ./start_qq_bridge.sh [tmux|systemd|foreground]

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
BRIDGE_SCRIPT="$SCRIPT_DIR/qq_bridge.py"
SERVICE_FILE="$SCRIPT_DIR/qq_bridge.service"
LOG_DIR="$PROJECT_DIR/logs"

# 确保日志目录存在
mkdir -p "$LOG_DIR"

# 环境变量
export QQ_APP_ID="1904391774"
export QQ_APP_SECRET="MF93yuromlkkklnqtx27DKRZir1CNZmz"
export OPENCODE_BASE="http://127.0.0.1:3080"
export OPENCODE_SERVER_PASSWORD="B6LtrW52XYwyGZuetiBw"
export OPENCODE_SERVER_USERNAME="opencode"
export OPENCODE_PROJECT_DIR="/root/老王3.0"
export no_proxy="127.0.0.1"
export NO_PROXY="127.0.0.1"

case "${1:-tmux}" in
    tmux)
        echo "在tmux会话中启动QQ Bridge..."
        # 检查是否已有会话
        if tmux has-session -t qq-bridge 2>/dev/null; then
            echo "tmux会话 'qq-bridge' 已存在"
            echo "使用 'tmux attach -t qq-bridge' 查看"
            exit 0
        fi
        tmux new-session -d -s qq-bridge "cd $PROJECT_DIR && python3 $BRIDGE_SCRIPT 2>&1 | tee -a $LOG_DIR/qq_bridge_tmux.log"
        echo "tmux会话 'qq-bridge' 已创建"
        echo "使用 'tmux attach -t qq-bridge' 查看日志"
        echo "使用 'tmux kill-session -t qq-bridge' 停止"
        ;;
    systemd)
        echo "安装systemd服务..."
        sudo cp "$SERVICE_FILE" /etc/systemd/system/qq-bridge.service
        sudo systemctl daemon-reload
        sudo systemctl enable qq-bridge
        sudo systemctl start qq-bridge
        echo "服务已启动"
        echo "使用 'sudo systemctl status qq-bridge' 查看状态"
        echo "使用 'sudo journalctl -u qq-bridge -f' 查看日志"
        ;;
    foreground)
        echo "前台启动QQ Bridge (Ctrl+C停止)..."
        cd "$PROJECT_DIR"
        python3 "$BRIDGE_SCRIPT"
        ;;
    stop)
        echo "停止QQ Bridge..."
        # 停止tmux会话
        tmux kill-session -t qq-bridge 2>/dev/null && echo "tmux会话已停止" || true
        # 停止systemd服务
        sudo systemctl stop qq-bridge 2>/dev/null && echo "systemd服务已停止" || true
        ;;
    status)
        echo "=== QQ Bridge 状态 ==="
        if tmux has-session -t qq-bridge 2>/dev/null; then
            echo "tmux会话: 运行中"
        else
            echo "tmux会话: 未运行"
        fi
        if systemctl is-active qq-bridge 2>/dev/null; then
            echo "systemd服务: 运行中"
        else
            echo "systemd服务: 未运行"
        fi
        echo ""
        echo "最近日志 (最后10行):"
        tail -n 10 "$LOG_DIR/qq_bridge.log" 2>/dev/null || echo "无日志文件"
        ;;
    *)
        echo "用法: $0 [tmux|systemd|foreground|stop|status]"
        echo ""
        echo "  tmux        - 在tmux会话中后台运行 (默认)"
        echo "  systemd     - 安装并启动systemd服务"
        echo "  foreground  - 前台运行"
        echo "  stop        - 停止所有实例"
        echo "  status      - 查看运行状态"
        exit 1
        ;;
esac
