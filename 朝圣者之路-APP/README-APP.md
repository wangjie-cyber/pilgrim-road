# 朝圣者之路 · 手机 App 版（Android APK + PWA）

> 在线试玩：https://wangjie-cyber.github.io/pilgrim-road/ · 源码仓库：https://github.com/wangjie-cyber/pilgrim-road

把原来的单文件网页游戏《朝圣者之路 · 3D 模型工坊》原封不动地装进手机：

- **Android APK**：Capacitor 8 原生外壳 + 系统 WebView，带启动图、应用图标、震动反馈、返回键处理、后台自动暂停、竖屏锁定，**完全离线**。
- **PWA**：同一份游戏 + `manifest.webmanifest` + Service Worker，可安装到桌面、离线可玩，适合 iPhone 与不想装 APK 的人。

| 文件 | 说明 |
| --- | --- |
| `朝圣者之路.apk` | 安卓安装包（7.3 MB，release 签名，minSdk 24 / targetSdk 36） |
| `朝圣者之路-PWA.zip` | PWA 站点整包（7.1 MB，含 8 张 iPhone 开屏图；解压拖到 Netlify Drop / Cloudflare Pages 即得 HTTPS 地址） |
| `pwa/` | 同上的散文件目录，含 `本地预览.bat`、`serve.py` |
| `安装说明.txt` | 手机安装 / 添加到桌面 / 操作 / 常见问题 |
| `签名/pilgrim-release.jks` | 本次 release 签名密钥（升级覆盖安装必须用同一把；仅保存在本机，不随公开仓库发布） |

APK SHA-256：`ce775d144992701dbee7e062533f67b128dcb18199bb6156cc8e96d5a34f4ac8`

> **iPhone 说明**：iOS 不允许侧载未签名安装包，IPA 必须在 macOS + Xcode 上签名（免费个人团队 7 天有效，或 99 美元/年 TestFlight/App Store）。本机为 Windows，无法产出 iOS 安装包，因此 iPhone 走 PWA：Safari 打开 HTTPS 地址 → 分享 →「添加到主屏幕」，得到桌面图标 + 全屏无地址栏 + 离线可玩 + 开屏图；页面内还提供「⬇ 添加到主屏幕」按钮与图文引导。

---

## 一、手机端做了什么

### 1. 原生外壳（Capacitor 8.7.1 + 插件）

| 能力 | 实现 |
| --- | --- |
| 应用名 / 包名 | `朝圣者之路` / `com.pilgrim.cyber`，版本 1.0 (1) |
| 启动画面 | 竖屏 / 横屏 5 档密度 `splash.png`（深空 + 山字印章 + 标题 + 「山没有顶峰，只有归途。」），主题色 `#05060c` |
| 应用图标 | 自适应图标（前景 = 蒙版安全区图标，背景 `#05060c`）+ 5 档密度 legacy / round 图标 + PWA 192/512/maskable/apple-touch/favicon |
| 状态栏 | `@capacitor/status-bar`：深色背景、浅色图标、不覆盖 WebView |
| 返回键 | `@capacitor/app`：关弹窗 → 关帮助 → 关抽屉 → 暂停行走 → 退出 App |
| 后台暂停 | `appStateChange` + `visibilitychange`：切后台自动暂停并 `save()`，避免后台空跑与电量浪费 |
| 震动 | `@capacitor/haptics`：对白选项、领取奖励、控制条、聊天等主操作轻震（LIGHT） |
| 方向 | 竖屏锁定（`android:screenOrientation="portrait"`），与 390×844 的移动端布局一致 |

### 1.5 iPhone / PWA 专属（`src/app_mobile.js` + `src/atlas_ui.js` + `src/app.css`）

- **iOS 安装引导**：iOS Safari（非 standalone）检测到后，左下角按钮变为「⬇ 添加到主屏幕」，点击打开三步图文引导（分享 → 添加到主屏幕 → 添加）；`navigator.standalone` / `display-mode: standalone` 下自动隐藏；iOS 上永远不走 `beforeinstallprompt`（Chrome iOS 同样不支持）。
- **iPhone 开屏图**：`app/ios-splash/` 生成 8 张常见 iPhone 尺寸（750×1334、828×1792、1170×2532、1179×2556、1206×2622、1284×2778、1290×2796、1320×2868），构建时写入 `apple-touch-startup-image` 媒体查询并放进 `app/pwa/splash/`（不进 Android 包，APK 保持 7.6 MB）。
- **存档备份 / 导入**（全平台可用，iPhone 尤其需要）：「帖（明信片）」抽屉 →「存档备份 / 导入」。导出为 `PILGRIM1.` + Base64(UTF-8 JSON，日志截到最近 30 条，约 2.5 KB 文本)；导入时先校验、二次点击确认覆盖、写入 `localStorage` 后锁定自动保存并刷新；可跨设备搬运（iPhone ↔ 安卓 APK ↔ 电脑）。

### 2. 移动端适配（`src/app.css` + `src/app_mobile.js`，只注入 App/PWA 构建，桌面单文件版不受影响）

- **安全区**：`#atlas3dBar`、`#followBubble` 的 `bottom` 加上 `env(safe-area-inset-bottom)`，刘海屏 / 手势条不遮挡；≤480px 控制条自动换行居中。
- **触控**：`touch-action: manipulation`、禁用长按菜单与 iOS 双指缩放、按钮点击无高亮闪烁、禁止文本误选（输入框除外）。
- **自适应分辨率**：每 45 帧统计平均帧时间，>42ms 连续两次就把 `renderer.setPixelRatio` 降 0.25（最低 0.72），<24ms 再逐步升回（上限 1.5），中低端机也能稳住帧率。
- **PWA 安装按钮**：监听 `beforeinstallprompt`，在控制区左下方出现「⬇ 安装到桌面」，点击即拉起系统安装；`appinstalled` 后 toast 提示。

### 3. PWA（`src/sw.js` + `manifest.webmanifest`）

- `display: standalone`、`theme_color/background_color #05060c`、竖屏、`start_url ./index.html`；
- Service Worker：预缓存 8 个核心资源（index.html、manifest、4 个图标等）；导航请求 **网络优先、离线回退缓存**（联网时自动拿到新版本）；其余同源资源缓存优先并后台刷新；缓存名带构建版本号，旧版本自动清理；
- 离线验证：首次加载后断网刷新，游戏仍能启动并恢复存档。

---

## 二、工程结构（工作区根目录）

```
src/
  app.css            App/PWA 专属样式（安全区、触控、安装按钮）
  app_mobile.js      App/PWA 胶水（SW 注册、Capacitor 插件、返回键、后台暂停、震动、自适应分辨率、安装提示）
  sw.js              Service Worker 模板（构建时写入版本号）
build.py             桌面单文件版构建 → dist/朝圣者之路-3D模型工坊.html
build_app.py         App 版构建 → app/www/（Capacitor webDir）+ app/pwa/（PWA 发布目录，含 iPhone 开屏图与 apple-touch-startup-image）
app/
  package.json       Capacitor 8.7.1 + @capacitor/{app,haptics,splash-screen,status-bar}
  capacitor.config.json
  icon.html / splash.html   图标与启动图的 SVG 模板
  www/               webDir（Capacitor 用）：index.html、manifest.webmanifest、sw.js、icons/
  pwa/               PWA 发布目录（build_app.py 生成）：www + splash/（iPhone 开屏图）
  ios-splash/        8 张 iPhone 开屏图（puppeteer 由 splash.html 渲染）
  serve.py           本地静态服务器（PWA 测试用，正确 MIME + no-cache）
  pilgrim-release.jks  release 签名密钥（不随公开仓库发布；本机签名参数在 app/keystore.properties，已 gitignore）
  android/           Capacitor 生成的 Android 工程（已改图标、启动图、主题色、竖屏）
朝圣者之路-APP/      交付目录（APK、PWA 包、签名、说明）
```

## 三、重新构建

```bash
# 1) 桌面单文件版（可选）
python build.py

# 2) App 版 web 资源（单文件 + PWA meta + 胶水）
python build_app.py

# 3) 同步进 Android 工程
cd app && npx cap sync android

# 4) 出包（需要 JDK 21 + Android SDK platform 36 / build-tools 36.0.0）
cd android
set JAVA_HOME=C:\Users\fred\abuild\jdk21
set ANDROID_HOME=C:\Users\fred\abuild\sdk
gradlew.bat assembleRelease      # → app/build/outputs/apk/release/app-release.apk
gradlew.bat assembleDebug        # → app/build/outputs/apk/debug/app-debug.apk
```

本机工具链：`C:\Users\fred\abuild\jdk21`（Corretto 21.0.13.1）、`C:\Users\fred\abuild\sdk`（platform-tools、platforms;android-36、build-tools;35/36）。放在无空格路径是因为 AGP 的 `JdkImageTransform` 在 `JAVA_HOME` 含空格时会启动 `javac` 失败。Gradle 8.14.3 发行包已缓存在 `~/.gradle/wrapper/dists/`（从腾讯镜像获取，官方地址走 GitHub 太慢）。

签名：`android/app/build.gradle` 的 `signingConfigs.release` 从 `app/keystore.properties`（git-ignored）读取 keystore 路径与口令；没有该文件时 release 包不签名，可自行生成 keystore 后填入。**升级版本必须用同一 keystore 签名**，否则不能覆盖安装（只能卸载重装，会清空存档）。

## 四、验证记录

| 项 | 结果 |
| --- | --- |
| APK 签名 | `apksigner verify` 通过（APK Signature Scheme v2），证书 `CN=Pilgrim Road, O=Pilgrim, C=CN` |
| APK 元数据 | `aapt2 dump badging`：package `com.pilgrim.cyber` 1.0(1)，label `朝圣者之路`，launchable `com.pilgrim.cyber.MainActivity`，targetSdk 36，权限仅 INTERNET + VIBRATE |
| APK 内资源 | `assets/public/index.html` 3,927,528 字节，含 App 胶水、PWA meta、全部 35 件 GLB（`npc_courier` 在列）；`assets/public/icons/*` 齐全；`assets/capacitor.config.json` 与 `capacitor.plugins.json`（app / haptics / splash-screen / status-bar）正确 |
| PWA 功能 | 本地 `http://127.0.0.1` 实测：manifest 可读（名称、standalone、3 图标、主题色）；Service Worker 注册并接管页面；缓存 8 项；断网刷新仍能加载并恢复存档 |
| 移动端运行 | 390×844 触屏仿真：3D 实景开启、控制条两行居中（195×58，底 658）、路书 chip、安装按钮、对白/路书面板正常，0 页面报错 |
| 存档备份 / 导入 | 导出 2,541 字符的 `PILGRIM1.…` 码；把状态改乱（km 50 / 福报 1 / 无同行）后导入：错码提示「读不出来」，正确码二次确认后刷新，恢复为 km 1234.5 / 第 42 天 / 福报 777 / 同行 2 人，无弹窗残留；连跑两次稳定 |
| iPhone 仿真（UA + 390×844） | 左下角出现「⬇ 添加到主屏幕」，点击弹出三步引导（标题「像 App 一样打开」），关闭后无弹窗残留；模拟 `navigator.standalone=true` 时按钮不出现；0 报错 |
| 未覆盖 | 本机无 Android 模拟器（未启用 Hyper-V / WHPX），APK 未在真机或模拟器上实际启动；APK 内运行的是与 PWA 测试完全相同的 `index.html`，原生外壳逻辑（返回键、震动、状态栏、启动图）按 Capacitor 8 官方模板与插件实现，如真机有异常可按上面命令重出包 |

## 五、许可

原游戏 MIT © 2026 wangjie-cyber；本版新增的模型、3D 实景、界面与 App 外壳同样以 MIT 发布。

> 山没有顶峰，只有归途。
