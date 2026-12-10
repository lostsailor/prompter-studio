import { SyncMessage } from '../types/prompter';

const CHANNEL_NAME = 'prompter-studio-sync';

export function createSyncChannel(onMessage: (msg: SyncMessage) => void) {
  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<SyncMessage>) => {
      if (event.data) {
        onMessage(event.data);
      }
    };
  }

  const post = (msg: SyncMessage) => {
    try {
      channel?.postMessage(msg);
    } catch {
      // ignore closed channel errors
    }
  };

  const close = () => {
    try {
      channel?.close();
    } catch {
      // ignore
    }
  };

  return { post, close };
}

export function openOutputWindow(): Window | null {
  const url = `${window.location.origin}${window.location.pathname}?mode=output`;
  return window.open(
    url,
    'PrompterStudioOutput',
    'width=1280,height=720,menubar=no,toolbar=no,location=no,status=no'
  );
}
