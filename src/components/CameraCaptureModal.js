import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowsClockwise, Camera, Check, UploadSimple, X } from '@phosphor-icons/react';
export function CameraCaptureModal({ onCapture, onFallbackFilePick, onClose, }) {
    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const [facingMode, setFacingMode] = useState('environment');
    const [capturedUrl, setCapturedUrl] = useState(null);
    const [capturedBlob, setCapturedBlob] = useState(null);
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
                if (!active)
                    return;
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
                    for (const t of stream.getTracks())
                        t.stop();
                    return;
                }
                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
                setCameraError('');
                setStarting(false);
            }
            catch (err) {
                if (!active)
                    return;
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
        const onKeyDown = (e) => {
            if (e.key === 'Escape')
                onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [onClose]);
    const handleSnap = () => {
        const video = videoRef.current;
        if (!video || !video.videoWidth || !video.videoHeight)
            return;
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx)
            return;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
            if (!blob)
                return;
            if (capturedUrl)
                URL.revokeObjectURL(capturedUrl);
            setCapturedBlob(blob);
            setCapturedUrl(URL.createObjectURL(blob));
        }, 'image/jpeg', 0.9);
    };
    const handleRetake = () => {
        if (capturedUrl)
            URL.revokeObjectURL(capturedUrl);
        setCapturedUrl(null);
        setCapturedBlob(null);
    };
    const handleConfirm = () => {
        if (!capturedBlob)
            return;
        const file = new File([capturedBlob], `photo_${Date.now()}.jpg`, { type: 'image/jpeg' });
        stopStream();
        onCapture(file);
        onClose();
    };
    return (_jsx("div", { className: "fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md", onClick: (e) => {
            if (e.target === e.currentTarget)
                onClose();
        }, children: _jsxs("div", { className: "w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden flex flex-col", style: { background: 'var(--card)', borderColor: 'var(--border)' }, children: [_jsxs("div", { className: "px-4 py-3 border-b flex items-center justify-between", style: { borderColor: 'var(--border)' }, children: [_jsxs("h3", { className: "text-sm font-extrabold flex items-center gap-2", children: [_jsx(Camera, { size: 18, className: "text-[var(--primary)]", weight: "duotone" }), _jsx("span", { children: "\u0627\u0644\u062A\u0642\u0627\u0637 \u0635\u0648\u0631\u0629 \u0628\u0627\u0644\u0643\u0627\u0645\u064A\u0631\u0627" })] }), _jsxs("div", { className: "flex items-center gap-1.5", children: [!capturedUrl && !cameraError && (_jsxs("button", { type: "button", onClick: () => {
                                        setStarting(true);
                                        setCameraError('');
                                        setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'));
                                    }, title: "\u062A\u0628\u062F\u064A\u0644 \u0627\u0644\u0643\u0627\u0645\u064A\u0631\u0627", className: "px-2.5 py-1 rounded-lg text-xs font-bold border hover:bg-white/10 cursor-pointer flex items-center gap-1", style: { borderColor: 'var(--border)' }, children: [_jsx(ArrowsClockwise, { size: 14 }), _jsx("span", { children: "\u062A\u0628\u062F\u064A\u0644" })] })), _jsx("button", { type: "button", onClick: onClose, className: "w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10 cursor-pointer", children: _jsx(X, { size: 18 }) })] })] }), _jsxs("div", { className: "p-4 space-y-3", children: [cameraError ? (_jsxs("div", { className: "p-6 rounded-xl border text-center space-y-3", style: { borderColor: 'var(--border)' }, children: [_jsx("p", { className: "text-xs font-semibold text-amber-400", children: cameraError }), _jsxs("button", { type: "button", onClick: () => {
                                        onClose();
                                        onFallbackFilePick();
                                    }, className: "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(UploadSimple, { size: 15, weight: "bold" }), _jsx("span", { children: "\u0627\u062E\u062A\u064A\u0627\u0631 / \u0627\u0644\u062A\u0642\u0627\u0637 \u0645\u0646 \u0627\u0644\u062C\u0647\u0627\u0632" })] })] })) : (_jsx("div", { className: "relative rounded-xl overflow-hidden bg-black aspect-video flex items-center justify-center", children: capturedUrl ? (_jsx("img", { src: capturedUrl, alt: "\u0645\u0639\u0627\u064A\u0646\u0629 \u0627\u0644\u0635\u0648\u0631\u0629", className: "w-full h-full object-contain" })) : (_jsxs(_Fragment, { children: [_jsx("video", { ref: videoRef, autoPlay: true, playsInline: true, muted: true, className: "w-full h-full object-cover" }), starting && (_jsx("div", { className: "absolute inset-0 flex items-center justify-center bg-black/60 text-white text-xs font-bold", children: "\u062C\u0627\u0631\u064A \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0643\u0627\u0645\u064A\u0631\u0627..." }))] })) })), !cameraError && (_jsx("div", { className: "flex items-center justify-center gap-2.5", children: capturedUrl ? (_jsxs(_Fragment, { children: [_jsxs("button", { type: "button", onClick: handleRetake, className: "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer", style: { borderColor: 'var(--border)', color: 'var(--text-light)' }, children: [_jsx(ArrowsClockwise, { size: 15 }), _jsx("span", { children: "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062A\u0642\u0627\u0637" })] }), _jsxs("button", { type: "button", onClick: handleConfirm, className: "inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer", children: [_jsx(Check, { size: 16, weight: "bold" }), _jsx("span", { children: "\u0627\u0639\u062A\u0645\u0627\u062F \u0648\u0631\u0641\u0639 \u0627\u0644\u0635\u0648\u0631\u0629" })] })] })) : (_jsxs("button", { type: "button", disabled: starting, onClick: handleSnap, className: "inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white disabled:opacity-50 cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(Camera, { size: 18, weight: "fill" }), _jsx("span", { children: "\u0627\u0644\u062A\u0642\u0627\u0637 \u0627\u0644\u0635\u0648\u0631\u0629" })] })) }))] })] }) }));
}
