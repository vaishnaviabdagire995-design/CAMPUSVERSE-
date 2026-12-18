import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  MapPin,
  Navigation,
  QrCode,
  Upload,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { getFloorLabel } from '../data/campusBlueprint';
import type { QrCheckpoint } from '../types/campus';

type CameraStatus = 'idle' | 'requesting' | 'scanning' | 'denied' | 'unsupported' | 'error';

export function QrWayfinding() {
  const {
    checkpoints,
    activeCheckpoint,
    startLabel,
    setStartNode,
    setActiveModule,
    activeRoute,
  } = useCampus();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [cameraMessage, setCameraMessage] = useState<string>('');
  const [scanSuccess, setScanSuccess] = useState<QrCheckpoint | null>(null);
  const [scanError, setScanError] = useState<string>('');
  const [manualInput, setManualInput] = useState<string>('');
  const [previewQrUrl, setPreviewQrUrl] = useState<string>('');

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraStatus((prev) => (prev === 'scanning' || prev === 'requesting' ? 'idle' : prev));
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  // Generate QR preview for the currently active checkpoint
  useEffect(() => {
    if (!activeCheckpoint) return;
    QRCode.toDataURL(activeCheckpoint.code, {
      width: 180,
      margin: 1,
      color: { dark: '#0B1D46', light: '#FFFFFF' },
    })
      .then(setPreviewQrUrl)
      .catch(() => setPreviewQrUrl(''));
  }, [activeCheckpoint]);

  const resolveCheckpointPayload = useCallback(
    (rawValue: string) => {
      const cleaned = rawValue.trim();
      let codeCandidate = cleaned;
      try {
        if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
          const url = new URL(cleaned);
          const qp = url.searchParams.get('checkpoint') || url.searchParams.get('cp');
          if (qp) codeCandidate = qp.trim();
        }
      } catch {
        // ignore URL parse error
      }

      const upper = codeCandidate.toUpperCase();
      const match = checkpoints.find(
        (cp) =>
          cp.active &&
          (cp.code.toUpperCase() === upper || cp.id.toUpperCase() === upper)
      );

      if (match) {
        setStartNode(match.nodeId, match.label, match);
        setScanSuccess(match);
        setScanError('');
        stopCamera();
        return true;
      }

      setScanSuccess(null);
      setScanError(
        `Scanned code "${cleaned}" does not match an active CAMPUSVERSE checkpoint.`
      );
      return false;
    },
    [checkpoints, setStartNode, stopCamera]
  );

  const scanFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      const width = video.videoWidth;
      const height = video.videoHeight;
      if (width > 0 && height > 0) {
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, width, height);
          const imageData = ctx.getImageData(0, 0, width, height);
          const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert',
          });
          if (decoded && decoded.data) {
            resolveCheckpointPayload(decoded.data);
            return;
          }
        }
      }
    }
    rafRef.current = requestAnimationFrame(scanFrame);
  }, [resolveCheckpointPayload]);

  const startCamera = async () => {
    setScanError('');
    setScanSuccess(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraStatus('unsupported');
      setCameraMessage(
        'Camera access is not supported in this browser or context. Use QR image upload or manual checkpoint selection below.'
      );
      return;
    }

    setCameraStatus('requesting');
    setCameraMessage('Requesting camera permission...');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraStatus('scanning');
      setCameraMessage('Point your camera at a CAMPUSVERSE QR checkpoint plaque.');
      rafRef.current = requestAnimationFrame(scanFrame);
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraStatus('denied');
        setCameraMessage(
          'Camera permission was denied. Allow camera access in browser settings or choose your checkpoint manually below.'
        );
      } else {
        setCameraStatus('error');
        setCameraMessage(
          'Unable to start camera on this device. You can upload a QR photo or select your checkpoint manually.'
        );
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanError('');
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current || document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, img.width, img.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        if (decoded?.data) {
          resolveCheckpointPayload(decoded.data);
        } else {
          setScanError('No valid QR code was detected in the selected image.');
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleManualCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    resolveCheckpointPayload(manualInput);
  };

  const selectManualCheckpoint = (cp: QrCheckpoint) => {
    setStartNode(cp.nodeId, cp.label, cp);
    setScanSuccess(cp);
    setScanError('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Live QR Scanner & Checkpoint Status */}
      <section className="lg:col-span-6 flex flex-col gap-4">
        <div className="bg-white border border-[#C5C6D0] rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="font-display text-xl md:text-2xl font-bold text-[#0B1D46]">
                QR Checkpoint Wayfinding
              </h1>
              <p className="text-sm text-[#45464F] mt-0.5">
                Scan a physical campus QR plaque with your camera to recalibrate your indoor starting point.
              </p>
            </div>
            <QrCode className="w-7 h-7 text-[#2563EB] shrink-0" />
          </div>

          {/* Camera Viewport */}
          <div className="relative bg-[#0B1D46] rounded-xl overflow-hidden aspect-[4/3] sm:aspect-video flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${
                cameraStatus === 'scanning' ? 'block' : 'hidden'
              }`}
            />
            <canvas ref={canvasRef} className="hidden" />

            {cameraStatus === 'scanning' && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="w-48 h-48 sm:w-56 sm:h-56 border-2 border-[#38BDF8] rounded-xl shadow-[0_0_0_9999px_rgba(11,29,70,0.45)]" />
              </div>
            )}

            {cameraStatus !== 'scanning' && (
              <div className="p-6 text-center text-white flex flex-col items-center gap-3 max-w-sm">
                {cameraStatus === 'denied' || cameraStatus === 'unsupported' || cameraStatus === 'error' ? (
                  <CameraOff className="w-10 h-10 text-[#FCD34D]" />
                ) : (
                  <Camera className="w-10 h-10 text-[#89CEFF]" />
                )}
                <p className="text-sm text-[#DAE1FF]">
                  {cameraMessage ||
                    'Camera is paused. Tap "Start Camera Scanner" to scan a CAMPUSVERSE QR code.'}
                </p>
              </div>
            )}
          </div>

          {/* Camera & File Controls */}
          <div className="flex flex-wrap gap-2.5">
            {cameraStatus !== 'scanning' ? (
              <button
                type="button"
                onClick={startCamera}
                className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] text-white text-sm font-medium hover:bg-[#0051D5]"
              >
                <Camera className="w-4 h-4" />
                <span>Start Camera Scanner</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#BA1A1A] text-white text-sm font-medium hover:bg-[#93000A]"
              >
                <CameraOff className="w-4 h-4" />
                <span>Stop Camera</span>
              </button>
            )}

            <label className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-[#C5C6D0] text-[#0B1D46] text-sm font-medium hover:bg-[#F2F4F6] cursor-pointer">
              <Upload className="w-4 h-4 text-[#2563EB]" />
              <span>Scan QR Image</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="sr-only"
              />
            </label>
          </div>

          {/* Direct Checkpoint ID Entry */}
          <form onSubmit={handleManualCodeSubmit} className="flex gap-2">
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="Or enter Checkpoint ID (e.g. QR-F3-BEND)"
              className="flex-1 min-h-[44px] px-3 py-2 rounded-lg border border-[#C5C6D0] bg-[#F7F9FB] text-sm text-[#191C1E] font-mono-code"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0B1D46] text-white text-sm font-medium hover:bg-[#19326E]"
            >
              Verify ID
            </button>
          </form>

          {/* Success / Error Feedback */}
          {scanSuccess && (
            <div className="bg-[#DCFCE7] border border-[#15803D] text-[#14532D] rounded-xl p-4 flex flex-col gap-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
                <div>
                  <p className="font-display text-sm font-bold">
                    Checkpoint Verified: {scanSuccess.label}
                  </p>
                  <p className="text-xs mt-0.5">
                    Your starting location is now set to{' '}
                    <span className="font-mono-code font-bold">{scanSuccess.id}</span> (
                    {getFloorLabel(scanSuccess.floor)}, Wing {scanSuccess.wing}).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModule('navigation')}
                className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#15803D] text-white text-sm font-medium hover:bg-[#166534]"
              >
                <Navigation className="w-4 h-4" />
                <span>
                  Continue Navigation
                  {activeRoute ? ` to ${activeRoute.destinationRoom.roomNumber}` : ''}
                </span>
              </button>
            </div>
          )}

          {scanError && (
            <div className="bg-[#FFDAD6] border border-[#BA1A1A] text-[#93000A] rounded-xl p-3.5 flex items-start gap-2.5 text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{scanError}</span>
            </div>
          )}
        </div>
      </section>

      {/* Right: Current Checkpoint & Manual Fallback Directory */}
      <section className="lg:col-span-6 flex flex-col gap-4">
        {/* Current Active Checkpoint Card */}
        <div className="bg-white border border-[#C5C6D0] rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-[#2563EB]">Active Starting Checkpoint</span>
            <h2 className="font-display text-lg font-bold text-[#0B1D46]">{startLabel}</h2>
            {activeCheckpoint && (
              <>
                <p className="text-xs text-[#45464F]">{activeCheckpoint.description}</p>
                <span className="font-mono-code text-xs font-bold text-[#0284C7]">
                  {activeCheckpoint.code} · {getFloorLabel(activeCheckpoint.floor)}
                </span>
              </>
            )}
          </div>
          {previewQrUrl && (
            <div className="shrink-0 bg-[#F7F9FB] border border-[#C5C6D0] rounded-lg p-2 text-center">
              <img
                src={previewQrUrl}
                alt={`QR code for ${activeCheckpoint?.id}`}
                className="w-24 h-24 object-contain"
                referrerPolicy="no-referrer"
              />
              <span className="font-mono-code text-[10px] text-[#45464F] block mt-1">
                {activeCheckpoint?.id}
              </span>
            </div>
          )}
        </div>

        {/* Manual Checkpoint Fallback List */}
        <div className="bg-white border border-[#C5C6D0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#ECEEF0] flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B1D46]">
                Manual Checkpoint Selection
              </h2>
              <p className="text-xs text-[#45464F]">
                Select the nearest campus plaque if camera scanning is unavailable.
              </p>
            </div>
            <span className="font-mono-code text-xs font-bold text-[#0B1D46] tabular-nums">
              {checkpoints.filter((c) => c.active).length} ACTIVE
            </span>
          </div>

          <div className="divide-y divide-[#ECEEF0] max-h-[440px] overflow-y-auto">
            {checkpoints
              .filter((c) => c.active)
              .map((cp) => {
                const isSelected = activeCheckpoint?.id === cp.id;
                return (
                  <div
                    key={cp.id}
                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isSelected ? 'bg-[#EFF6FF]' : 'hover:bg-[#F7F9FB]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-[#0284C7] shrink-0" />
                        <span className="font-mono-code text-xs font-bold text-[#0B1D46]">
                          {cp.id}
                        </span>
                        <span className="text-xs text-[#45464F]">
                          · {getFloorLabel(cp.floor)}
                        </span>
                      </div>
                      <p className="font-display text-sm font-bold text-[#0B1D46] mt-1">
                        {cp.label}
                      </p>
                      <p className="text-xs text-[#45464F] mt-0.5">{cp.description}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => selectManualCheckpoint(cp)}
                      className={`shrink-0 min-h-[42px] px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                        isSelected
                          ? 'bg-[#0B1D46] text-white'
                          : 'bg-white border border-[#C5C6D0] text-[#0B1D46] hover:border-[#2563EB]'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Set as Start'}
                    </button>
                  </div>
                );
              })}
          </div>
        </div>
      </section>
    </div>
  );
}
