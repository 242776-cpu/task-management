import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { TaskImage } from '../../types/task';
import { getImageStreamUrl } from '../../api/taskApi';
import {
  X,
  Download,
  Image as ImageIcon,
  Calendar,
  User,
  HardDrive,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Sparkles,
  Layers,
  FileCode2,
  Camera
} from 'lucide-react';

interface ImageLightboxModalProps {
  image: TaskImage | null;
  taskTitle: string;
  onClose: () => void;
}

export function ImageLightboxModal({ image, taskTitle, onClose }: ImageLightboxModalProps) {
  const [zoom, setZoom] = useState(1);

  // Reset zoom whenever image changes
  useEffect(() => {
    setZoom(1);
  }, [image?.id]);

  // Handle ESC key to exit
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (image) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [image, onClose]);

  if (!image) return null;

  const streamUrl = getImageStreamUrl(image.fileUrl);

  const formatFileSize = (bytes?: number | null) => {
    if (!bytes) return 'Unknown size';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  const formattedDate = new Date(image.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const ext = image.fileName.split('.').pop()?.toLowerCase() || '';
  const isDirectWebImage = ['jpg', 'jpeg', 'png', 'webp', 'svg', 'bmp'].includes(ext);
  const isRawFormat = ['raw', 'dng', 'cr2', 'cr3', 'nef', 'arw', 'rw2', 'orf', 'pef'].includes(ext);
  const isPsdOrAi = ['psd', 'ai'].includes(ext);

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.88)',
          backdropFilter: 'blur(8px)',
          zIndex: 20000,
          animation: 'fadeIn 0.2s ease',
        }}
      />

      {/* Image Modal Screen */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Image Preview"
        style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 20001,
          width: '94%',
          maxWidth: 960,
          maxHeight: '94vh',
          background: '#0d111c',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: 16,
          boxShadow: '0 25px 80px rgba(0, 0, 0, 0.9)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          fontFamily: 'var(--font)',
          color: '#ffffff',
          animation: 'scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Header Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            background: 'rgba(255, 255, 255, 0.03)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                boxShadow: '0 2px 8px rgba(236, 72, 153, 0.35)',
              }}
            >
              {isRawFormat ? <Camera size={18} color="#fff" /> : isPsdOrAi ? <Layers size={18} color="#fff" /> : <ImageIcon size={18} color="#fff" />}
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: '#ffffff',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: 480,
                }}
              >
                {image.title || image.fileName}
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>Task: {taskTitle}</span>
                <span>•</span>
                <span
                  style={{
                    padding: '1px 6px',
                    borderRadius: 4,
                    background: isRawFormat ? 'rgba(236, 72, 153, 0.2)' : isPsdOrAi ? 'rgba(59, 130, 246, 0.2)' : 'rgba(34, 197, 94, 0.2)',
                    color: isRawFormat ? '#f472b6' : isPsdOrAi ? '#60a5fa' : '#4ade80',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    fontSize: 10,
                  }}
                >
                  {ext.toUpperCase()}
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {/* Zoom Controls for direct images */}
            {isDirectWebImage && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginRight: 8, background: 'rgba(255,255,255,0.06)', borderRadius: 8, padding: 2 }}>
                <button
                  type="button"
                  title="Zoom Out"
                  onClick={() => setZoom(z => Math.max(0.5, z - 0.25))}
                  style={{
                    padding: '6px',
                    borderRadius: 6,
                    background: 'transparent',
                    border: 'none',
                    color: '#cbd5e1',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <ZoomOut size={15} />
                </button>
                <span style={{ fontSize: 11, fontWeight: 700, minWidth: 38, textAlign: 'center', color: '#cbd5e1' }}>
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  title="Zoom In"
                  onClick={() => setZoom(z => Math.min(3, z + 0.25))}
                  style={{
                    padding: '6px',
                    borderRadius: 6,
                    background: 'transparent',
                    border: 'none',
                    color: '#cbd5e1',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <ZoomIn size={15} />
                </button>
                <button
                  type="button"
                  title="Reset Zoom"
                  onClick={() => setZoom(1)}
                  style={{
                    padding: '6px',
                    borderRadius: 6,
                    background: 'transparent',
                    border: 'none',
                    color: '#cbd5e1',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <RotateCcw size={14} />
                </button>
              </div>
            )}

            {/* Direct Download Button */}
            <a
              href={streamUrl}
              download={image.fileName}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 14px',
                borderRadius: 8,
                background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
                color: '#ffffff',
                textDecoration: 'none',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(236, 72, 153, 0.35)',
                transition: 'transform 0.15s ease',
              }}
              onMouseOver={e => (e.currentTarget.style.transform = 'scale(1.03)')}
              onMouseOut={e => (e.currentTarget.style.transform = 'scale(1.0)')}
            >
              <Download size={14} /> Download {ext.toUpperCase()}
            </a>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: 'rgba(255, 255, 255, 0.08)',
                border: 'none',
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseOver={e => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
                e.currentTarget.style.color = '#ef4444';
              }}
              onMouseOut={e => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                e.currentTarget.style.color = '#94a3b8';
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Image Display Body */}
        <div
          style={{
            flex: 1,
            background: '#070a13',
            overflow: 'auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 380,
            maxHeight: '62vh',
            position: 'relative',
            padding: 16,
          }}
        >
          {isDirectWebImage ? (
            <img
              src={streamUrl}
              alt={image.title || image.fileName}
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                objectFit: 'contain',
                borderRadius: 8,
                boxShadow: '0 8px 30px rgba(0,0,0,0.7)',
                transform: `scale(${zoom})`,
                transition: 'transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)',
                transformOrigin: 'center center',
              }}
            />
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                padding: '40px 24px',
                maxWidth: 480,
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px dashed rgba(255, 255, 255, 0.15)',
                borderRadius: 16,
              }}
            >
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 16,
                  background: isRawFormat ? 'linear-gradient(135deg, #ec4899, #f43f5e)' : 'linear-gradient(135deg, #3b82f6, #6366f1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 16,
                  boxShadow: '0 6px 20px rgba(0,0,0,0.5)',
                }}
              >
                {isRawFormat ? <Camera size={32} color="#ffffff" /> : <Layers size={32} color="#ffffff" />}
              </div>

              <h3 style={{ fontSize: 18, fontWeight: 700, color: '#ffffff', marginBottom: 6 }}>
                {isRawFormat ? 'RAW Camera Deliverable' : isPsdOrAi ? 'Photoshop / Illustrator Master File' : 'High-Resolution Graphic File'}
              </h3>
              <p style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.5, marginBottom: 20 }}>
                This is an uncompressed {ext.toUpperCase()} master design file ({formatFileSize(image.fileSize)}). Browsers cannot render native camera RAW / PSD formats inline, but you can download it to open in Adobe Photoshop, Illustrator, or Lightroom.
              </p>

              <a
                href={streamUrl}
                download={image.fileName}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '10px 24px',
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, #22c55e, #16a34a)',
                  color: '#ffffff',
                  textDecoration: 'none',
                  fontSize: 13,
                  fontWeight: 700,
                  boxShadow: '0 3px 12px rgba(34, 197, 94, 0.35)',
                }}
              >
                <Download size={16} /> Download {image.fileName}
              </a>
            </div>
          )}
        </div>

        {/* Footer Metadata */}
        <div
          style={{
            padding: '14px 20px',
            background: 'rgba(255, 255, 255, 0.02)',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            flexShrink: 0,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
              fontSize: 12,
              color: '#94a3b8',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <User size={13} color="#ec4899" />
                <span>Uploaded by:</span>
                <strong style={{ color: '#ffffff' }}>{image.uploadedBy?.name || 'Graphic Designer'}</strong>
                {image.uploadedBy?.role && (
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '1px 6px',
                      borderRadius: 4,
                      background: 'rgba(236, 72, 153, 0.15)',
                      color: '#f472b6',
                    }}
                  >
                    {image.uploadedBy.role.replace(/_/g, ' ')}
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Calendar size={13} />
                <span>{formattedDate}</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <HardDrive size={13} />
                <span>{formatFileSize(image.fileSize)}</span>
              </div>
            </div>

            <div style={{ fontSize: 11, color: '#64748b' }}>
              File: <span style={{ color: '#cbd5e1' }}>{image.fileName}</span>
            </div>
          </div>

          {image.notes && (
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: 8,
                padding: '8px 12px',
                fontSize: 12,
                color: '#cbd5e1',
              }}
            >
              <strong style={{ color: '#ec4899' }}>Notes: </strong>
              {image.notes}
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes scaleIn { from { opacity: 0; transform: translate(-50%, -48%) scale(0.97); } to { opacity: 1; transform: translate(-50%, -50%) scale(1); } }
      `}</style>
    </>,
    document.body
  );
}
