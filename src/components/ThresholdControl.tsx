import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Alert,
} from 'react-native';

type Props = {
  threshold: number;
  lightThreshold: number;
  tempThreshold: number;
  alertEnabled: boolean;
  onThresholdChange: (val: number) => void;
  onLightThresholdChange: (val: number) => void;
  onTempThresholdChange: (val: number) => void;
  onAlertToggle: (val: boolean) => void;
};

export default function ThresholdControl({
  threshold,
  lightThreshold,
  tempThreshold,
  alertEnabled,
  onThresholdChange,
  onLightThresholdChange,
  onTempThresholdChange,
  onAlertToggle,
}: Props) {
  const [voltInput, setVoltInput] = useState(threshold.toFixed(3));
  const [lightInput, setLightInput] = useState(String(Math.round(lightThreshold)));
  const [tempInput, setTempInput] = useState(String(Math.round(tempThreshold)));

  const handleApplyVolt = () => {
    const val = parseFloat(voltInput);
    if (isNaN(val) || val < 0 || val > 3.3) {
      Alert.alert('无效值', '电压阈值须在 0.000 ~ 3.300 V 之间');
      return;
    }
    onThresholdChange(parseFloat(val.toFixed(3)));
    setVoltInput(val.toFixed(3));
  };

  const handleApplyLight = () => {
    const val = parseInt(lightInput, 10);
    if (isNaN(val) || val < 0 || val > 4095) {
      Alert.alert('无效值', '光照阈值须在 0 ~ 4095 之间');
      return;
    }
    onLightThresholdChange(val);
    setLightInput(String(val));
  };

  const handleApplyTemp = () => {
    const val = parseInt(tempInput, 10);
    if (isNaN(val) || val < -40 || val > 125) {
      Alert.alert('无效值', '温度阈值须在 -40 ~ 125 °C 之间');
      return;
    }
    onTempThresholdChange(val);
    setTempInput(String(val));
  };

  const quickSetVolt = (v: number) => {
    onThresholdChange(v);
    setVoltInput(v.toFixed(3));
  };

  const quickSetLight = (v: number) => {
    onLightThresholdChange(v);
    setLightInput(String(v));
  };

  const quickSetTemp = (v: number) => {
    onTempThresholdChange(v);
    setTempInput(String(v));
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>阈值控制（下次STM32请求即生效）</Text>

      {/* 电压阈值 */}
      <Text style={styles.sectionLabel}>电压阈值</Text>
      <View style={styles.row}>
        <TextInput
          style={styles.input}
          value={voltInput}
          onChangeText={setVoltInput}
          keyboardType="decimal-pad"
          selectTextOnFocus
          returnKeyType="done"
          onSubmitEditing={handleApplyVolt}
        />
        <Text style={styles.unit}>V</Text>
        <TouchableOpacity style={styles.applyBtn} onPress={handleApplyVolt}>
          <Text style={styles.applyBtnText}>应用</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.quickRow}>
        {[0.5, 1.0, 1.65, 2.0, 2.5].map(v => (
          <TouchableOpacity
            key={v}
            style={[
              styles.quickBtn,
              Math.abs(threshold - v) < 0.001 && styles.quickBtnActive,
            ]}
            onPress={() => quickSetVolt(v)}>
            <Text
              style={[
                styles.quickBtnText,
                Math.abs(threshold - v) < 0.001 && styles.quickBtnTextActive,
              ]}>
              {v.toFixed(2)}V
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.divider} />

      {/* 光照阈值 */}
      <Text style={styles.sectionLabel}>光照阈值（0 ~ 4095）</Text>
      <View style={styles.row}>
        <TextInput
          style={[styles.input, {borderColor: '#FFA000'}]}
          value={lightInput}
          onChangeText={setLightInput}
          keyboardType="number-pad"
          selectTextOnFocus
          returnKeyType="done"
          onSubmitEditing={handleApplyLight}
        />
        <Text style={styles.unit}> </Text>
        <TouchableOpacity
          style={[styles.applyBtn, {backgroundColor: '#FFA000'}]}
          onPress={handleApplyLight}>
          <Text style={styles.applyBtnText}>应用</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.quickRow}>
        {[500, 1000, 2000, 3000].map(v => (
          <TouchableOpacity
            key={v}
            style={[
              styles.quickBtn,
              lightThreshold === v && styles.quickBtnActiveAmber,
            ]}
            onPress={() => quickSetLight(v)}>
            <Text
              style={[
                styles.quickBtnText,
                lightThreshold === v && styles.quickBtnTextActiveAmber,
              ]}>
              {v}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.divider} />

      {/* 温度阈值 */}
      <Text style={styles.sectionLabel}>温度阈值（-40 ~ 125 °C）</Text>
      <View style={styles.row}>
        <TextInput
          style={[styles.input, {borderColor: '#00897B'}]}
          value={tempInput}
          onChangeText={setTempInput}
          keyboardType="number-pad"
          selectTextOnFocus
          returnKeyType="done"
          onSubmitEditing={handleApplyTemp}
        />
        <Text style={styles.unit}>°C</Text>
        <TouchableOpacity
          style={[styles.applyBtn, {backgroundColor: '#00897B'}]}
          onPress={handleApplyTemp}>
          <Text style={styles.applyBtnText}>应用</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.quickRow}>
        {[25, 30, 40, 50, 70].map(v => (
          <TouchableOpacity
            key={v}
            style={[
              styles.quickBtn,
              Math.abs(tempThreshold - v) < 0.5 && styles.quickBtnActiveTeal,
            ]}
            onPress={() => quickSetTemp(v)}>
            <Text
              style={[
                styles.quickBtnText,
                Math.abs(tempThreshold - v) < 0.5 && styles.quickBtnTextActiveTeal,
              ]}>
              {v}°C
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>超阈值时提示音（电压、光照或温度）</Text>
        <Switch value={alertEnabled} onValueChange={onAlertToggle} />
      </View>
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
  },
  title: {fontSize: 13, color: '#888', marginBottom: 10},
  sectionLabel: {fontSize: 12, color: '#555', fontWeight: '600', marginBottom: 6},
  row: {flexDirection: 'row', alignItems: 'center', gap: 8},
  input: {
    borderWidth: 1.5,
    borderColor: '#1565C0',
    borderRadius: 6,
    padding: 10,
    width: 90,
    fontSize: 18,
    textAlign: 'center',
    fontFamily: 'monospace',
    color: '#1565C0',
  },
  unit: {fontSize: 18, color: '#555'},
  applyBtn: {
    flex: 1,
    backgroundColor: '#1565C0',
    borderRadius: 6,
    padding: 12,
    alignItems: 'center',
  },
  applyBtnText: {color: '#fff', fontWeight: 'bold', fontSize: 15},
  quickRow: {flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap'},
  quickBtn: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  quickBtnActive: {borderColor: '#1565C0', backgroundColor: '#E3F2FD'},
  quickBtnActiveAmber: {borderColor: '#FFA000', backgroundColor: '#FFF8E1'},
  quickBtnActiveTeal: {borderColor: '#00897B', backgroundColor: '#E0F2F1'},
  quickBtnText: {fontSize: 12, color: '#666'},
  quickBtnTextActive: {color: '#1565C0', fontWeight: 'bold'},
  quickBtnTextActiveAmber: {color: '#E65100', fontWeight: 'bold'},
  quickBtnTextActiveTeal: {color: '#00695C', fontWeight: 'bold'},
  divider: {height: 1, backgroundColor: '#eee', marginVertical: 12},
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  switchLabel: {fontSize: 13, color: '#444', flex: 1},
});
