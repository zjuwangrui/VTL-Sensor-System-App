import Sound from 'react-native-sound';
import {Vibration, Platform} from 'react-native';

Sound.setCategory('Playback');

let alertSound: Sound | null = null;
let isPlaying = false;

// 将 beep.mp3 放到:
//   Android: android/app/src/main/res/raw/beep.mp3
//   iOS:     在Xcode中添加到项目资源
export function initAudio(): void {
  const soundFile = Platform.OS === 'android' ? 'beep.mp3' : 'beep.mp3';
  alertSound = new Sound(soundFile, Sound.MAIN_BUNDLE, err => {
    if (err) {
      console.warn('[Audio] 加载音频失败，将使用振动:', err.message);
      alertSound = null;
    }
  });
}

export function playAlert(): void {
  if (alertSound && !isPlaying) {
    isPlaying = true;
    alertSound.play(success => {
      isPlaying = false;
      if (!success) {
        // 播放失败时振动兜底
        Vibration.vibrate(400);
      }
    });
  } else {
    // 没有音频文件时振动
    Vibration.vibrate(400);
  }
}

export function stopAlert(): void {
  if (alertSound) {
    alertSound.stop();
    isPlaying = false;
  }
  Vibration.cancel();
}
