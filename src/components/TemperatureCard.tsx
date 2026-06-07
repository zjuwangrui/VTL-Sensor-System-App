import React from 'react';
import {View, Text, StyleSheet} from 'react-native';

const TEMP_MIN = 0;
const TEMP_MAX = 100;

type Props = {
  temp: number | null;
  threshold: number;
  lastUpdate: Date | null;
};

export default function TemperatureCard({temp, threshold, lastUpdate}: Props) {
  const tempStr = temp !== null ? String(temp) : '---';
  const clamped = temp !== null ? Math.max(TEMP_MIN, Math.min(temp, TEMP_MAX)) : TEMP_MIN;
  const progress = temp !== null ? (clamped - TEMP_MIN) / (TEMP_MAX - TEMP_MIN) : 0;
  const exceeded = temp !== null && temp > threshold;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>温度（°C）</Text>

      <Text style={[styles.tempText, {color: exceeded ? '#D32F2F' : '#1565C0'}]}>
        {tempStr} °C
      </Text>

      <View style={styles.barBg}>
        <View
          style={[
            styles.barFill,
            {
              width: `${progress * 100}%`,
              backgroundColor: exceeded ? '#FF5722' : '#26A69A',
            },
          ]}
        />
        <View
          style={[
            styles.thresholdMark,
            {left: `${((threshold - TEMP_MIN) / (TEMP_MAX - TEMP_MIN)) * 100}%`},
          ]}
        />
      </View>
      <View style={styles.barLabels}>
        <Text style={styles.barLabel}>{TEMP_MIN}°C</Text>
        <Text style={styles.thresholdLabel}>阈值 {threshold}°C</Text>
        <Text style={styles.barLabel}>{TEMP_MAX}°C</Text>
      </View>

      {exceeded && (
        <View style={styles.alertBadge}>
          <Text style={styles.alertText}>
            ⚠ 超阈值  {temp!}°C {'>'} {threshold}°C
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
  tempText: {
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
    backgroundColor: '#00897B',
    borderRadius: 2,
  },
  barLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  barLabel: {fontSize: 11, color: '#999'},
  thresholdLabel: {fontSize: 11, color: '#00897B', fontWeight: 'bold'},
  alertBadge: {
    backgroundColor: '#FF5722',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  alertText: {color: '#fff', fontWeight: '600', fontSize: 13},
  updateTime: {fontSize: 10, color: '#bbb', marginTop: 6, textAlign: 'right'},
});
