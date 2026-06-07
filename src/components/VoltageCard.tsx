import React from 'react';
import {View, Text, StyleSheet} from 'react-native';

type Props = {
  voltage: number | null;
  threshold: number;
  lastUpdate: Date | null;
};

export default function VoltageCard({voltage, threshold, lastUpdate}: Props) {
  const voltageStr = voltage !== null ? voltage.toFixed(3) : '---';
  const progress = voltage !== null ? Math.min(voltage / 3.3, 1) : 0;
  const exceeded = voltage !== null && voltage > threshold;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>传感器读数</Text>

      <Text style={[styles.voltageText, {color: exceeded ? '#D32F2F' : '#1565C0'}]}>
        {voltageStr} V
      </Text>

      {/* 进度条 */}
      <View style={styles.barBg}>
        <View
          style={[
            styles.barFill,
            {
              width: `${progress * 100}%`,
              backgroundColor: exceeded ? '#FF5722' : '#4CAF50',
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
        <Text style={styles.thresholdLabel}>阈值 {threshold.toFixed(3)}V</Text>
        <Text style={styles.barLabel}>3.3 V</Text>
      </View>

      {/* 超阈值提示 */}
      {exceeded && (
        <View style={styles.alertBadge}>
          <Text style={styles.alertText}>
            ⚠ 超阈值  {voltage!.toFixed(3)} {'>'} {threshold.toFixed(3)} V
          </Text>
        </View>
      )}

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
  alertBadge: {
    backgroundColor: '#FF5722',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  alertText: {color: '#fff', fontWeight: '600', fontSize: 13},
  updateTime: {fontSize: 10, color: '#bbb', marginTop: 6, textAlign: 'right'},
});
