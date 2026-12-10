import { useCallback, useEffect, useRef, useState } from 'react';

function pickSupportedMimeType(): string {
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  for (const type of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return '';
}

function buildRecordingFilename(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `prompter-kayit-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.webm`;
}

export function useCameraRecorder() {
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const refreshDevices = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) return;
      const list = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = list.filter((d) => d.kind === 'videoinput');
      setDevices(videoDevices);
      if (!selectedDeviceId && videoDevices[0]) {
        setSelectedDeviceId(videoDevices[0].deviceId);
      }
    } catch {
      // ignore
    }
  }, [selectedDeviceId]);

  const stopCameraStream = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setStream(null);
    setIsRecording(false);
    setRecordSeconds(0);
  }, []);

  useEffect(() => {
    if (!cameraEnabled) {
      stopCameraStream();
      return;
    }

    let cancelled = false;
    setError(null);

    const openCamera = async () => {
      try {
        const videoConstraint: MediaTrackConstraints | boolean = selectedDeviceId
          ? { deviceId: { exact: selectedDeviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } }
          : { width: { ideal: 1920 }, height: { ideal: 1080 } };

        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraint,
          audio: true,
        });

        if (cancelled) {
          mediaStream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = mediaStream;
        setStream(mediaStream);
        await refreshDevices();
      } catch {
        if (!cancelled) {
          setError('Kamera veya mikrofon izni alınamadı.');
          setCameraEnabled(false);
        }
      }
    };

    openCamera();

    return () => {
      cancelled = true;
    };
  }, [cameraEnabled, selectedDeviceId, refreshDevices, stopCameraStream]);

  useEffect(() => {
    if (!isRecording) return;
    const id = window.setInterval(() => {
      setRecordSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRecording]);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  const toggleCamera = useCallback(() => {
    setError(null);
    setCameraEnabled((prev) => !prev);
  }, []);

  const startRecording = useCallback(() => {
    if (!streamRef.current || isRecording) return;
    try {
      chunksRef.current = [];
      const mimeType = pickSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(streamRef.current, { mimeType })
        : new MediaRecorder(streamRef.current);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType || 'video/webm' });
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = buildRecordingFilename();
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1500);
        }
        chunksRef.current = [];
        setIsRecording(false);
        setRecordSeconds(0);
      };

      recorderRef.current = recorder;
      recorder.start(500);
      setRecordSeconds(0);
      setIsRecording(true);
    } catch {
      setError('Video kaydı başlatılamadı.');
    }
  }, [isRecording]);

  const stopRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  }, []);

  return {
    cameraEnabled,
    isRecording,
    recordSeconds,
    devices,
    selectedDeviceId,
    stream,
    error,
    toggleCamera,
    startRecording,
    stopRecording,
    setSelectedDeviceId,
  };
}
