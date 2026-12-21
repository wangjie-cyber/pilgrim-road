# 朝圣者之路 · 赛博朝圣 3D

> 从你所在的城市出发，走过几千公里的沉默，去世界的中心，看一眼那座从未被登顶的山。

一个**单文件、离线、可玩的 3D 朝圣游戏**：在《朝圣者之路 · 赛博朝圣》原版的基础上，用 Blender 4.2 LTS 程序化建模了 35 件低模 GLB，并接入一个与游戏状态实时同步的 3D 实景引擎（昼夜、天象、地貌、坐骑、同行者、路边 NPC），同时提供 Android APK 与 PWA 两种手机形态。

- 电脑版：一个 HTML 文件，双击即玩，无需联网、无需安装
- 手机版：Android 安装包（7.3 MB，完全离线）；iPhone 用 Safari「添加到主屏幕」当 App 玩
- 全部 3D 模型由 Python 脚本在 Blender 里建模、倒角、配色、导出，GLB 源文件在 `blender/glb/`，MIT 可二创

---

## 立即开始

| 平台 | 怎么玩 |
| --- | --- |
| 电脑（离线） | 下载 [`朝圣者之路-3D工坊/朝圣者之路-3D工坊.html`](朝圣者之路-3D工坊/朝圣者之路-3D工坊.html)，双击用 Chrome / Edge 打开 |
| 电脑 / 手机（在线） | 打开 `https://wangjie-cyber.github.io/pilgrim-road/` （GitHub Pages，同一份 PWA；手机用 Safari / Chrome 打开后可「添加到主屏幕」离线玩） |
| Android | 下载 [`朝圣者之路-APP/朝圣者之路.apk`](朝圣者之路-APP/朝圣者之路.apk)，传到手机安装（允许未知来源） |
| iPhone | Safari 打开上面的 GitHub Pages 链接 → 点左下角「⬇ 添加到主屏幕」→ 按提示操作（iOS 不允许侧载未签名安装包，PWA 是唯一免签名路径） |

详细安装步骤见 [`朝圣者之路-APP/安装说明.txt`](朝圣者之路-APP/安装说明.txt)。

---

## 画面

| 清晨的公路与经幡 | 赛博僧侣 · 电影化对白 |
| --- | --- |
| ![清晨的公路](docs/screenshots/scene-dawn.jpg) | ![赛博僧侣](docs/screenshots/npc-monk.jpg) |
| **同行者会说话** | **转经的老阿妈** |
| ![同行者](docs/screenshots/followers.jpg) | ![老阿妈](docs/screenshots/npc-oldwoman.jpg) |
| **今日路书** | **3D 实景明信片（带同行名单）** |
| ![今日路书](docs/screenshots/daily-book.jpg) | ![明信片](docs/screenshots/postcard.jpg) |
| **模型工坊 · 35 件可旋转查看** | **手机端（390×844）** |
| ![模型工坊](docs/screenshots/model-workshop.jpg) | ![手机端](docs/screenshots/mobile.jpg) |

---

## 玩法

从 436 座城市里选一座出发，目标是冈仁波齐。走路、骑马、骑牦牛、自行车、牛车、三轮车、拖拉机——六种坐骑六种速度与六种坐姿。一路有天气、地貌、昼夜、路人、同行者、每日路书与赛博转经。

| 操作 | 键 / 入口 |
| --- | --- |
| 暂停 / 继续 | `Space` |
| 速度 1× / 2× / 4× / 8× | `1` `2` `4` `8` |
| 切换视角（3D：跟随 / 电影 / 近景） | `V` |
| 切换 3D 实景 / 2D 绘卷 | `G` 或右上角「3D」按钮 |
| 闪避 | `D` |
| 行囊 / 坐骑 / 图鉴 / 日记 / 明信片 | `B` `M` `C` `J` `P` |
| 赛博转经 | HUD「经」按钮，或直接点路边的转经筒 |
| 今日路书 | 3D 控制条「路书」按钮（实时显示 `路书 2/4`） |
| 同行者 | 3D 控制条「同行 N」按钮：看同行的人、每天各聊一句 |
| 模型工坊 | 工坊入口，或 URL 加 `?debug=1` 后调用 `__pilgrim.AtlasUI`（调试用） |

### 1. 3D 朝圣实景（`src/atlas3d.js`）

- 与游戏状态实时同步：里程、时刻（日出 / 白天 / 黄昏 / 夜晚）、12 种天象、10 种地貌、坐骑、同行者、工具车、大本营、城市地标、终点神山、路边 NPC
- 世界以 200 单位为周期循环滚动，零运行时建模；树木 / 岩石 / 中线 / 路缘石用 `InstancedMesh`；太阳 / 月亮方向光 + 阴影贴图 + 半球光 + 提灯点光源
- 三套镜头（跟随 / 电影 / 近景），支持拖动旋转、滚轮缩放、双击复位；遇到 NPC 时镜头平滑推到双人近景
- 冈仁波齐随进度在天际线上逐渐变大变清晰
- 零依赖 GLB 加载器（`src/atlas_glb.js`，约 150 行，支持节点树 / 多材质 / 自发光 / 双面），不依赖 GLTFLoader
- WebGL 不可用时自动回退到 2.5D 绘卷（2D 模式下 NPC 对白同样可用）

### 2. 路边 NPC：建模 + 交谈 + 选择

- 14 位路人各有独立 GLB 模型、对白、2 个选择分支与结果文案，按里程随机相遇
- 电影化对白：底部对白层逐字打出，顶部 HUD 让位；「听他说下去 ▸」追加一段只有多聊一句才听得到的话
- 布施给其中 8 位（磕长头的老人 / 老阿妈 / 骑行的学生 / 赛博僧侣 / 朝圣的一家人 / 还愿的男人 / 乡小的老师 / 送药的骑手），他们会**加入同行**

### 3. 同行者 2.0

- 3D 场景中最多 5 位同行者跟在朝圣者身后两侧随行，图鉴亮起「同行中」徽章；每多一位同行者，之后每次福报 +1（最多 +3）
- 路上每隔十几秒会有一位同行者冒出一句自己的台词（琥珀色气泡，并记入「同行手记」）
- 同行面板：看每位同行者替你做的事、最近说的话；每位每天可「聊一句」（福报 +3 起）

### 4. 每日路书与连续朝圣

- 每天 4 件小事：走满 60 公里 / 与 1 位路人交谈 / 转经 9 圈 / 布施 1 次，每天 0 点刷新
- 全部完成领福报 +30、布施值 +15；连续完成天数累计，每满 3 天额外 +10 福报（封顶 +30）
- 一键复制今日路书文案

### 5. 模型工坊与分享

- 35 件模型可 3D 旋转查看、自动旋转、线框、复位；显示三角面 / 体积 / Blender 版本；可「下载 GLB」或「放进 3D 实景」
- 赛博转经（108 圈「功德圆满」）、家乡远征榜（436 城排名）、3D 实景明信片（1080×1350，带同行名单）、今日路签
- 存档备份 / 导入：`PILGRIM1.` 开头的存档码，可跨设备搬运进度

### 6. 手机端（`src/app_mobile.js`、`src/app.css`、`app/`）

- Capacitor 8 原生外壳：启动图、自适应图标、深色状态栏、竖屏锁定、返回键逐级退出、切后台自动暂停并存档、轻震动反馈
- 安全区适配、≤480px 控制条自动换行、自适应渲染分辨率（帧时间高时自动降 pixelRatio）
- PWA：Service Worker 预缓存核心资源，断网刷新仍能启动并恢复存档；iOS 提供「添加到主屏幕」图文引导与 8 张 iPhone 开屏图

---

## 模型清单（35 件 · 24,660 三角面 · 约 1.0 MB）

| 分组 | 模型 |
| --- | --- |
| 人物 | 朝圣者、同行者（腿 / 手臂 / 法杖独立枢轴，六种坐姿） |
| 坐骑 | 马、牦牛、自行车、牛车、三轮车、拖拉机 |
| 营地 | 大本营、工具车、灯柱 |
| 圣物 | 转经筒、玛尼堆、里程碑 |
| 路边 | 松树、岩石 |
| 地标 | 布达拉宫、城楼、宣礼塔、灯塔 |
| 神山 | 冈仁波齐 |
| 路人 | 磕长头的老人、盲人琴师、瘸腿的流浪狗、转经的老阿妈、骑行的学生、高反的游客、赛博僧侣、卖手串的孩子、守路人、朝圣的一家人、等金山的摄影师、还愿的男人、乡小的老师、送药的骑手 |

所有模型的建模代码在 `blender/build_models.py`（`m_npc_*` 为 14 位路人），导出的 GLB 在 `blender/glb/`，`blender/glb/_stats.json` 记录每个模型的三角面与体积。

---

## 目录结构

```
├─ 朝圣者之路-3D工坊/          电脑版发布目录
│  ├─ 朝圣者之路-3D工坊.html   单文件游戏（约 3.8 MB，双击即玩）
│  ├─ README.md                3D 工坊版说明（模型 / 实景 / NPC / 路书 / 修复记录）
│  ├─ 使用说明.txt
│  └─ blender/                 建模脚本与 GLB（与根目录 blender/ 同步）
├─ 朝圣者之路-APP/             手机版发布目录
│  ├─ 朝圣者之路.apk           Android 安装包（release 签名）
│  ├─ 朝圣者之路-PWA.zip       PWA 站点整包
│  ├─ 安装说明.txt / README-APP.md
├─ docs/                       GitHub Pages 站点（PWA：index.html、manifest、sw.js、icons、splash、screenshots）
├─ src/                        源码
│  ├─ shell_head.html          原页面 + 内嵌 Three.js r160
│  ├─ bundle.js                原游戏逻辑（+ 调试导出、同行者 / 路书存档字段）
│  ├─ atlas.css                新增界面样式
│  ├─ atlas_models.js          35 件 GLB 的 base64 数据（生成物）
│  ├─ atlas_glb.js             极简 GLB 加载器
│  ├─ atlas3d.js               3D 朝圣实景
│  ├─ atlas_ui.js              工坊 / 转经 / 远征榜 / 明信片 / 路签 / NPC 对白 / 同行 / 路书
│  ├─ app.css / app_mobile.js  App / PWA 胶水（安全区、触控、SW 注册、Capacitor 插件）
│  └─ sw.js                    Service Worker 模板
├─ blender/                    Blender 4.2 建模脚本与导出的 GLB
├─ app/                        Capacitor 工程（package.json、capacitor.config.json、android/、icon/splash 模板、ios-splash/）
├─ build.py                    桌面单文件构建 → dist/朝圣者之路-3D模型工坊.html
├─ build_app.py                App/PWA 构建 → app/www（Capacitor）+ app/pwa（PWA 发布目录）
├─ dist/                       桌面构建产物
└─ LICENSE                     MIT
```

---

## 重新构建

```bash
# 0) 3D 模型（可选，需要 Blender 4.2 LTS）
blender -b -P blender/build_models.py -- npc_monk   # 只重建某个模型；省略 id 重建全部 35 件
python blender/gen_models.py                        # GLB → src/atlas_models.js

# 1) 电脑单文件版
python build.py                                     # → dist/朝圣者之路-3D模型工坊.html

# 2) App / PWA web 资源
python build_app.py                                 # → app/www/（Capacitor webDir）+ app/pwa/（含 iPhone 开屏图）

# 3) Android 出包（需要 JDK 21 + Android SDK platform 36 / build-tools 36.0.0）
cd app && npm install && npx cap sync android
cd android && ./gradlew assembleRelease             # → app/build/outputs/apk/release/app-release.apk
```

- 签名参数放在 `app/keystore.properties`（已 gitignore，不入库），格式：

  ```properties
  storeFile=../../pilgrim-release.jks
  storePassword=你的口令
  keyAlias=pilgrim
  keyPassword=你的口令
  ```

  没有该文件时 release 包不签名，可自行用 `keytool` 生成 keystore 后填入。**升级版本必须用同一 keystore 签名**，否则不能覆盖安装。
- 图标与开屏图由 `app/icon.html`、`app/splash.html` 渲染，`app/ios-splash/` 为 8 张 iPhone 开屏图。
- 发布 PWA：把 `app/pwa/` 的全部文件放到 `docs/`（或任意 HTTPS 静态托管）即可。

---

## 许可与致谢

- 原游戏《朝圣者之路 · 赛博朝圣》MIT © 2026 wangjie-cyber
- 本仓库新增的 3D 模型、3D 实景、界面、手机外壳同样以 [MIT](LICENSE) 发布，模型可自由商用、二创

> 山没有顶峰，只有归途。
