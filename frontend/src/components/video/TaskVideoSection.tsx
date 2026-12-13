import React, { useState, useRef } from 'react';
import { Task, TaskVideo } from '../../types/task';
import { useUploadTaskVideo, useDeleteTaskVideo, useBulkDeleteTaskVideos } from '../../hooks/useTasks';
import { useAuth } from '../../context/AuthContext';
import { VideoPlayerModal } from './VideoPlayerModal';
import {
  Film,
  Upload,
  Play,
  Trash2,
  Download,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileVideo,
  User,
  Calendar,
  HardDrive,
  MessageSquare,
  X,
  CheckSquare,
  Square,
  Check
} from 'lucide-react';
import { getVideoStreamUrl } from '../../api/taskApi';

interface TaskVideoSectionProps {
  task: Task;
  onVideoUpdated?: () => void;
}

export function TaskVideoSection({ task }: TaskVideoSectionProps) {
  const { user } = useAuth();
  const uploadVideo = useUploadTaskVideo();
  const deleteVideo = useDeleteTaskVideo();
  const bulkDeleteVideos = useBulkDeleteTaskVideos();

  const [selectedVideoIds, setSelectedVideoIds] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [videoTitle, setVideoTitle] = useState('');
  const [videoNotes, setVideoNotes] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [playingVideo, setPlayingVideo] = useState<TaskVideo | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const videos: TaskVideo[] = task.videos || [];
  const isVideoEditingDept = Boolean(task.assignedDepartment?.name?.toLowerCase().includes('video'));

  if (!isVideoEditingDept) {
    return null;
  }

  const canUpload =
    user?.role === 'ADMIN' ||
    user?.role === 'SUPER_ADMIN' ||
    user?.role === 'DEPARTMENT_HEAD' ||
    (user?.role === 'EMPLOYEE' && (task.assignedEmployee?.id === user?.id || task.assignedEmployees?.some(e => e.id === user?.id) || isVideoEditingDept));

  const validateAndAddFiles = (incoming: FileList | File[]) => {
    setUploadError(null);
    setUploadSuccess(null);
    const valid: File[] = [];
    const invalidNames: string[] = [];

    Array.from(incoming).forEach(file => {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext === 'mp4' || ext === 'mov') {
        valid.push(file);
      } else {
        invalidNames.push(file.name);
      }
    });

    if (invalidNames.length > 0) {
      setUploadError(
        `Skipped unsupported file(s): ${invalidNames.join(', ')}. Only .mp4 and .mov formats are allowed.`
      );
    }

    if (valid.length > 0) {
      setSelectedFiles(prev => {
        // avoid exact duplicates by name and size
        const existingKeys = new Set(prev.map(f => `${f.name}_${f.size}`));
        const filteredNew = valid.filter(f => !existingKeys.has(`${f.name}_${f.size}`));
        const combined = [...prev, ...filteredNew];
        if (prev.length === 0 && combined.length === 1 && !videoTitle) {
          setVideoTitle(combined[0].name.replace(/\.[^/.]+$/, ''));
        }
        return combined;
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndAddFiles(e.target.files);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndAddFiles(e.dataTransfer.files);
    }
  };

  const removeSelectedFile = (index: number) => {
    setSelectedFiles(prev => {
      const updated = prev.filter((_, i) => i !== index);
      if (updated.length === 0 && fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return updated;
    });
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFiles.length === 0) {
      setUploadError('Please select at least one video file.');
      return;
    }

    setUploadError(null);
    setUploadSuccess(null);

    const formData = new FormData();
    selectedFiles.forEach(file => {
      formData.append('videos', file);
    });
    if (videoTitle.trim()) formData.append('title', videoTitle.trim());
    if (videoNotes.trim()) formData.append('notes', videoNotes.trim());

    try {
      await uploadVideo.mutateAsync({ taskId: task.id, formData });
      setUploadSuccess(`Successfully uploaded ${selectedFiles.length} ${selectedFiles.length === 1 ? 'video' : 'videos'}!`);
      setSelectedFiles([]);
      setVideoTitle('');
      setVideoNotes('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err: any) {
      setUploadError(err.response?.data?.message || err.message || 'Failed to upload video');
    }
  };

  const handleDelete = async (videoId: string, fileName: string) => {
    if (!window.confirm(`Are you sure you want to delete "${fileName}"?`)) return;
    try {
      await deleteVideo.mutateAsync({ taskId: task.id, videoId });
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete video');
    }
  };

  const formatFileSize = (bytes?: number | null) => {
    if (!bytes) return 'Unknown size';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Video Player Modal when a video is being played */}
      <VideoPlayerModal
        video={playingVideo}
        taskTitle={task.title}
        onClose={() => setPlayingVideo(null)}
      />

      {/* Video Deliverables Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 18px',
          background: 'rgba(99, 102, 241, 0.08)',
          border: '1px solid rgba(99, 102, 241, 0.25)',
          borderRadius: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(99, 102, 241, 0.3)',
            }}
          >
            <Film size={18} color="#ffffff" />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
              Video Editing Deliverables
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Upload and review task videos (.mp4, .mov)
            </div>
          </div>
        </div>

        <span
          style={{
            fontSize: 12,
            fontWeight: 700,
            padding: '3px 10px',
            borderRadius: 99,
            background: videos.length > 0 ? 'rgba(34, 197, 94, 0.15)' : 'rgba(255, 255, 255, 0.06)',
            color: videos.length > 0 ? '#22c55e' : 'var(--text-muted)',
            border: `1px solid ${videos.length > 0 ? 'rgba(34, 197, 94, 0.3)' : 'var(--border)'}`,
          }}
        >
          {videos.length} {videos.length === 1 ? 'Video' : 'Videos'}
        </span>
      </div>

      {/* Multiple Selection & Delete Controls (Team Portal & Management) */}
      {(() => {
        const isPrivileged = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' || user?.role === 'DEPARTMENT_HEAD';
        const isAssigned = (task as any).assignedEmployeeId === user?.id ||
          task.assignedEmployee?.id === user?.id ||
          Boolean(task.assignedEmployees && task.assignedEmployees.some(e => e.id === user?.id)) ||
          Boolean(user?.departmentId && ((task as any).assignedDepartmentId === user?.departmentId || task.assignedDepartment?.id === user?.departmentId));
        const canDeleteVideo = (vid: TaskVideo) => isPrivileged || vid.uploadedBy?.id === user?.id || isAssigned;
        const deletableVideos = videos.filter(canDeleteVideo);

        if (deletableVideos.length === 0) return null;

        const allSelected = deletableVideos.length > 0 && deletableVideos.every(v => selectedVideoIds.includes(v.id));

        return (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              padding: '10px 14px',
              background: 'rgba(255, 255, 255, 0.02)',
              borderRadius: 8,
              border: '1px solid var(--border)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
              <span>Uploaded Videos ({videos.length})</span>
              {selectedVideoIds.length > 0 && (
                <span
                  style={{
                    fontSize: 11,
                    padding: '2px 8px',
                    borderRadius: 99,
                    background: 'rgba(99, 102, 241, 0.2)',
                    color: 'var(--accent)',
                    border: '1px solid rgba(99, 102, 241, 0.3)',
                    fontWeight: 700,
                  }}
                >
                  {selectedVideoIds.length} selected
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {/* Select All / Deselect All Toggle */}
              <button
                type="button"
                id="select-all-videos-btn"
                onClick={() => {
                  if (allSelected) {
                    setSelectedVideoIds([]);
                  } else {
                    setSelectedVideoIds(deletableVideos.map(v => v.id));
                  }
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 12px',
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 600,
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {allSelected ? (
                  <>
                    <CheckSquare size={13} color="var(--accent)" /> Deselect All
                  </>
                ) : (
                  <>
                    <Square size={13} /> Select All ({deletableVideos.length})
                  </>
                )}
              </button>

              {/* Delete Selected */}
              {selectedVideoIds.length > 0 && (
                <button
                  type="button"
                  id="delete-selected-videos-btn"
                  disabled={bulkDeleteVideos.isPending}
                  onClick={async () => {
                    if (window.confirm(`Are you sure you want to delete ${selectedVideoIds.length} selected video(s)? This will permanently delete them from the database and storage.`)) {
                      await bulkDeleteVideos.mutateAsync({
                        taskId: task.id,
                        payload: { videoIds: selectedVideoIds },
                      });
                      setSelectedVideoIds([]);
                    }
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '5px 12px',
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 700,
                    background: 'rgba(239, 68, 68, 0.16)',
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                    color: '#ef4444',
                    cursor: bulkDeleteVideos.isPending ? 'not-allowed' : 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {bulkDeleteVideos.isPending ? (
                    <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
                  ) : (
                    <Trash2 size={13} />
                  )}
                  Delete Selected ({selectedVideoIds.length})
                </button>
              )}

              {/* Delete All Videos */}
              <button
                type="button"
                id="delete-all-videos-btn"
                disabled={bulkDeleteVideos.isPending}
                onClick={async () => {
                  if (window.confirm(`Are you sure you want to delete all ${deletableVideos.length} video(s) at once? This will permanently delete them from the database and file structure.`)) {
                    await bulkDeleteVideos.mutateAsync({
                      taskId: task.id,
                      payload: isPrivileged ? { all: true } : { videoIds: deletableVideos.map(v => v.id) },
                    });
                    setSelectedVideoIds([]);
                  }
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 12px',
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  background: 'rgba(239, 68, 68, 0.12)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#ef4444',
                  cursor: bulkDeleteVideos.isPending ? 'not-allowed' : 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {bulkDeleteVideos.isPending ? (
                  <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
                ) : (
                  <Trash2 size={13} />
                )}
                Delete All ({deletableVideos.length})
              </button>
            </div>
          </div>
        );
      })()}

      {/* Video Gallery / List */}
      {videos.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '36px 20px',
            border: '1px dashed var(--border)',
            borderRadius: 12,
            background: 'var(--bg-card)',
            color: 'var(--text-muted)',
          }}
        >
          <FileVideo size={40} style={{ opacity: 0.5, marginBottom: 10 }} />
          <h4 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
            No Video Uploaded Yet
          </h4>
          <p style={{ fontSize: 13, maxWidth: 440, margin: '0 auto' }}>
            Employees assigned to this task can upload their edited video deliverables in <strong>.mp4</strong> or <strong>.mov</strong> format below.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {videos.map((vid) => {
            const isAuthor = user?.id === vid.uploadedBy?.id;
            const isPrivileged = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' || user?.role === 'DEPARTMENT_HEAD';
            const isAssigned = (task as any).assignedEmployeeId === user?.id ||
              task.assignedEmployee?.id === user?.id ||
              Boolean(task.assignedEmployees && task.assignedEmployees.some(e => e.id === user?.id)) ||
              Boolean(user?.departmentId && ((task as any).assignedDepartmentId === user?.departmentId || task.assignedDepartment?.id === user?.departmentId));
            const canDelete = isAuthor || isPrivileged || isAssigned;
            const isSelected = selectedVideoIds.includes(vid.id);
            const streamUrl = getVideoStreamUrl(vid.fileUrl);

            return (
              <div
                key={vid.id}
                style={{
                  background: isSelected ? 'rgba(239, 68, 68, 0.04)' : 'var(--bg-input)',
                  border: `1px solid ${isSelected ? 'rgba(239, 68, 68, 0.6)' : 'var(--border)'}`,
                  boxShadow: isSelected ? '0 0 0 2px rgba(239, 68, 68, 0.25)' : undefined,
                  borderRadius: 12,
                  padding: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  transition: 'all 0.2s ease',
                  position: 'relative',
                }}
              >
                {/* Top Row: Title, Tag, and Actions */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <div
                      onClick={() => setPlayingVideo(vid)}
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 10,
                        background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.2), rgba(168, 85, 247, 0.2))',
                        border: '1px solid rgba(99, 102, 241, 0.4)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        color: 'var(--accent)',
                        flexShrink: 0,
                        transition: 'transform 0.15s ease',
                      }}
                      onMouseOver={e => (e.currentTarget.style.transform = 'scale(1.08)')}
                      onMouseOut={e => (e.currentTarget.style.transform = 'scale(1.0)')}
                      title="Click to play video"
                    >
                      <Play size={18} fill="currentColor" />
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span
                          onClick={() => setPlayingVideo(vid)}
                          style={{
                            fontSize: 14,
                            fontWeight: 700,
                            color: 'var(--text-primary)',
                            cursor: 'pointer',
                          }}
                        >
                          {vid.title || vid.fileName}
                        </span>
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '1px 6px',
                            borderRadius: 4,
                            background: vid.fileName.toLowerCase().endsWith('.mov')
                              ? 'rgba(245, 158, 11, 0.2)'
                              : 'rgba(99, 102, 241, 0.2)',
                            color: vid.fileName.toLowerCase().endsWith('.mov') ? '#fbbf24' : '#818cf8',
                          }}
                        >
                          {vid.fileName.toLowerCase().endsWith('.mov') ? 'MOV' : 'MP4'}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                        {vid.fileName}
                      </div>
                    </div>
                  </div>

                  {/* Actions buttons */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => setPlayingVideo(vid)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '6px 14px',
                        borderRadius: 8,
                        background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
                        border: 'none',
                        color: '#ffffff',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                        boxShadow: '0 2px 8px rgba(99, 102, 241, 0.35)',
                        transition: 'opacity 0.15s ease',
                      }}
                      onMouseOver={e => (e.currentTarget.style.opacity = '0.9')}
                      onMouseOut={e => (e.currentTarget.style.opacity = '1')}
                    >
                      <Play size={13} fill="#ffffff" /> Run Video
                    </button>

                    <a
                      href={streamUrl}
                      download={vid.fileName}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 32,
                        height: 32,
                        borderRadius: 8,
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border)',
                        color: 'var(--text-secondary)',
                        textDecoration: 'none',
                        transition: 'all 0.15s ease',
                      }}
                      title="Download Video"
                      onMouseOver={e => {
                        e.currentTarget.style.color = 'var(--text-primary)';
                        e.currentTarget.style.borderColor = 'var(--accent)';
                      }}
                      onMouseOut={e => {
                        e.currentTarget.style.color = 'var(--text-secondary)';
                        e.currentTarget.style.borderColor = 'var(--border)';
                      }}
                    >
                      <Download size={14} />
                    </a>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(vid.id, vid.fileName)}
                        disabled={deleteVideo.isPending}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border)',
                          color: '#ef4444',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                        title="Delete Video"
                        onMouseOver={e => {
                          e.currentTarget.style.background = 'rgba(239, 68, 68, 0.15)';
                          e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
                        }}
                        onMouseOut={e => {
                          e.currentTarget.style.background = 'var(--bg-card)';
                          e.currentTarget.style.borderColor = 'var(--border)';
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}

                    {canDelete && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedVideoIds(prev =>
                            prev.includes(vid.id) ? prev.filter(id => id !== vid.id) : [...prev, vid.id]
                          );
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          background: isSelected ? 'var(--accent, #6366f1)' : 'var(--bg-card)',
                          border: `1.5px solid ${isSelected ? 'var(--accent, #6366f1)' : 'var(--border)'}`,
                          color: isSelected ? '#ffffff' : 'var(--text-muted)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                        title={isSelected ? 'Deselect Video' : 'Select Video'}
                      >
                        {isSelected ? <Check size={16} strokeWidth={3} /> : <Square size={14} />}
                      </button>
                    )}
                  </div>
                </div>

                {/* Metadata Details Row */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    fontSize: 12,
                    color: 'var(--text-muted)',
                    flexWrap: 'wrap',
                    paddingTop: 8,
                    borderTop: '1px solid rgba(255, 255, 255, 0.04)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <User size={13} color="var(--accent)" />
                    <span>Uploaded by:</span>
                    <strong style={{ color: 'var(--text-primary)' }}>{vid.uploadedBy?.name || 'Employee'}</strong>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Calendar size={13} />
                    <span>
                      {new Date(vid.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <HardDrive size={13} />
                    <span>{formatFileSize(vid.fileSize)}</span>
                  </div>
                </div>

                {/* Optional Submission Notes */}
                {vid.notes && (
                  <div
                    style={{
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                      padding: '8px 12px',
                      fontSize: 12,
                      color: 'var(--text-secondary)',
                      lineHeight: 1.45,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#818cf8', fontWeight: 600, marginBottom: 2 }}>
                      <MessageSquare size={12} /> Notes from Editor:
                    </div>
                    {vid.notes}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Form Box */}
      {canUpload && (
        <form
          onSubmit={handleUploadSubmit}
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 14,
            padding: 18,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
            <Upload size={16} color="var(--accent)" /> Upload New Video (.mp4 / .mov)
          </div>

          {/* Drag & Drop File Upload Area */}
          <div
            onDragOver={e => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            style={{
              padding: '24px 16px',
              border: `2px dashed ${dragOver ? 'var(--accent)' : 'var(--border)'}`,
              borderRadius: 12,
              background: dragOver ? 'rgba(99, 102, 241, 0.08)' : 'var(--bg-input)',
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".mp4,.mov,video/mp4,video/quicktime"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />

            {selectedFiles.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  <CheckCircle2 size={24} color="#22c55e" />
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                    {selectedFiles.length} {selectedFiles.length === 1 ? 'Video' : 'Videos'} Selected
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    ({formatFileSize(selectedFiles.reduce((acc, f) => acc + f.size, 0))})
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 8,
                    justifyContent: 'center',
                    maxHeight: 180,
                    overflowY: 'auto',
                    padding: '4px',
                  }}
                  onClick={e => e.stopPropagation()}
                >
                  {selectedFiles.map((file, idx) => (
                    <div
                      key={`${file.name}_${file.size}_${idx}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '5px 10px',
                        background: 'rgba(99, 102, 241, 0.12)',
                        border: '1px solid rgba(99, 102, 241, 0.3)',
                        borderRadius: 20,
                        fontSize: 12,
                        color: 'var(--text-primary)',
                      }}
                    >
                      <FileVideo size={14} color="#818cf8" />
                      <span style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {file.name}
                      </span>
                      <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                        {formatFileSize(file.size)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeSelectedFile(idx);
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: 16,
                          height: 16,
                          borderRadius: '50%',
                          background: 'rgba(255, 255, 255, 0.15)',
                          border: 'none',
                          color: 'var(--text-muted)',
                          cursor: 'pointer',
                          padding: 0,
                          marginLeft: 2,
                        }}
                        title="Remove file"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  ))}
                </div>

                <div style={{ fontSize: 11, color: 'var(--accent)', marginTop: 2 }}>
                  + Click or drop more files to add to this batch
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <Upload size={28} style={{ color: 'var(--accent)', opacity: 0.8 }} />
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                  Click to select or drag & drop multiple video files
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  Supported formats: <strong>.mp4</strong> and <strong>.mov</strong> (Select multiple at once)
                </div>
              </div>
            )}
          </div>

          {/* Title & Notes input fields */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Video Title / Version {selectedFiles.length > 1 && '(Optional prefix)'}
              </label>
              <input
                type="text"
                value={videoTitle}
                onChange={e => setVideoTitle(e.target.value)}
                placeholder={selectedFiles.length > 1 ? "e.g. Campaign Reel" : "e.g. Final Cut v1, Teaser Draft"}
                style={{
                  width: '100%',
                  marginTop: 4,
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-primary)',
                  fontSize: 13,
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Revision Notes (Optional)
              </label>
              <input
                type="text"
                value={videoNotes}
                onChange={e => setVideoNotes(e.target.value)}
                placeholder="e.g. Added background music and sound effects"
                style={{
                  width: '100%',
                  marginTop: 4,
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-primary)',
                  fontSize: 13,
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>

          {/* Error / Success Feedback */}
          {uploadError && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 14px',
                borderRadius: 8,
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#ef4444',
                fontSize: 12,
              }}
            >
              <AlertCircle size={15} flex-shrink={0} /> {uploadError}
            </div>
          )}

          {uploadSuccess && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 14px',
                borderRadius: 8,
                background: 'rgba(34, 197, 94, 0.1)',
                border: '1px solid rgba(34, 197, 94, 0.3)',
                color: '#22c55e',
                fontSize: 12,
              }}
            >
              <CheckCircle2 size={15} flex-shrink={0} /> {uploadSuccess}
            </div>
          )}

          {/* Submit button */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
            <button
              type="submit"
              disabled={selectedFiles.length === 0 || uploadVideo.isPending}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '9px 20px',
                borderRadius: 8,
                background: selectedFiles.length === 0 || uploadVideo.isPending ? 'var(--border)' : 'var(--accent)',
                border: 'none',
                color: '#ffffff',
                fontSize: 13,
                fontWeight: 700,
                cursor: selectedFiles.length === 0 || uploadVideo.isPending ? 'not-allowed' : 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {uploadVideo.isPending ? (
                <>
                  <Loader2 size={15} style={{ animation: 'spin 0.8s linear infinite' }} /> Uploading {selectedFiles.length} {selectedFiles.length === 1 ? 'Video' : 'Videos'}...
                </>
              ) : (
                <>
                  <Upload size={15} /> Upload {selectedFiles.length > 1 ? `${selectedFiles.length} Videos` : 'Video Deliverable'}
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
