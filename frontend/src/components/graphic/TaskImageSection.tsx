import React, { useState, useRef } from 'react';
import { Task, TaskImage } from '../../types/task';
import { useUploadTaskImage, useDeleteTaskImage, useBulkDeleteTaskImages } from '../../hooks/useTasks';
import { useAuth } from '../../context/AuthContext';
import { ImageLightboxModal } from './ImageLightboxModal';
import {
  Image as ImageIcon,
  Upload,
  Eye,
  Trash2,
  Download,
  AlertCircle,
  CheckCircle2,
  Loader2,
  User,
  Calendar,
  HardDrive,
  MessageSquare,
  Camera,
  Layers,
  Sparkles,
  X,
  CheckSquare,
  Square,
  Check
} from 'lucide-react';
import { getImageStreamUrl } from '../../api/taskApi';

interface TaskImageSectionProps {
  task: Task;
  onImageUpdated?: () => void;
}

export function TaskImageSection({ task }: TaskImageSectionProps) {
  const { user } = useAuth();
  const uploadImage = useUploadTaskImage();
  const deleteImage = useDeleteTaskImage();
  const bulkDeleteImages = useBulkDeleteTaskImages();

  const [selectedImageIds, setSelectedImageIds] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [imageTitle, setImageTitle] = useState('');
  const [imageNotes, setImageNotes] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [previewingImage, setPreviewingImage] = useState<TaskImage | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const images: TaskImage[] = task.images || [];
  const isGraphicDept = Boolean(task.assignedDepartment?.name?.toLowerCase().includes('graphic'));

  // Strict guard: Graphic department only!
  if (!isGraphicDept) {
    return null;
  }

  const canUpload =
    user?.role === 'ADMIN' ||
    user?.role === 'SUPER_ADMIN' ||
    user?.role === 'DEPARTMENT_HEAD' ||
    (user?.role === 'EMPLOYEE' && (task.assignedEmployee?.id === user?.id || task.assignedEmployees?.some(e => e.id === user?.id) || isGraphicDept));

  const allowedExts = new Set([
    'jpg', 'jpeg', 'png', 'webp', 'svg', 'bmp', 'tif', 'tiff',
    'raw', 'dng', 'cr2', 'cr3', 'nef', 'arw', 'rw2', 'orf', 'pef',
    'psd', 'ai'
  ]);

  const validateAndAddFiles = (incoming: FileList | File[]) => {
    setUploadError(null);
    setUploadSuccess(null);
    const valid: File[] = [];
    const invalidNames: string[] = [];

    Array.from(incoming).forEach(file => {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (allowedExts.has(ext)) {
        valid.push(file);
      } else {
        invalidNames.push(file.name);
      }
    });

    if (invalidNames.length > 0) {
      setUploadError(
        `Skipped unsupported file(s): ${invalidNames.join(', ')}. Only JPEG, PNG, RAW, and design files are allowed.`
      );
    }

    if (valid.length > 0) {
      setSelectedFiles(prev => {
        const existingKeys = new Set(prev.map(f => `${f.name}_${f.size}`));
        const filteredNew = valid.filter(f => !existingKeys.has(`${f.name}_${f.size}`));
        const combined = [...prev, ...filteredNew];
        if (prev.length === 0 && combined.length === 1 && !imageTitle) {
          setImageTitle(combined[0].name.replace(/\.[^/.]+$/, ''));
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
      setUploadError('Please select at least one picture or graphic file.');
      return;
    }

    setUploadError(null);
    setUploadSuccess(null);

    const formData = new FormData();
    selectedFiles.forEach(file => {
      formData.append('images', file);
    });
    if (imageTitle.trim()) formData.append('title', imageTitle.trim());
    if (imageNotes.trim()) formData.append('notes', imageNotes.trim());

    try {
      await uploadImage.mutateAsync({ taskId: task.id, formData });
      setUploadSuccess(`Successfully uploaded ${selectedFiles.length} ${selectedFiles.length === 1 ? 'picture' : 'pictures / design assets'}!`);
      setSelectedFiles([]);
      setImageTitle('');
      setImageNotes('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err: any) {
      setUploadError(err.response?.data?.message || err.message || 'Failed to upload picture');
    }
  };

  const handleDelete = async (imageId: string, fileName: string) => {
    if (!window.confirm(`Are you sure you want to delete "${fileName}"?`)) return;
    try {
      await deleteImage.mutateAsync({ taskId: task.id, imageId });
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete picture');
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
      {/* Lightbox Modal when an image is clicked */}
      <ImageLightboxModal
        image={previewingImage}
        taskTitle={task.title}
        onClose={() => setPreviewingImage(null)}
      />

      {/* Graphic Deliverables Section Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 18px',
          background: 'rgba(236, 72, 153, 0.08)',
          border: '1px solid rgba(236, 72, 153, 0.25)',
          borderRadius: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(236, 72, 153, 0.3)',
            }}
          >
            <ImageIcon size={18} color="#ffffff" />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
              Graphic Work & Deliverables
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Upload and review final pictures (JPEG, PNG) and RAW camera / PSD assets
            </div>
          </div>
        </div>

        <span
          style={{
            fontSize: 12,
            fontWeight: 700,
            padding: '3px 10px',
            borderRadius: 99,
            background: images.length > 0 ? 'rgba(236, 72, 153, 0.15)' : 'rgba(255, 255, 255, 0.06)',
            color: images.length > 0 ? '#f472b6' : 'var(--text-muted)',
            border: `1px solid ${images.length > 0 ? 'rgba(236, 72, 153, 0.3)' : 'var(--border)'}`,
          }}
        >
          {images.length} {images.length === 1 ? 'Deliverable' : 'Deliverables'}
        </span>
      </div>

      {/* Bulk Controls (Admin, Team Lead & Assigned Employees) */}
      {(() => {
        const isPrivileged = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' || user?.role === 'DEPARTMENT_HEAD';
        const isAssigned = (task as any).assignedEmployeeId === user?.id ||
          task.assignedEmployee?.id === user?.id ||
          Boolean(task.assignedEmployees && task.assignedEmployees.some(e => e.id === user?.id)) ||
          Boolean(user?.departmentId && ((task as any).assignedDepartmentId === user?.departmentId || task.assignedDepartment?.id === user?.departmentId));
        const canDeleteImage = (img: TaskImage) => isPrivileged || img.uploadedBy?.id === user?.id || isAssigned;
        const deletableImages = images.filter(canDeleteImage);

        if (deletableImages.length === 0) return null;

        const allSelected = deletableImages.length > 0 && deletableImages.every(img => selectedImageIds.includes(img.id));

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
              <span>Uploaded Pictures ({images.length})</span>
              {selectedImageIds.length > 0 && (
                <span
                  style={{
                    fontSize: 11,
                    padding: '2px 8px',
                    borderRadius: 99,
                    background: 'rgba(236, 72, 153, 0.2)',
                    color: '#f472b6',
                    border: '1px solid rgba(236, 72, 153, 0.3)',
                    fontWeight: 700,
                  }}
                >
                  {selectedImageIds.length} selected
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {/* Select All / Deselect All Toggle */}
              <button
                type="button"
                id="select-all-images-btn"
                onClick={() => {
                  if (allSelected) {
                    setSelectedImageIds([]);
                  } else {
                    setSelectedImageIds(deletableImages.map(img => img.id));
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
                    <CheckSquare size={13} color="#ec4899" /> Deselect All
                  </>
                ) : (
                  <>
                    <Square size={13} /> Select All ({deletableImages.length})
                  </>
                )}
              </button>

              {/* Delete Selected */}
              {selectedImageIds.length > 0 && (
                <button
                  type="button"
                  id="delete-selected-images-btn"
                  disabled={bulkDeleteImages.isPending}
                  onClick={async () => {
                    if (window.confirm(`Are you sure you want to delete ${selectedImageIds.length} selected picture(s)? This will permanently delete them from the database and storage.`)) {
                      await bulkDeleteImages.mutateAsync({
                        taskId: task.id,
                        payload: { imageIds: selectedImageIds },
                      });
                      setSelectedImageIds([]);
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
                    cursor: bulkDeleteImages.isPending ? 'not-allowed' : 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {bulkDeleteImages.isPending ? (
                    <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
                  ) : (
                    <Trash2 size={13} />
                  )}
                  Delete Selected ({selectedImageIds.length})
                </button>
              )}

              {/* Delete All Pictures */}
              <button
                type="button"
                id="delete-all-images-btn"
                disabled={bulkDeleteImages.isPending}
                onClick={async () => {
                  if (window.confirm(`Are you sure you want to delete all ${deletableImages.length} picture(s) at once? This will permanently delete them from the database and file structure.`)) {
                    await bulkDeleteImages.mutateAsync({
                      taskId: task.id,
                      payload: isPrivileged ? { all: true } : { imageIds: deletableImages.map(img => img.id) },
                    });
                    setSelectedImageIds([]);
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
                  cursor: bulkDeleteImages.isPending ? 'not-allowed' : 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {bulkDeleteImages.isPending ? (
                  <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
                ) : (
                  <Trash2 size={13} />
                )}
                Delete All ({images.length})
              </button>
            </div>
          </div>
        );
      })()}

      {/* Deliverables Gallery */}
      {images.length === 0 ? (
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
          <ImageIcon size={40} style={{ opacity: 0.5, marginBottom: 10, color: '#ec4899' }} />
          <h4 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
            No Graphic Pictures Uploaded Yet
          </h4>
          <p style={{ fontSize: 13, maxWidth: 440, margin: '0 auto' }}>
            Employees in Graphic Designing can upload their pictures in <strong>JPEG</strong>, <strong>PNG</strong>, or <strong>RAW</strong> format below for review.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: 14,
          }}
        >
          {images.map((img) => {
            const isAuthor = user?.id === img.uploadedBy?.id;
            const isPrivileged = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' || user?.role === 'DEPARTMENT_HEAD';
            const isAssigned = (task as any).assignedEmployeeId === user?.id ||
              task.assignedEmployee?.id === user?.id ||
              Boolean(task.assignedEmployees && task.assignedEmployees.some(e => e.id === user?.id)) ||
              Boolean(user?.departmentId && ((task as any).assignedDepartmentId === user?.departmentId || task.assignedDepartment?.id === user?.departmentId));
            const canDelete = isAuthor || isPrivileged || isAssigned;
            const isSelected = selectedImageIds.includes(img.id);
            const streamUrl = getImageStreamUrl(img.fileUrl);
            const ext = img.fileName.split('.').pop()?.toLowerCase() || '';
            const isWebImage = ['jpg', 'jpeg', 'png', 'webp', 'svg', 'bmp'].includes(ext);
            const isRaw = ['raw', 'dng', 'cr2', 'cr3', 'nef', 'arw', 'rw2'].includes(ext);

            return (
              <div
                key={img.id}
                style={{
                  background: isSelected ? 'rgba(236, 72, 153, 0.05)' : 'var(--bg-input)',
                  border: `1px solid ${isSelected ? 'rgba(236, 72, 153, 0.7)' : 'var(--border)'}`,
                  boxShadow: isSelected ? '0 0 0 2px rgba(236, 72, 153, 0.3)' : '0 4px 14px rgba(0,0,0,0.2)',
                  borderRadius: 12,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'all 0.2s ease',
                }}
              >
                {/* Visual Thumbnail Area */}
                <div
                  onClick={() => setPreviewingImage(img)}
                  style={{
                    height: 140,
                    background: '#070a13',
                    position: 'relative',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                  }}
                >
                  {isWebImage ? (
                    <img
                      src={streamUrl}
                      alt={img.title || img.fileName}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        transition: 'transform 0.3s ease',
                      }}
                      onMouseOver={e => (e.currentTarget.style.transform = 'scale(1.05)')}
                      onMouseOut={e => (e.currentTarget.style.transform = 'scale(1.0)')}
                    />
                  ) : (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 6,
                        color: isRaw ? '#f472b6' : '#60a5fa',
                      }}
                    >
                      {isRaw ? <Camera size={36} /> : <Layers size={36} />}
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          background: 'rgba(255,255,255,0.08)',
                          padding: '2px 8px',
                          borderRadius: 4,
                        }}
                      >
                        {ext.toUpperCase()} File
                      </span>
                    </div>
                  )}

                  {/* Checkbox on Top Left */}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedImageIds(prev =>
                          prev.includes(img.id) ? prev.filter(id => id !== img.id) : [...prev, img.id]
                        );
                      }}
                      title={isSelected ? "Deselect picture" : "Select picture"}
                      style={{
                        position: 'absolute',
                        top: 8,
                        left: 8,
                        zIndex: 10,
                        width: 26,
                        height: 26,
                        borderRadius: 6,
                        background: isSelected ? '#ec4899' : 'rgba(0, 0, 0, 0.65)',
                        backdropFilter: 'blur(4px)',
                        border: `1.5px solid ${isSelected ? '#ec4899' : 'rgba(255, 255, 255, 0.4)'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#ffffff',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {isSelected && <Check size={15} strokeWidth={3} />}
                    </button>
                  )}

                  {/* Format Pill on Top Right */}
                  <span
                    style={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      fontSize: 10,
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      padding: '2px 6px',
                      borderRadius: 4,
                      background: 'rgba(0, 0, 0, 0.75)',
                      backdropFilter: 'blur(4px)',
                      color: isRaw ? '#f472b6' : '#ffffff',
                      border: '1px solid rgba(255,255,255,0.15)',
                    }}
                  >
                    {ext.toUpperCase()}
                  </span>

                  {/* Quick Preview Hover Overlay */}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'rgba(0, 0, 0, 0.45)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: 0,
                      transition: 'opacity 0.2s ease',
                      color: '#ffffff',
                      fontSize: 12,
                      fontWeight: 700,
                      gap: 6,
                    }}
                    onMouseOver={e => (e.currentTarget.style.opacity = '1')}
                    onMouseOut={e => (e.currentTarget.style.opacity = '0')}
                  >
                    <Eye size={16} /> View Image
                  </div>
                </div>

                {/* Card Content & Details */}
                <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                  <div>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                      title={img.title || img.fileName}
                    >
                      {img.title || img.fileName}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                      <HardDrive size={11} /> {formatFileSize(img.fileSize)}
                      <span>•</span>
                      <span>By {img.uploadedBy?.name || 'Designer'}</span>
                    </div>
                  </div>

                  {img.notes && (
                    <div
                      style={{
                        fontSize: 11,
                        color: 'var(--text-secondary)',
                        background: 'rgba(255,255,255,0.02)',
                        padding: '6px 8px',
                        borderRadius: 6,
                        border: '1px solid var(--border)',
                        lineHeight: 1.35,
                      }}
                    >
                      {img.notes}
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 'auto', paddingTop: 6 }}>
                    <button
                      type="button"
                      onClick={() => setPreviewingImage(img)}
                      style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 5,
                        padding: '6px 10px',
                        borderRadius: 6,
                        background: 'rgba(236, 72, 153, 0.15)',
                        border: '1px solid rgba(236, 72, 153, 0.3)',
                        color: '#f472b6',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                      }}
                    >
                      <Eye size={12} /> View
                    </button>

                    <a
                      href={streamUrl}
                      download={img.fileName}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '6px 10px',
                        borderRadius: 6,
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border)',
                        color: 'var(--text-primary)',
                        textDecoration: 'none',
                        cursor: 'pointer',
                      }}
                      title="Download File"
                    >
                      <Download size={13} />
                    </a>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(img.id, img.fileName)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '6px 10px',
                          borderRadius: 6,
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border)',
                          color: '#ef4444',
                          cursor: 'pointer',
                        }}
                        title="Delete Picture"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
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
            <Upload size={16} color="#ec4899" /> Upload New Graphic Work (.jpeg / .png / .raw / .psd)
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
              border: `2px dashed ${dragOver ? '#ec4899' : 'var(--border)'}`,
              borderRadius: 12,
              background: dragOver ? 'rgba(236, 72, 153, 0.08)' : 'var(--bg-input)',
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.webp,.svg,.bmp,.tif,.tiff,.raw,.dng,.cr2,.cr3,.nef,.arw,.psd,.ai"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />

            {selectedFiles.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  <CheckCircle2 size={24} color="#22c55e" />
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                    {selectedFiles.length} {selectedFiles.length === 1 ? 'Asset / Picture' : 'Assets / Pictures'} Selected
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
                  {selectedFiles.map((file, idx) => {
                    const ext = file.name.split('.').pop()?.toLowerCase();
                    const isRaw = ['raw', 'dng', 'cr2', 'cr3', 'nef', 'arw'].includes(ext || '');
                    const isDesign = ['psd', 'ai'].includes(ext || '');
                    return (
                      <div
                        key={`${file.name}_${file.size}_${idx}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '5px 10px',
                          background: isRaw
                            ? 'rgba(234, 179, 8, 0.12)'
                            : isDesign
                              ? 'rgba(168, 85, 247, 0.12)'
                              : 'rgba(236, 72, 153, 0.12)',
                          border: `1px solid ${isRaw
                              ? 'rgba(234, 179, 8, 0.3)'
                              : isDesign
                                ? 'rgba(168, 85, 247, 0.3)'
                                : 'rgba(236, 72, 153, 0.3)'
                            }`,
                          borderRadius: 20,
                          fontSize: 12,
                          color: 'var(--text-primary)',
                        }}
                      >
                        <ImageIcon size={14} color="#ec4899" />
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
                    );
                  })}
                </div>

                <div style={{ fontSize: 11, color: '#ec4899', marginTop: 2 }}>
                  + Click or drop more files to add to this batch
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <Upload size={28} style={{ color: '#ec4899', opacity: 0.8 }} />
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                  Click to select or drag & drop multiple pictures / assets
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  Supported formats: <strong>JPEG</strong>, <strong>PNG</strong>, and <strong>RAW</strong> (.raw, .dng, .cr2, .nef, .arw, .psd, .ai) (Select multiple at once)
                </div>
              </div>
            )}
          </div>

          {/* Title & Notes input fields */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Picture Title / Deliverable Version {selectedFiles.length > 1 && '(Optional prefix)'}
              </label>
              <input
                type="text"
                value={imageTitle}
                onChange={e => setImageTitle(e.target.value)}
                placeholder={selectedFiles.length > 1 ? "e.g. Social Campaign Graphic" : "e.g. Final Logo Vector, Hero Banner 4K"}
                style={{
                  width: '100%',
                  marginTop: 6,
                  padding: '9px 12px',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  color: 'var(--text-primary)',
                  fontSize: 13,
                  outline: 'none',
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Designer Notes (Optional)
              </label>
              <input
                type="text"
                value={imageNotes}
                onChange={e => setImageNotes(e.target.value)}
                placeholder="e.g. Exported with transparent background"
                style={{
                  width: '100%',
                  marginTop: 6,
                  padding: '9px 12px',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  color: 'var(--text-primary)',
                  fontSize: 13,
                  outline: 'none',
                }}
              />
            </div>
          </div>

          {/* Feedback messages */}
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
              disabled={selectedFiles.length === 0 || uploadImage.isPending}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '9px 20px',
                borderRadius: 8,
                background: selectedFiles.length === 0 || uploadImage.isPending ? 'var(--border)' : 'linear-gradient(135deg, #ec4899, #8b5cf6)',
                border: 'none',
                color: '#ffffff',
                fontSize: 13,
                fontWeight: 700,
                cursor: selectedFiles.length === 0 || uploadImage.isPending ? 'not-allowed' : 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {uploadImage.isPending ? (
                <>
                  <Loader2 size={15} style={{ animation: 'spin 0.8s linear infinite' }} /> Uploading {selectedFiles.length} {selectedFiles.length === 1 ? 'Picture' : 'Pictures'}...
                </>
              ) : (
                <>
                  <Upload size={15} /> Upload {selectedFiles.length > 1 ? `${selectedFiles.length} Pictures / Assets` : 'Graphic Deliverable'}
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
