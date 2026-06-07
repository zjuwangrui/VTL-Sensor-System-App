/**
 * VTL Sensor System App
 *
 * 架构：
 *  手机做 HTTP 服务器（port 8080）
 *  STM32 + ESP8266 (AP模式) 每秒 POST 电压+光照数据
 *  手机在 HTTP 响应中回传电压阈值和光照阈值
 *
 * 网络拓扑：
 *  ESP8266 AP: SSID=STM32_Sensor  PWD=12345678
 *  手机连上此热点后 IP 通常为 192.168.4.2
 *  STM32代码中 PHONE_IP 对应这里显示的手机IP
 *
 * 收到格式: {"v":x.xxx,"led":0,"light":1234,"temp":25}
 * 回复格式: {"thr":1.500,"light_thr":2000,"temp_thr":30}
 */
import React, {useState, useCallback, useRef, useEffect} from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {StatusBar} from 'expo-status-bar';
import * as Network from 'expo-network';

import {
  startServer,
  stopServer,
  SensorData,
} from './src/services/TcpServer';
import {initAudio, playAlert, stopAlert} from './src/services/AudioService';
import StatusLog from './src/components/StatusLog';
import VoltageCard from './src/components/VoltageCard';
import LightCard from './src/components/LightCard';
import TemperatureCard from './src/components/TemperatureCard';
import ThresholdControl from './src/components/ThresholdControl';
import ConnectionInfo from './src/components/ConnectionInfo';

const SERVER_PORT = 8080;
const DEFAULT_VOLTAGE_THRESHOLD = 1.65;
const DEFAULT_LIGHT_THRESHOLD = 2000;
const DEFAULT_TEMP_THRESHOLD = 30;
const AP_SSID = 'STM32_Sensor';
const MAX_LOGS = 60;

export default function App() {
  const [voltage, setVoltage] = useState<number | null>(null);
  const [lightLevel, setLightLevel] = useState<number | null>(null);
  const [temp, setTemp] = useState<number | null>(null);
  const [threshold, setThreshold] = useState(DEFAULT_VOLTAGE_THRESHOLD);
  const [lightThreshold, setLightThreshold] = useState(DEFAULT_LIGHT_THRESHOLD);
  const [tempThreshold, setTempThreshold] = useState(DEFAULT_TEMP_THRESHOLD);
  const [alertEnabled, setAlertEnabled] = useState(true);
  const [myIp, setMyIp] = useState('--');
  const [serverRunning, setServerRunning] = useState(false);
  const [stm32Connected, setStm32Connected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [logs, setLogs] = useState<string[]>([]);

  const thresholdRef = useRef(threshold);
  const lightThresholdRef = useRef(lightThreshold);
  const tempThresholdRef = useRef(tempThreshold);
  const alertEnabledRef = useRef(alertEnabled);
  const wasAboveRef = useRef(false);
  const aboveThresholdRef = useRef(false);
  const alertFinishCbRef = useRef<() => void>(() => {});

  useEffect(() => { thresholdRef.current = threshold; }, [threshold]);
  useEffect(() => { lightThresholdRef.current = lightThreshold; }, [lightThreshold]);
  useEffect(() => { tempThresholdRef.current = tempThreshold; }, [tempThreshold]);
  useEffect(() => { alertEnabledRef.current = alertEnabled; }, [alertEnabled]);

  const addLog = useCallback((msg: string) => {
    const t = new Date().toLocaleTimeString('zh-CN', {hour12: false});
    setLogs(prev => {
      const next = [...prev, `[${t}] ${msg}`];
      return next.length > MAX_LOGS ? next.slice(next.length - MAX_LOGS) : next;
    });
  }, []);

  // 音频播完后：仍超阈值则循环，否则结束
  useEffect(() => {
    function onAlertFinish() {
      addLog('✓ 提示音播放完毕');
      if (aboveThresholdRef.current && alertEnabledRef.current) {
        playAlert(() => {}, onAlertFinish, () => {});
      }
    }
    alertFinishCbRef.current = onAlertFinish;
  }, [addLog]);

  // 初始化
  useEffect(() => {
    addLog('系统启动');
    addLog('正在初始化音频模块...');
    initAudio();
    addLog('✓ 音频模块就绪');

    addLog('正在获取手机IP...');
    Network.getIpAddressAsync()
      .then(ip => {
        const addr = ip ?? '--';
        setMyIp(addr);
        addLog(`✓ 手机IP: ${addr}`);
        addLog(`  → STM32代码中 PHONE_IP 填写此IP`);
        addLog(`手机需连接 WiFi: "${AP_SSID}"`);
        addLog('点击"启动服务器"开始监听STM32数据');
      })
      .catch(() => {
        setMyIp('获取失败');
        addLog('✗ IP获取失败，请检查WiFi连接');
      });
  }, [addLog]);

  const handleSensorData = useCallback((data: SensorData) => {
    setVoltage(data.voltage);
    setLightLevel(data.light);
    setTemp(data.temp);
    setLastUpdate(new Date());

    const voltExceeded = data.voltage > thresholdRef.current;
    const lightExceeded = data.light > lightThresholdRef.current;
    const tempExceeded = data.temp > tempThresholdRef.current;
    const above = voltExceeded || lightExceeded || tempExceeded;
    aboveThresholdRef.current = above;

    if (above && !wasAboveRef.current && alertEnabledRef.current) {
      const parts: string[] = [];
      if (voltExceeded) parts.push(`电压 ${data.voltage.toFixed(3)} V > ${thresholdRef.current.toFixed(3)} V`);
      if (lightExceeded) parts.push(`光照 ${data.light} > ${lightThresholdRef.current}`);
      if (tempExceeded) parts.push(`温度 ${data.temp}°C > ${tempThresholdRef.current}°C`);
      addLog(`⚠ 超阈值: ${parts.join(' 且 ')}`);
      playAlert(
        () => addLog('♪ 提示音播放中...'),
        alertFinishCbRef.current,
        () => addLog('⚠ 超阈值（未找到音频文件 songbie_render.wav）'),
      );
    } else if (!above && wasAboveRef.current) {
      stopAlert();
      addLog('✓ 恢复正常，已停止提示音');
    }

    wasAboveRef.current = above;
  }, [addLog]);

  const handleToggleServer = useCallback(() => {
    if (serverRunning) {
      stopServer();
      setServerRunning(false);
      setStm32Connected(false);
      addLog('--- 服务器已停止 ---');
    } else {
      addLog('正在启动TCP服务器...');
      startServer(
        SERVER_PORT,
        () => ({voltage: thresholdRef.current, light: lightThresholdRef.current, temp: tempThresholdRef.current}),
        {
          onData: handleSensorData,
          onLog: addLog,
          onClientConnect: addr => {
            setStm32Connected(true);
            addLog(`✓ STM32已连接 (${addr})`);
          },
          onClientDisconnect: () => {},
        },
      );
      setServerRunning(true);
    }
  }, [serverRunning, addLog, handleSensorData]);

  const handleThresholdChange = useCallback((val: number) => {
    setThreshold(val);
    addLog(`电压阈值更新: ${val.toFixed(3)} V (下次STM32请求时下发)`);
  }, [addLog]);

  const handleLightThresholdChange = useCallback((val: number) => {
    setLightThreshold(val);
    addLog(`光照阈值更新: ${val} (下次STM32请求时下发)`);
  }, [addLog]);

  const handleTempThresholdChange = useCallback((val: number) => {
    setTempThreshold(val);
    addLog(`温度阈值更新: ${val}°C (下次STM32请求时下发)`);
  }, [addLog]);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="auto" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <Text style={styles.appTitle}>VTL 传感器监控</Text>

        <ConnectionInfo
          myIp={myIp}
          serverPort={SERVER_PORT}
          serverRunning={serverRunning}
          stm32Connected={stm32Connected}
          wifiSsid={AP_SSID}
          onToggleServer={handleToggleServer}
        />

        <VoltageCard
          voltage={voltage}
          threshold={threshold}
          lastUpdate={lastUpdate}
        />

        <LightCard
          lightLevel={lightLevel}
          threshold={lightThreshold}
          lastUpdate={lastUpdate}
        />

        <TemperatureCard
          temp={temp}
          threshold={tempThreshold}
          lastUpdate={lastUpdate}
        />

        <ThresholdControl
          threshold={threshold}
          lightThreshold={lightThreshold}
          tempThreshold={tempThreshold}
          alertEnabled={alertEnabled}
          onThresholdChange={handleThresholdChange}
          onLightThresholdChange={handleLightThresholdChange}
          onTempThresholdChange={handleTempThresholdChange}
          onAlertToggle={v => setAlertEnabled(v)}
        />

        <View style={styles.logCard}>
          <Text style={styles.logTitle}>状态日志</Text>
          <View style={styles.logBox}>
            <StatusLog logs={logs} />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#ECEFF1'},
  scroll: {flex: 1},
  content: {padding: 12, paddingBottom: 32},
  appTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 10,
    color: '#0D47A1',
    letterSpacing: 1,
  },
  logCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 14,
    elevation: 3,
  },
  logTitle: {fontSize: 13, color: '#888', marginBottom: 8},
  logBox: {height: 200},
});
