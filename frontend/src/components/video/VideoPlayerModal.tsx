import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { TaskVideo } from '../../types/task';
import { getVideoStreamUrl } from '../../api/taskApi';
import { X, Download, Play, Film, Calendar, User, FileVideo, HardDrive } from 'lucide-react';

interface VideoPlayerModalProps {
  video: TaskVideo | null;
  taskTitle?: string;
  onClose: () => void;
}

export function VideoPlayerModal({ video, taskTitle, onClose }: VideoPlayerModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!video) return null;

  const streamUrl = getVideoStreamUrl(video.fileUrl);

  const formatFileSize = (bytes?: number | null) => {
    if (!bytes) return 'Unknown size';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  const formattedDate = new Date(video.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const isMov = video.fileName.toLowerCase().endsWith('.mov');

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.85)',
          backdropFilter: 'blur(8px)',
          zIndex: 20000,
          animation: 'fadeIn 0.2s ease',
        }}
      />

      {/* Video Modal Screen */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Video Player"
        style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 20001,
          width: '94%',
          maxWidth: 960,
          maxHeight: '94vh',
          background: '#0d1117',
          border: '1px solid rgba(99, 102, 241, 0.3)',
          borderRadius: 16,
          boxShadow: '0 25px 80px rgba(0, 0, 0, 0.8), 0 0 40px rgba(99, 102, 241, 0.15)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          fontFamily: 'var(--font)',
          color: '#f8fafc',
          animation: 'slideUp 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            background: 'rgba(255, 255, 255, 0.02)',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, overflow: 'hidden' }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: 'linear-gradient(135deg, #6366f1, #a855f7)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)',
                flexShrink: 0,
              }}
            >
              <Film size={20} color="#ffffff" />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    fontSize: 16,
                    fontWeight: 700,
                    color: '#ffffff',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {video.title || video.fileName}
                </span>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    padding: '2px 8px',
                    borderRadius: 99,
                    background: isMov ? 'rgba(245, 158, 11, 0.2)' : 'rgba(99, 102, 241, 0.2)',
                    color: isMov ? '#fbbf24' : '#818cf8',
                    border: `1px solid ${isMov ? 'rgba(245, 158, 11, 0.4)' : 'rgba(99, 102, 241, 0.4)'}`,
                  }}
                >
                  {isMov ? 'QuickTime .MOV' : 'MP4 Video'}
                </span>
              </div>
              {taskTitle && (
                <div style={{ fontSize: 12, color: 'rgba(255, 255, 255, 0.5)', marginTop: 2, truncate: true } as any}>
                  Task: <span style={{ color: '#cbd5e1' }}>{taskTitle}</span>
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <a
              href={streamUrl}
              download={video.fileName}
              target="_blank"
              rel="noreferrer"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 14px',
                borderRadius: 8,
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#e2e8f0',
                fontSize: 12,
                fontWeight: 600,
                textDecoration: 'none',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseOver={e => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.14)';
                e.currentTarget.style.color = '#ffffff';
              }}
              onMouseOut={e => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                e.currentTarget.style.color = '#e2e8f0';
              }}
            >
              <Download size={14} /> Download
            </a>

            <button
              onClick={onClose}
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                color: '#94a3b8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease',
              }}
              onMouseOver={e => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
                e.currentTarget.style.color = '#ef4444';
              }}
              onMouseOut={e => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
                e.currentTarget.style.color = '#94a3b8';
              }}
              title="Close Player (Esc)"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Video Player Display */}
        <div
          style={{
            position: 'relative',
            background: '#000000',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            maxHeight: '60vh',
            minHeight: 340,
            overflow: 'hidden',
          }}
        >
          <video
            ref={videoRef}
            controls
            autoPlay
            playsInline
            style={{
              width: '100%',
              maxHeight: '60vh',
              objectFit: 'contain',
              background: '#000',
            }}
          >
            <source src={streamUrl} type={video.mimeType || 'video/mp4'} />
            <source src={streamUrl} type="video/quicktime" />
            <source src={streamUrl} type="video/mp4" />
            Your browser does not support the video tag.
          </video>
        </div>

        {/* Metadata & Review Notes Footer */}
        <div
          style={{
            padding: '16px 20px',
            background: '#111622',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            overflowY: 'auto',
          }}
        >
          {/* Key details bar */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
              fontSize: 12,
              color: '#94a3b8',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <User size={14} color="#818cf8" />
                <span>Uploaded by:</span>
                <span style={{ color: '#f1f5f9', fontWeight: 600 }}>
                  {video.uploadedBy?.name || 'Employee'}
                </span>
                {video.uploadedBy?.role && (
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '1px 6px',
                      borderRadius: 4,
                      background: 'rgba(99, 102, 241, 0.2)',
                      color: '#a5b4fc',
                    }}
                  >
                    {video.uploadedBy.role.replace(/_/g, ' ')}
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Calendar size={14} color="#64748b" />
                <span>{formattedDate}</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <HardDrive size={14} color="#64748b" />
                <span>{formatFileSize(video.fileSize)}</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <FileVideo size={14} color="#64748b" />
                <span style={{ color: '#cbd5e1' }}>{video.fileName}</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#22c55e', fontWeight: 600 }}>
              <Play size={13} fill="#22c55e" /> Ready to review
            </div>
          </div>

          {/* Submission Notes if present */}
          {video.notes && (
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 8,
                padding: '10px 14px',
                fontSize: 13,
                color: '#cbd5e1',
                lineHeight: 1.5,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: '#818cf8',
                  letterSpacing: '0.05em',
                  marginBottom: 4,
                }}
              >
                Employee Notes / Revisions
              </div>
              <div style={{ whiteSpace: 'pre-wrap' }}>{video.notes}</div>
            </div>
          )}
        </div>
      </div>
    </>,
    document.body
  );
}
