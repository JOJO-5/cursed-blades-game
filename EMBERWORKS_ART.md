# 赤炉余烬：独立远征与专用素材

第二批新关之一。主菜单选择「赤炉余烬」，从安全的中部炉盘开局；可读取已有远征存档，通关回到独立远征结局，不改八图战役图谱。

- **喷口轮换**：北、东、南、西四个炉口每 18 秒轮换一处。亮虚线和朝内箭头持续 3 秒；亮实线扇区才会烧伤，喷完进入冷却。伤害和图形共用同一扇区参数，不把黑石底纹当危险提示。
- **冷却阀**：开局 30 秒后可挑战三名守卫，清敌掉一个稀有箱并打开薄荷色避热区，只免疫地图炉口喷火、不免疫敌攻击。使用原有关卡遭遇进度和继续机制。
- **炉心先驱**：4 分钟登场。鼓风扫掠是整段预警、细束扫过；余烬回潮是近身爆发后延迟外扩，保留安全口。

## 美术出处与处理

本批使用内置 ImageGen 生成两张新图，未使用第三方素材，也没有用旧首领改色替代。图 1 从 1254×1254 生成件收敛为 320×320 校色调色板纹理；图 2 为 1254×1254 透明四格图，按象限剪出 Alpha 轮廓，保留透明余边后缩至生产尺寸。没有把原始大图打进运行包。

| 游戏资产键 | 像素 | 出现场景 |
| --- | ---: | --- |
| tiles/emberworks_floor | 320 × 320 | 暗调锻铁与玄武岩，铺满场地 |
| props/emberworks_furnace | 156 × 180 | 四个实际炉口 |
| props/emberworks_valve | 95 × 148 | 冷却阀遭遇 |
| props/emberworks_rubble | 157 × 115 | 崩落铁管和岩屑障碍 |
| bosses/emberworks_guardian | 196 × 191 | 炉心先驱本体 |

生成提示原文：

> Use case stylized-concept. New asset for a 2D dark-fantasy pixel-art game, square seamless top-down orthographic foundry floor texture for 赤炉余烬: charcoal-brown basalt pavers and dark cast-iron plates, muted warm burnt sienna and gray, tiny old copper flecks and chipped stone edges. STRICT: no props, no lettering, no molten lava, no large cracks or bright lines (gameplay uses luminous sectors on top), no vignette, no perspective or visible vertical faces, whole frame even light, tile seamlessly on every edge. Chunky intentionally authored pixel texture, designed downsampled to 384px.

> Use case stylized-concept, game sprite atlas. 2 by 2 panels with EXACT equal square quadrants and generous transparent margin IN each, no touching edges or spill across quadrant; square total image. Each full isolated sprite, same strict slightly top-down action-RPG perspective, grounded object with no base plane and no cast shadow. TOP LEFT black iron octagonal furnace mouth with amber fire behind heavy grate, soot, rivets. TOP RIGHT brass water-cooled valve pedestal with aqua shutoff handle and two tiny green glints. BOTTOM LEFT pile of angular charcoal basalt debris and scorched pipe. BOTTOM RIGHT boss, full-body stout ancient forge golem with split cathedral pauldrons, incandescent central chest, asymmetrical anvil fist, no held weapon, feet complete. Crisp hand-pixelled Dark Souls-inspired indie sprite art, warm sienna and bronze highlights, no outline beyond the sprite, no UI, NO TEXT, no panels or gutters (only transparency), readable after being downscaled.
