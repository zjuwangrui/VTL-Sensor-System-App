import { Audio } from 'expo-av';

let sound: Audio.Sound | null = null;
let pendingFinishCb: (() => void) | null = null;

export function initAudio(): void {
  Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: false })
    .then(() =>
      Audio.Sound.createAsync(require('../../assets/songbie_render.wav')),
    )
    .then(({ sound: s }) => {
      sound = s;
      s.setOnPlaybackStatusUpdate(status => {
        if (status.isLoaded && status.didJustFinish && pendingFinishCb) {
          const cb = pendingFinishCb;
          pendingFinishCb = null;
          cb();
        }
      });
    })
    .catch(e => console.warn('[Audio] 初始化失败:', e));
}

export function playAlert(
  onStart: () => void,
  onFinish: () => void,
  onNoAudio: () => void,
): void {
  if (sound) {
    pendingFinishCb = onFinish;
    onStart();
    sound.replayAsync().catch(() => {
      pendingFinishCb = null;
    });
  } else {
    onNoAudio();
  }
}

export function stopAlert(): void {
  pendingFinishCb = null;
  sound?.stopAsync().catch(() => {});
}
