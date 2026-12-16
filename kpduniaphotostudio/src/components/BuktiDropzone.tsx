import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';
import { useToast } from './Toast';

interface BuktiDropzoneProps {
  fileName: string;
  dataUrl: string;
  onChange: (fileName: string, dataUrl: string) => void;
}

function resizeImageToJpeg(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Berkas gambar tidak valid'));
      img.onload = () => {
        const maxSide = 1000;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function BuktiDropzone({ fileName, dataUrl, onChange }: BuktiDropzoneProps) {
  const { showToast } = useToast();
  const [over, setOver] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const captureInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
        streamRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraActive]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Berkas harus berupa gambar.', true);
      return;
    }
    try {
      const resized = await resizeImageToJpeg(file);
      onChange(file.name, resized);
    } catch {
      showToast('Berkas harus berupa gambar.', true);
    }
  };

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      captureInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      captureInputRef.current?.click();
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const maxSide = 1000;
    let width = video.videoWidth || 640;
    let height = video.videoHeight || 480;
    if (width > maxSide || height > maxSide) {
      if (width >= height) {
        height = Math.round((height * maxSide) / width);
        width = maxSide;
      } else {
        width = Math.round((width * maxSide) / height);
        height = maxSide;
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, width, height);
      const jpeg = canvas.toDataURL('image/jpeg', 0.75);
      onChange(`kamera-${Date.now()}.jpg`, jpeg);
    }
    stopCamera();
  };

  return (
    <div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          void handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={captureInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        style={{ display: 'none' }}
        onChange={(e) => {
          void handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      <div
        className={`dropzone${over ? ' over' : ''}`}
        onClick={() => {
          if (!cameraActive && !dataUrl) {
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void handleFile(e.dataTransfer.files?.[0]);
        }}
      >
        {cameraActive ? (
          <div>
            <video ref={videoRef} autoPlay playsInline muted />
            <div className="d-flex gap-2" style={{ justifyContent: 'center' }}>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={(e) => {
                  e.stopPropagation();
                  capturePhoto();
                }}
              >
                <Icon name="camera" />
                <span>Ambil foto</span>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-light"
                onClick={(e) => {
                  e.stopPropagation();
                  stopCamera();
                }}
              >
                Batal
              </button>
            </div>
          </div>
        ) : dataUrl ? (
          <div>
            <img src={dataUrl} alt={fileName || 'Bukti bayar'} />
            <div className="fs-7 mb-2">{fileName}</div>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={(e) => {
                e.stopPropagation();
                onChange('', '');
              }}
            >
              <Icon name="trash-2" />
              <span>Hapus</span>
            </button>
          </div>
        ) : (
          <div>
            <div className="mb-2">
              <Icon name="upload" />
            </div>
            <div className="fw-semibold mb-2">
              Seret gambar ke sini atau klik untuk memilih berkas
            </div>
            <button
              type="button"
              className="btn btn-sm btn-light-primary"
              onClick={(e) => {
                e.stopPropagation();
                void startCamera();
              }}
            >
              <Icon name="camera" />
              <span>Gunakan kamera</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

