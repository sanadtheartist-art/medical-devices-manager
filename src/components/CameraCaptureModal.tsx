import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowsClockwise, Camera, Check, UploadSimple, X } from '@phosphor-icons/react';

interface CameraCaptureModalProps {
  onCapture: (file: File) => void;
  onFallbackFilePick: () => void;
  onClose: () => void;
}

export function CameraCaptureModal({
  onCapture,
  onFallbackFilePick,
  onClose,
}: CameraCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [cameraError, setCameraError] = useState('');
  const [starting, setStarting] = useState(true);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    stopStream();

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        await Promise.resolve();
        if (!active) return;
        setStarting(false);
        setCameraError('المتصفح لا يدعم فتح الكاميرا مباشرة. يمكنك استخدام اختيار صورة من الجهاز.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });
        if (!active) {
          for (const t of stream.getTracks()) t.stop();
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraError('');
        setStarting(false);
      } catch (err: unknown) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : 'تعذر الوصول إلى الكاميرا';
        setCameraError(`تعذر تشغيل الكاميرا (${msg}). تأكد من منح الإذن أو استخدم اختيار ملف.`);
        setStarting(false);
      }
    };

    void startCamera();

    return () => {
      active = false;
      stopStream();
    };
  }, [facingMode, stopStream]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSnap = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        if (capturedUrl) URL.revokeObjectURL(capturedUrl);
        setCapturedBlob(blob);
        setCapturedUrl(URL.createObjectURL(blob));
      },
      'image/jpeg',
      0.9
    );
  };

  const handleRetake = () => {
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCapturedUrl(null);
    setCapturedBlob(null);
  };

  const handleConfirm = () => {
    if (!capturedBlob) return;
    const file = new File([capturedBlob], `photo_${Date.now()}.jpg`, { type: 'image/jpeg' });
    stopStream();
    onCapture(file);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden flex flex-col"
        style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
      >
        <div
          className="px-4 py-3 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--border)' }}
        >
          <h3 className="text-sm font-extrabold flex items-center gap-2">
            <Camera size={18} className="text-[var(--primary)]" weight="duotone" />
            <span>التقاط صورة بالكاميرا</span>
          </h3>
          <div className="flex items-center gap-1.5">
            {!capturedUrl && !cameraError && (
              <button
                type="button"
                onClick={() => {
                  setStarting(true);
                  setCameraError('');
                  setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'));
                }}
                title="تبديل الكاميرا"
                className="px-2.5 py-1 rounded-lg text-xs font-bold border hover:bg-white/10 cursor-pointer flex items-center gap-1"
                style={{ borderColor: 'var(--border)' }}
              >
                <ArrowsClockwise size={14} />
                <span>تبديل</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-3">
          {cameraError ? (
            <div className="p-6 rounded-xl border text-center space-y-3" style={{ borderColor: 'var(--border)' }}>
              <p className="text-xs font-semibold text-amber-400">{cameraError}</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onFallbackFilePick();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
                style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
              >
                <UploadSimple size={15} weight="bold" />
                <span>اختيار / التقاط من الجهاز</span>
              </button>
            </div>
          ) : (
            <div className="relative rounded-xl overflow-hidden bg-black aspect-video flex items-center justify-center">
              {capturedUrl ? (
                <img src={capturedUrl} alt="معاينة الصورة" className="w-full h-full object-contain" />
              ) : (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  {starting && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-white text-xs font-bold">
                      جاري تشغيل الكاميرا...
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {!cameraError && (
            <div className="flex items-center justify-center gap-2.5">
              {capturedUrl ? (
                <>
                  <button
                    type="button"
                    onClick={handleRetake}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer"
                    style={{ borderColor: 'var(--border)', color: 'var(--text-light)' }}
                  >
                    <ArrowsClockwise size={15} />
                    <span>إعادة التقاط</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirm}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
                  >
                    <Check size={16} weight="bold" />
                    <span>اعتماد ورفع الصورة</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={starting}
                  onClick={handleSnap}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white disabled:opacity-50 cursor-pointer"
                  style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
                >
                  <Camera size={18} weight="fill" />
                  <span>التقاط الصورة</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
