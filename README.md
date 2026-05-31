# VTL Sensor System

STM32F103VE 通过 ESP8266 将 ADC 电压数据推送到手机，手机 App 实时显示电压、控制阈值、超阈值时振动提示。

---

## 系统架构

```
┌──────────────────────────────────────────────────────────┐
│                    ESP8266 AP热点                         │
│              SSID: STM32_Sensor  PWD: 12345678           │
│                  网段: 192.168.4.0/24                     │
│  ESP8266 (192.168.4.1) ←UART AT命令→ STM32F103VE        │
│                           ↕ TCP:8080                      │
│                   手机 (192.168.4.2)                      │
└──────────────────────────────────────────────────────────┘

每秒一次通信（短连接）：
  STM32  →  POST /sensor  {"v":2.456,"led":1}   →  手机
  手机   →  HTTP 200      {"thr":1.650}          →  STM32
```

---

## 硬件清单

| 器件 | 型号 |
|------|------|
| 开发板 | 野火指南者 STM32F103VET6 |
| WiFi 模块 | ESP-01 (ESP8266) |
| 独立3.3V供电 | AMS1117-3.3 LDO |
| 信号源 | 电位器或任意 0~3.3V 信号 |

### 接线

```
STM32 PA2 (USART2_TX)  →  ESP-01 RX
STM32 PA3 (USART2_RX)  ←  ESP-01 TX
独立3.3V VCC            →  ESP-01 VCC、CH_PD
共地                    →  ESP-01 GND
信号源输出              →  STM32 PA0 (ADC1_IN0)
```

> ESP-01 峰值电流约 300 mA，必须独立 LDO 供电，不能用 STM32 板载 3.3V。

---

## 软件环境

### STM32 端
| 工具 | 要求 |
|------|------|
| STM32CubeMX | 任意版本 |
| Keil MDK / STM32CubeIDE | HAL 库工程 |

### 手机 App 端（Expo）
| 工具 | 要求 |
|------|------|
| Node.js | ≥ 18 |
| adb | 已安装（D:\program\adb\adb.exe） |
| Expo 账号 | 免费注册 https://expo.dev |
| 手机 | Android / 鸿蒙 4.x |

> **注意**：App 使用 `react-native-tcp-socket` 原生模块（手机做 TCP 服务端），**Expo Go 无法运行**，必须用 EAS 云端构建生成 APK。

---

## 快速开始

### 1. 准备 STM32 工程

```
1. 用 STM32CubeMX 按 STM32_Project/CUBEMX_CONFIG.md 配置外设
2. 生成 Keil/CubeIDE 工程
3. 将以下文件加入工程：
     Core/Inc/esp8266.h
     Core/Src/esp8266.c
4. 合并 Core/Src/main.c 到 CubeMX 生成的 main.c
5. 编译并通过 ST-Link 下载
```

### 2. 安装 App 依赖

```bash
# 在项目根目录执行
npm install

# 安装 EAS CLI（全局，只需一次）
npm install -g eas-cli
```

### 3. 构建 APK（EAS 云端，无需 Android Studio）

```bash
# 登录 Expo 账号（没有账号先去 https://expo.dev 免费注册）
eas login

# 初始化 EAS 配置（只需一次，会在项目中生成 eas.json）
eas build:configure

# 构建 Preview APK（约 5~15 分钟，在 EAS 服务器上编译）
eas build --platform android --profile preview
```

构建完成后，终端会显示 APK 下载链接，下载后：

```bash
# 手机开启 USB 调试，用数据线连电脑
adb install 你下载的文件名.apk
```

> 每次修改 JS 代码后重新运行 `eas build` 即可更新；修改次数不多时用这个流程最简单。

### 4. 使用流程

```
① 手机 WiFi 连接 "STM32_Sensor"（密码 12345678）
② 打开 App → 状态日志显示手机 IP（通常 192.168.4.2）
③ 点击"启动服务器" → 日志显示 "✓ TCP服务器启动，监听 0.0.0.0:8080"
④ STM32 上电 → ESP8266 热点建立后开始每秒推送数据
⑤ App 实时显示电压、LED 状态；超阈值时手机振动提示
⑥ 调整阈值后点击"应用"→ 下次 STM32 请求时自动下发
```

---

## 开发调试（热更新，可选）

如果需要频繁修改 JS 代码并实时看效果，可以改用 **Development Build**：

```bash
# 1. 安装 expo-dev-client
npm install expo-dev-client

# 2. 构建一次 Development APK（含调试客户端）
eas build --platform android --profile development

# 3. 安装到手机
adb install dev-apk文件名.apk

# 4. 此后每次改代码，只需启动开发服务器即可热更新
npx expo start
```

**网络冲突问题**：手机连 STM32_Sensor 热点时无法直接访问电脑的 Metro 服务器。
解决方法：通过 USB 做端口转发：

```bash
# 手机用 USB 连电脑，然后执行：
adb reverse tcp:8081 tcp:8081
npx expo start --localhost
# 在 App 开发菜单中选 "Reload" 即可
```

---

## 文件结构

```
VTLSensorSystemApp/
├── App.tsx                        # 根组件
├── app.json                       # Expo 配置
├── babel.config.js
├── tsconfig.json
├── package.json
├── src/
│   ├── components/
│   │   ├── ConnectionInfo.tsx     # WiFi / 服务器状态面板
│   │   ├── VoltageCard.tsx        # 电压显示 + LED 状态
│   │   ├── ThresholdControl.tsx   # 阈值输入 + 快捷按钮
│   │   └── StatusLog.tsx          # 终端风格滚动日志
│   └── services/
│       ├── TcpServer.ts           # TCP/HTTP 服务器（手机端）
│       └── AudioService.ts        # 振动提示
└── STM32_Project/
    ├── CUBEMX_CONFIG.md
    └── Core/
        ├── Inc/esp8266.h
        └── Src/
            ├── esp8266.c          # AT 命令驱动
            └── main.c             # ADC + LED + 主循环
```

---

## 常见问题

**Q: `eas build` 提示 "project not found"**
- 先运行 `eas build:configure`，确认 app.json 中有 `"slug"` 字段

**Q: APK 安装后 App 崩溃**
- 用 `adb logcat` 查看日志，通常是权限问题（需要在 app.json 中确认 `usesCleartextTraffic: true`）

**Q: App 显示 IP 为 `获取失败`**
- 手机还没连上 ESP8266 热点，先连 WiFi 再打开 App

**Q: STM32 一直发送失败**
- 确认 ESP-01 独立供电且 CH_PD 已接 3.3V
- 确认手机已连上 STM32_Sensor 并点击了"启动服务器"
- 用串口助手连 USART1（115200）查看 AT 命令调试输出

**Q: 阈值修改后 STM32 没反应**
- 阈值在下次 STM32 发起 HTTP 请求时（约 1 秒）下发，稍等即可
