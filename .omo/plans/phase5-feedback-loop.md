# Phase 5: Cron反馈闭环 + Docker Build

## 任务1：Cron反馈闭环（最短路径改进）
三路cron从"只观察不行动"升级为监控-分析-行动闭环。

### 1.1 healthcheck.sh 自动修复能力
- 磁盘>90% → 自动清理dangling docker images + pip cache + npm cache
- MCP Server挂了 → 自动`systemctl restart laowang-mcp`（已有）
- QQ Bot进程<3 → 发告警到告警日志

### 1.2 optimize.sh 自动清理能力  
- Docker失败容器 → 自动`docker container prune -f`
- Dangling images → 自动`docker image prune -f`
- 错误日志>1000行 → 自动截断保留最后200行

### 1.3 review.sh 偏差检测
- 产品数对比基准5196 → 偏差>10%发告警
- 记忆数突增>100 → 发告警

## 任务2：Docker Build（预下载模型方案）
- Dockerfile加`FASTEMBED_CACHE_PATH=/app/models`
- COPY本地已缓存的91MB模型
- 测试build + 测试health_check

## 验收标准
- [ ] healthcheck磁盘>90%时自动清理
- [ ] optimize自动清理dangling images
- [ ] Docker build成功
- [ ] Docker容器内health_check通过
