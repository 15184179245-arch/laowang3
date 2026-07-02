# Plan: 配置 SakuraFrp 隧道解决 {{ loadingText }} 连接问题

## 背景
- 服务器在 RainYun（无公网 IP），靠 NAT 映射不稳定，连接会掉
- 用户已在 SakuraFrp 注册免费账号并创建 TCP 隧道（ID: 27947219）
- 通过 API 已获取到 frpc TOML 配置
- 服务器已有 frpc v0.60.0 二进制

## 步骤

### Step 1: 创建 frpc 配置文件
文件路径: `/root/老王3.0/frpc.toml`
内容（已从 API 获取）:
```toml
user = "s-02anmleo04ya57"
auth.token = "eo04fsn9dqckh43ymz8jzmkffx6yya57"
serverAddr = "frp-rib.com"
serverPort = 8088
transport.tls.enable = false

[[proxies]]
name = "sanxingwujin"
type = "tcp"
localIP = "127.0.0.1"
localPort = 18766
remotePort = 42981
```

### Step 2: 测试 frpc 连接
运行: `frpc -c /root/老王3.0/frpc.toml`
验证日志显示连接成功，隧道建立

### Step 3: 创建 systemd 服务
在 `/etc/systemd/system/sakurafrp.service` 配置自动启动和保活:
```ini
[Unit]
Description=SakuraFrp Tunnel
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/frpc -c /root/老王3.0/frpc.toml
Restart=always
RestartSec=5
User=root

[Install]
WantedBy=multi-user.target
```

### Step 4: 验证
- `systemctl start sakurafrp && systemctl enable sakurafrp`
- 从外部测试: `curl -v http://frp-rib.com:42981/app/index.html`
- 检查日志无报错

## 访问地址
隧道建立后，用户通过 `http://frp-rib.com:42981/app/index.html` 访问
