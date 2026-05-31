/**
 * VTL Sensor System App
 *
 * 架构：
 *  手机做 HTTP 服务器（port 8080）
 *  STM32 + ESP8266 (AP模式) 每秒 POST 电压数据
 *  手机在 HTTP 响应中回传阈值
 *
 * 网络拓扑：
 *  ESP8266 AP: SSID=STM32_Sensor  PWD=12345678
 *  手机连上此热点后 IP 通常为 192.168.4.2
 *  STM32代码中 PHONE_IP 对应这里显示的手机IP
 */
import React, {useState, useCallback, useRef, useEffect} from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import NetInfo from '@react-native-community/netinfo';

import {
  startServer,
  stopServer,
  SensorData,
} from './src/services/TcpServer';
import {initAudio, playAlert} from './src/services/AudioService';
import StatusLog from './src/components/StatusLog';
import VoltageCard from './src/components/VoltageCard';
import ThresholdControl from './src/components/ThresholdControl';
import ConnectionInfo from './src/components/ConnectionInfo';

const SERVER_PORT = 8080;
const DEFAULT_THRESHOLD = 1.65;
const AP_SSID = 'STM32_Sensor';
const MAX_LOGS = 60;

export default function App() {
  const [voltage, setVoltage] = useState<number | null>(null);
  const [ledOn, setLedOn] = useState(false);
  const [threshold, setThreshold] = useState(DEFAULT_THRESHOLD);
  const [alertEnabled, setAlertEnabled] = useState(true);
  const [myIp, setMyIp] = useState('--');
  const [serverRunning, setServerRunning] = useState(false);
  const [stm32Connected, setStm32Connected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [logs, setLogs] = useState<string[]>([]);

  // Ref for threshold so TcpServer callback always reads the latest value
  const thresholdRef = useRef(threshold);
  const alertEnabledRef = useRef(alertEnabled);

  useEffect(() => {
    thresholdRef.current = threshold;
  }, [threshold]);

  useEffect(() => {
    alertEnabledRef.current = alertEnabled;
  }, [alertEnabled]);

  const addLog = useCallback((msg: string) => {
    const t = new Date().toLocaleTimeString('zh-CN', {hour12: false});
    setLogs(prev => {
      const next = [...prev, `[${t}] ${msg}`];
      return next.length > MAX_LOGS ? next.slice(next.length - MAX_LOGS) : next;
    });
  }, []);

  // Init
  useEffect(() => {
    addLog('系统启动');
    addLog('正在初始化音频模块...');
    initAudio();
    addLog('✓ 音频模块就绪');

    addLog('正在获取手机IP...');
    NetInfo.fetch().then(state => {
      const ip =
        (state.details as {ipAddress?: string} | null)?.ipAddress ?? '--';
      setMyIp(ip);
      addLog(`✓ 手机IP: ${ip}`);
      addLog(`  → STM32代码中 PHONE_IP 填写此IP`);
      addLog(`手机需连接 WiFi: "${AP_SSID}"`);
      addLog('点击"启动服务器"开始监听STM32数据');
    });

    // Listen for WiFi changes
    const unsubscribe = NetInfo.addEventListener(state => {
      const ip =
        (state.details as {ipAddress?: string} | null)?.ipAddress ?? '--';
      setMyIp(ip);
    });
    return unsubscribe;
  }, [addLog]);

  const handleSensorData = useCallback((data: SensorData) => {
    setVoltage(data.voltage);
    setLedOn(data.led);
    setLastUpdate(new Date());

    if (data.led && alertEnabledRef.current) {
      playAlert();
    }
  }, []);

  const handleToggleServer = useCallback(() => {
    if (serverRunning) {
      stopServer();
      setServerRunning(false);
      setStm32Connected(false);
      addLog('--- 服务器已停止 ---');
    } else {
      addLog('正在启动TCP服务器...');
      startServer(SERVER_PORT, () => thresholdRef.current, {
        onData: handleSensorData,
        onLog: addLog,
        onClientConnect: addr => {
          setStm32Connected(true);
          addLog(`✓ STM32已连接 (${addr})`);
        },
        onClientDisconnect: () => {
          // STM32每次请求完毕会断开连接，这是正常的短连接行为
        },
      });
      setServerRunning(true);
    }
  }, [serverRunning, addLog, handleSensorData]);

  const handleThresholdChange = useCallback(
    (val: number) => {
      setThreshold(val);
      addLog(`阈值更新: ${val.toFixed(3)} V (将在下次STM32请求时下发)`);
    },
    [addLog],
  );

  return (
    <SafeAreaView style={styles.safe}>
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
          ledOn={ledOn}
          lastUpdate={lastUpdate}
        />

        <ThresholdControl
          threshold={threshold}
          alertEnabled={alertEnabled}
          onThresholdChange={handleThresholdChange}
          onAlertToggle={v => setAlertEnabled(v)}
        />

        {/* 状态日志 */}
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
