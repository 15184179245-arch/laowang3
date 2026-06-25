# Expand Product Classification Coverage

## Goal
Reduce unclassified products from 1,516 to ~300 or fewer by adding comprehensive keyword mappings, then re-run.

## Analysis
Current script has 20 categories with ~280 keywords. The remaining 1,516 products fall into these uncovered patterns:

### Major missing clusters (estimated coverage):
1. **清洁/化工用品** (~120): 洁厕球, 洗衣粉, 餐洗净, 去污粉, 除锈剂, 清洁剂, 防冻液, 蚊香, 苍蝇药, 除草剂, 粘胶去除剂
2. **风扇/通风/取暖** (~100): 台扇, 落地扇, 壁扇, 牛角扇, 排气扇, 换气扇, 取暖器, 暖风机, 浴霸
3. **焊接扩容** (~80): 焊炬, 割炬, 焊嘴, 割嘴, 磁咀, 减压器, 焊机, 焊帽, 钨极, 氩气, 二氧化碳
4. **手动工具扩容** (~70): 铲, 锨, 镐, 刨, 刀(美工刀/电工刀/砌墙刀/刮刀), 抹子, 腻刀, 油灰刀, 三角架, 梯子, 脚手架
5. **泵类** (~60): 水泵, 自吸泵, 潜水泵, 抽油泵, 油泵, 增压泵, 循环泵
6. **起重/搬运** (~50): 吊环, 吊钩, 吊装带, 紧线器, 拉紧器, 手拉葫芦, 千斤顶, 叉车, 搬运车, 手推车, 平板车
7. **包装/土杂** (~80): 打包带, 打包绳, 缠绕膜, 保鲜膜, 自封袋, 密封袋, 编织袋, 蛇皮袋, 彩条布, 篷布, 防雨布
8. **安全警示** (~40): 警戒带, 隔离柱, 三角旗, 彩旗, 反光, 雪糕筒, 路锥
9. **仪器仪表扩容** (~40): 水平仪, 激光, 测温, 测距, 流量计, 电度表, 水表, 煤气表, 称, 电子秤, 台秤
10. **网络/弱电** (~50): 水晶头, 网线, 电话线, 视频线, 监控, 门铃, 电锁, 模块, 面板
11. **射钉/紧固扩容** (~30): 射钉, 射钉弹, 码钉, 纹钉, 钢钉, 水泥钉, 排钉
12. **保温/密封** (~30): 保温棉, 保温管, 密封条, 泡沫, 橡塑, 生料带, 聚四氟
13. **劳保扩容** (~60): 眼镜, 围裙, 马甲, 棉纱, 毛巾, 帽子, 雨衣, 雨鞋, 手套, 口罩
14. **水暖/卫浴** (~40): 存水弯, 地漏, 马桶, 水龙头, 淋浴, 花洒, 下水, 排水
15. **办公扩容** (~100): 复印纸, 打印纸, 凭证纸, 会计, 档案盒, 文件夹, 文件盘, 资料册, 色带, 硒鼓, 墨盒, 标价机, 考勤机, 点钞机, 印台, 印泥, 原子印, 胶装本, 便利贴, 写字板, 封箱器
16. **其他** (~556): 各类品牌名开头产品(得力/荣事/飞雕/禄来等), 尺寸/规格名, 混合品类

## Plan

### Step 1: Expand keyword dictionary in classify_products.py
Add 200+ new keywords covering the clusters above. Key additions:

```python
# Add to existing categories or create new ones:
CATEGORY_KEYWORDS = {
    # ... existing 20 categories ...
    
    # New: 清洁化工 (split from 化工 to cover more)
    "清洁化工": [...],
    
    # New: 通风/取暖
    "通风取暖": [...],
    
    # New: 泵类/流体
    "泵类流体": [...],
    
    # New: 起重搬运
    "起重搬运": [...],
    
    # New: 包装材料
    "包装材料": [...],
    
    # New: 安全交通
    "安全交通": [...],
    
    # New: 网络通讯
    "网络通讯": [...],
    
    # New: 水暖卫浴
    "水暖卫浴": [...],
    
    # Expanded: 焊接补充
    # Expanded: 手动工具补充
    # Expanded: 仪器仪表补充
    # Expanded: 办公补充
    # Expanded: 劳保补充
    # Expanded: 照明补充
    # Expanded: 电动工具补充(泵类)
}
```

### Step 2: Run classification
```bash
python3 /root/.openclaw/workspace/laowang3/scripts/classify_products.py
```

### Step 3: Verify & iterate
- Check remaining products for patterns
- Add more keywords if >300 remain
- Final check: search_products still works correctly

## Success Criteria
- [ ] Remaining unclassified < 300 (from 1516)
- [ ] No false positives visible in spot-check
- [ ] search_products MCP tool still returns correct results

## Key Design Decision
**Keyword matching only** (no AI/LLM involved) — fast, deterministic, zero cost. Products with brand-name-only names (e.g. "得力9592考试套装") are matched by product-type keywords ("考试套装" → 办公用品). True unclassifiable products (e.g. "订单费", "空格包") can be tagged as "其他" category if needed.
