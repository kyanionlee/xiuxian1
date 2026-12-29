# 剧情与画面交接

当前版本沿用问道篇 v1.6.3 的剧情和存档结构。游戏正文与界面分开维护。

| 内容 | 正文与规则 | 画面 |
| --- | --- | --- |
| 三章九段主线 | src/base/ver6.html 的 STORY、chooseStory | src/hd-story.js 的 chapters、speakers |
| 九条地方见闻与地域奇遇 | src/base/ver6.html 的 LOCAL_TALES、eventRows；部分模式的文案见 src/combat.js 的 encounterStoryV7 | src/hd-story.js 的 local-story、hs-event 对应分支 |
| 六位故人、委托 | src/base/ver6.html 的 TRAVELERS、npcAct | assets/npc-角色键.webp |
| 往事、短梦、心性和因果 | src/karma.js 的 K_ARCS、K_MEMORY、K_STORY | src/hd-story.js 的 memories、arc |
| 城镇委托 | src/hd-town.js 的 roads、interact、choose | 同文件 dialog 使用当前人物的像素图集 |

替换文案时可按章节、段落、人物、正文、选项和后续影响整理。章节和选项顺序参与旧存档判定。若将来增删分支或更换人物键，应同时核对因果映射与存档迁移。已有记录保留当时写入的文字。

运行 node src/build.cjs 构建。安装 Playwright 并准备 Chromium 后运行 node src/tests/hd-story.cjs 检查手机和桌面交互。可用 PLAYWRIGHT_EXECUTABLE_PATH 指定 Chrome。运行 node src/package-offline.cjs 生成离线包。
