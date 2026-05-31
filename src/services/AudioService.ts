import { Vibration } from 'react-native';

export function initAudio(): void {
  // Vibration needs no initialization
}

export function playAlert(): void {
  Vibration.vibrate([0, 400, 150, 400]);
}

export function stopAlert(): void {
  Vibration.cancel();
}
