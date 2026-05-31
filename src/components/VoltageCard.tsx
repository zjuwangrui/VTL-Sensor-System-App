import React from 'react';
import {View, Text, StyleSheet} from 'react-native';

type Props = {
  voltage: number | null;
  threshold: number;
  ledOn: boolean;
  lastUpdate: Date | null;
};

export default function VoltageCard({voltage, threshold, ledOn, lastUpdate}: Props) {
  const voltageStr = voltage !== null ? voltage.toFixed(3) : '---';
  const progress = voltage !== null ? Math.min(voltage / 3.3, 1) : 0;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>传感器读数</Text>

      {/* 电压数值 */}
      <Text style={styles.voltageText}>{voltageStr} V</Text>

      {/* 进度条 */}
      <View style={styles.barBg}>
        <View
          style={[
            styles.barFill,
            {
              width: `${progress * 100}%`,
              backgroundColor: ledOn ? '#FF5722' : '#4CAF50',
            },
          ]}
        />
        {/* 阈值标线 */}
        <View
          style={[
            styles.thresholdMark,
            {left: `${(threshold / 3.3) * 100}%`},
          ]}
        />
      </View>
      <View style={styles.barLabels}>
        <Text style={styles.barLabel}>0 V</Text>
        <Text style={styles.thresholdLabel}>阈值 {threshold.toFixed(2)}V</Text>
        <Text style={styles.barLabel}>3.3 V</Text>
      </View>

      {/* LED 状态 */}
      <View style={[styles.ledBadge, {backgroundColor: ledOn ? '#FF5722' : '#455A64'}]}>
        <View style={[styles.ledDot, {backgroundColor: ledOn ? '#FFCCBC' : '#607D8B'}]} />
        <Text style={styles.ledText}>
          LED {ledOn ? '亮 ▲' : '灭 ▼'}
          {'  '}
          {voltage !== null
            ? ledOn
              ? `${voltage.toFixed(3)} > ${threshold.toFixed(3)} V`
              : `${voltage.toFixed(3)} ≤ ${threshold.toFixed(3)} V`
            : ''}
        </Text>
      </View>

      {lastUpdate && (
        <Text style={styles.updateTime}>
          更新: {lastUpdate.toLocaleTimeString()}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  title: {fontSize: 13, color: '#888', marginBottom: 4},
  voltageText: {
    fontSize: 52,
    fontWeight: 'bold',
    color: '#1565C0',
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  barBg: {
    height: 14,
    backgroundColor: '#E0E0E0',
    borderRadius: 7,
    marginVertical: 10,
    overflow: 'visible',
    position: 'relative',
  },
  barFill: {height: '100%', borderRadius: 7},
  thresholdMark: {
    position: 'absolute',
    top: -4,
    width: 3,
    height: 22,
    backgroundColor: '#FF9800',
    borderRadius: 2,
  },
  barLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  barLabel: {fontSize: 11, color: '#999'},
  thresholdLabel: {fontSize: 11, color: '#FF9800', fontWeight: 'bold'},
  ledBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    padding: 10,
    gap: 8,
  },
  ledDot: {width: 14, height: 14, borderRadius: 7},
  ledText: {color: '#fff', fontWeight: '600', fontSize: 13},
  updateTime: {fontSize: 10, color: '#bbb', marginTop: 6, textAlign: 'right'},
});
