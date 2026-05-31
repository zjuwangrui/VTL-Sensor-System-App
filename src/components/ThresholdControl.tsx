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
  alertEnabled: boolean;
  onThresholdChange: (val: number) => void;
  onAlertToggle: (val: boolean) => void;
};

export default function ThresholdControl({
  threshold,
  alertEnabled,
  onThresholdChange,
  onAlertToggle,
}: Props) {
  const [inputText, setInputText] = useState(threshold.toFixed(2));

  const handleApply = () => {
    const val = parseFloat(inputText);
    if (isNaN(val) || val < 0 || val > 3.3) {
      Alert.alert('无效值', '阈值须在 0.00 ~ 3.30 V 之间');
      return;
    }
    onThresholdChange(parseFloat(val.toFixed(3)));
    setInputText(val.toFixed(2));
  };

  const quickSet = (v: number) => {
    onThresholdChange(v);
    setInputText(v.toFixed(2));
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>阈值控制（下次STM32请求即生效）</Text>

      <View style={styles.row}>
        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={setInputText}
          keyboardType="decimal-pad"
          selectTextOnFocus
          returnKeyType="done"
          onSubmitEditing={handleApply}
        />
        <Text style={styles.unit}>V</Text>
        <TouchableOpacity style={styles.applyBtn} onPress={handleApply}>
          <Text style={styles.applyBtnText}>应用</Text>
        </TouchableOpacity>
      </View>

      {/* 快捷按钮 */}
      <View style={styles.quickRow}>
        {[0.5, 1.0, 1.65, 2.0, 2.5].map(v => (
          <TouchableOpacity
            key={v}
            style={[
              styles.quickBtn,
              Math.abs(threshold - v) < 0.01 && styles.quickBtnActive,
            ]}
            onPress={() => quickSet(v)}>
            <Text
              style={[
                styles.quickBtnText,
                Math.abs(threshold - v) < 0.01 && styles.quickBtnTextActive,
              ]}>
              {v.toFixed(1)}V
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>超阈值时提示音+振动</Text>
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
  quickRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
    flexWrap: 'wrap',
  },
  quickBtn: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  quickBtnActive: {borderColor: '#1565C0', backgroundColor: '#E3F2FD'},
  quickBtnText: {fontSize: 12, color: '#666'},
  quickBtnTextActive: {color: '#1565C0', fontWeight: 'bold'},
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  switchLabel: {fontSize: 14, color: '#444'},
});
