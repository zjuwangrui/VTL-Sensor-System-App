import React from 'react';
import {View, Text, StyleSheet} from 'react-native';

const MAX_LIGHT = 4095;

type Props = {
  lightLevel: number | null;
  threshold: number;
  lastUpdate: Date | null;
};

export default function LightCard({lightLevel, threshold, lastUpdate}: Props) {
  const lightStr = lightLevel !== null ? String(lightLevel) : '---';
  const progress = lightLevel !== null ? Math.min(lightLevel / MAX_LIGHT, 1) : 0;
  const exceeded = lightLevel !== null && lightLevel > threshold;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>光照强度（ADC 原始值）</Text>

      <Text style={[styles.lightText, {color: exceeded ? '#D32F2F' : '#1565C0'}]}>
        {lightStr}
      </Text>

      <View style={styles.barBg}>
        <View
          style={[
            styles.barFill,
            {
              width: `${progress * 100}%`,
              backgroundColor: exceeded ? '#FF5722' : '#FFA000',
            },
          ]}
        />
        <View
          style={[
            styles.thresholdMark,
            {left: `${(threshold / MAX_LIGHT) * 100}%`},
          ]}
        />
      </View>
      <View style={styles.barLabels}>
        <Text style={styles.barLabel}>0</Text>
        <Text style={styles.thresholdLabel}>阈值 {threshold}</Text>
        <Text style={styles.barLabel}>4095</Text>
      </View>

      {exceeded && (
        <View style={styles.alertBadge}>
          <Text style={styles.alertText}>
            ⚠ 超阈值  {lightLevel} {'>'} {threshold}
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
  lightText: {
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
