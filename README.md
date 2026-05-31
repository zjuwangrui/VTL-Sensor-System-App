# VTL Sensor System

STM32F103VE 通过 ESP8266 将 ADC 电压数据推送到手机，手机 App 实时显示电压、控制阈值、驱动提示音。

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

每秒一次通信：
  STM32  →  POST /sensor  {"v":2.456,"led":1}   →  手机
  手机   →  HTTP 200      {"thr":1.650}          →  STM32
```

通信是 **短连接**：STM32 每次 POST 后连接即关闭，下次再重新建立。

---

## 硬件清单

| 器件 | 型号 | 数量 |
|------|------|------|
| 开发板 | 野火指南者 STM32F103VET6 | 1 |
| WiFi 模块 | ESP-01 (ESP8266) | 1 |
| 3.3V LDO | AMS1117-3.3 或同类 | 1（ESP8266独立供电） |
| 电位器/信号源 | 任意，输出 0~3.3V | 1 |
| 杜邦线 | — | 若干 |

### 接线

```
STM32 PA2 (USART2_TX)  →  ESP-01 RX
STM32 PA3 (USART2_RX)  ←  ESP-01 TX
独立3.3V LDO VCC        →  ESP-01 VCC、CH_PD
共地                    →  ESP-01 GND

信号源/电位器输出        →  STM32 PA0 (ADC1_IN0)
```

> **注意**：ESP-01 峰值电流约 300 mA，必须用独立 LDO，不能直接接 STM32 板载 3.3V 引脚。

---

## 软件环境

### STM32 端
| 工具 | 要求 |
|------|------|
| STM32CubeMX | 任意版本 |
| Keil MDK / STM32CubeIDE | HAL 库工程 |
| ST-Link 驱动 | 配套开发板 |

CubeMX 详细配置见 [`STM32_Project/CUBEMX_CONFIG.md`](STM32_Project/CUBEMX_CONFIG.md)。

### 手机 App 端
| 工具 | 要求 |
|------|------|
| Node.js | ≥ 18 |
| JDK | 17（Android Studio 自带） |
| Android Studio | Hedgehog 或更新 |
| Android 手机 / 模拟器 | Android 8.0+ |

---

## 快速开始

### 1. 准备 STM32 工程

```
1. 打开 STM32CubeMX，按 CUBEMX_CONFIG.md 配置外设
2. 生成 Keil/CubeIDE 工程
3. 将以下文件加入工程：
     Core/Inc/esp8266.h
     Core/Src/esp8266.c
4. 将 Core/Src/main.c 中的代码合并进 CubeMX 生成的 main.c
5. 编译，通过 ST-Link 下载到开发板
```

### 2. 安装 App 依赖

```bash
# 在项目根目录执行
npm install
```

### 3. 运行 App（Android）

```bash
# 连接手机（USB调试模式）或启动 Android 模拟器，然后：
npx react-native run-android
```

### 4. 使用流程

```
① 手机连接 WiFi "STM32_Sensor"（密码 12345678）
② App 自动显示手机 IP（通常 192.168.4.2）
③ 点击"启动服务器"
④ 给 STM32 上电，ESP8266 建立热点后开始推送数据
⑤ App 实时显示电压值，调整阈值后下次 STM32 请求即生效
```

---

## 文件结构

```
VTL Sensor System App/
├── App.tsx                        # 根组件
├── package.json
├── src/
│   ├── components/
│   │   ├── ConnectionInfo.tsx     # WiFi / 服务器状态面板
│   │   ├── VoltageCard.tsx        # 电压显示 + LED 状态
│   │   ├── ThresholdControl.tsx   # 阈值输入 + 快捷按钮
│   │   └── StatusLog.tsx          # 终端风格滚动日志
│   └── services/
│       ├── TcpServer.ts           # TCP/HTTP 服务器逻辑
│       └── AudioService.ts        # 提示音 + 振动
└── STM32_Project/
    ├── CUBEMX_CONFIG.md           # CubeMX 配置说明
    └── Core/
        ├── Inc/esp8266.h
        └── Src/
            ├── esp8266.c          # AT 命令驱动
            └── main.c             # ADC + LED + 主循环
```

---

## 常见问题

**Q: STM32 一直发送失败（红灯快闪）**
- 确认 ESP-01 独立供电且 CH_PD 已接 3.3V
- 用串口助手连 USART1（115200）查看调试输出
- 确认手机已连上 STM32_Sensor 热点并启动了服务器

**Q: App 显示 IP 为 `--`**
- 手机还没连上 ESP8266 热点，先连 WiFi 再启动 App

**Q: 阈值修改后 STM32 没反应**
- 阈值在下次 STM32 发起 HTTP 请求时（约 1 秒）才下发，稍等即可

**Q: 提示音不响只振动**
- `beep.mp3` 未放置，见下方音频说明：
  - Android：复制到 `android/app/src/main/res/raw/beep.mp3`
  - iOS：在 Xcode 中 Add Files 添加到 Bundle Resources
