# STM32 CubeMX 配置说明（野火指南者 STM32F103VET6）

## 时钟配置
- 外部晶振（HSE）: 8 MHz
- SYSCLK: 72 MHz（AHB/APB1/APB2 按默认最大值配）

## 外设配置

### ADC1
| 项 | 设置 |
|---|---|
| IN0 (PA0) | Single-ended，勾选 |
| Scan Conversion Mode | Disabled |
| Continuous Conversion | Disabled |
| Data Alignment | Right |
| Resolution | 12 bits |
| External Trigger | Software trigger |

> PA0 为模拟输入，接被测电压（0~3.3V）

### USART2（ESP8266）
| 项 | 设置 |
|---|---|
| Mode | Asynchronous |
| Baud Rate | 115200 |
| Word Length | 8 Bits |
| Parity | None |
| Stop Bits | 1 |

NVIC → **USART2 global interrupt: 开启**

引脚：PA2 = TX（接 ESP8266 RX），PA3 = RX（接 ESP8266 TX）

### USART1（调试，可选）
同 USART2 配置，不开中断，用于 PC 串口助手查看调试输出。
引脚：PA9 = TX → USB-Serial 模块 RX

### GPIO Output
| 引脚 | Label | 初始状态 | 说明 |
|---|---|---|---|
| PB5 | LED_RED | High（灭） | 板载红色LED，低有效 |
| PB0 | LED_GREEN | High（灭） | 板载绿色LED，低有效 |

> 野火指南者板载LED为共阳极，GPIO输出低电平时点亮

---

## ESP8266 接线

```
STM32      ESP8266 (ESP-01)
PA2 TX  →  RX
PA3 RX  ←  TX
3.3V    →  VCC
3.3V    →  CH_PD (EN)
GND     →  GND
（RST 悬空或接 3.3V）
```

> ESP-01 工作电流较大（峰值约300mA），建议独立3.3V LDO供电，不要直接用STM32的3.3V引脚

---

## 代码集成步骤
1. 用 CubeMX 按上表配置，生成 HAL 工程（选 MDK-ARM 或 Makefile）
2. 将 `Core/Inc/esp8266.h` 和 `Core/Src/esp8266.c` 加入工程
3. 将 `Core/Src/main.c` 中 `USER CODE BEGIN/END` 区域的内容合并进CubeMX生成的 main.c
4. 在工程编译选项中加 `-DDEBUG` 可开启USART1调试打印
5. 编译下载，用手机连接 WiFi `STM32_Sensor`（密码 `12345678`），打开App启动服务器
