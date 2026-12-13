import React, { useState, useRef } from 'react';
import { Task, TaskDocument } from '../../types/task';
import { useUploadTaskDocument, useDeleteTaskDocument, useBulkDeleteTaskDocuments } from '../../hooks/useTasks';
import { useAuth } from '../../context/AuthContext';
import {
  FileText,
  Presentation,
  Upload,
  Trash2,
  Download,
  AlertCircle,
  CheckCircle2,
  Loader2,
  User,
  Calendar,
  HardDrive,
  MessageSquare,
  FileCheck,
  ExternalLink,
  X,
  FileSpreadsheet,
  Info,
  CheckSquare,
  Square,
  Check
} from 'lucide-react';
import { getDocumentDownloadUrl } from '../../api/taskApi';

interface TaskDocumentSectionProps {
  task: Task;
  onDocumentUpdated?: () => void;
}

export function TaskDocumentSection({ task }: TaskDocumentSectionProps) {
  const { user } = useAuth();
  const uploadDocument = useUploadTaskDocument();
  const deleteDocument = useDeleteTaskDocument();
  const bulkDeleteDocs = useBulkDeleteTaskDocuments();

  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [docTitle, setDocTitle] = useState('');
  const [docNotes, setDocNotes] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [inspectingDoc, setInspectingDoc] = useState<TaskDocument | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const documents: TaskDocument[] = task.documents || [];
  const deptName = task.assignedDepartment?.name?.toLowerCase() || '';
  const isDocDept =
    deptName.includes('social') ||
    deptName.includes('socail') ||
    deptName.includes('seo') ||
    deptName.includes('develop') ||
    deptName.includes('content');

  // Guard: Social Media, SEO, Development, and Content Writing departments only!
  if (!isDocDept) {
    return null;
  }

  const isAssignedEmployee = user?.role === 'EMPLOYEE' && (
    (task as any).assignedEmployeeId === user?.id ||
    task.assignedEmployee?.id === user?.id ||
    Boolean(task.assignedEmployees && task.assignedEmployees.some(e => e.id === user?.id)) ||
    Boolean(user?.departmentId && ((task as any).assignedDepartmentId === user?.departmentId || task.assignedDepartment?.id === user?.departmentId))
  );
  const isPrivileged = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' || user?.role === 'DEPARTMENT_HEAD';
  const canUpload = isPrivileged || isAssignedEmployee;
  const canDelete = (doc: TaskDocument) => isPrivileged || doc.uploadedBy?.id === user?.id || isAssignedEmployee;

  const allowedDocExts = new Set([
    'doc', 'docx', 'dot', 'dotx',
    'ppt', 'pptx', 'pps', 'ppsx', 'pot', 'potx'
  ]);

  const getDocType = (fileName?: string | null): 'WORD' | 'PPT' => {
    if (!fileName) return 'WORD';
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    if (['ppt', 'pptx', 'pps', 'ppsx', 'pot', 'potx'].includes(ext)) {
      return 'PPT';
    }
    return 'WORD';
  };

  const formatFileSize = (bytes?: number | null) => {
    if (!bytes || bytes <= 0) return 'Unknown size';
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    const mb = kb / 1024;
    return `${mb.toFixed(2)} MB`;
  };

  const validateAndAddFiles = (incoming: FileList | File[]) => {
    setUploadError(null);
    setUploadSuccess(null);
    const valid: File[] = [];
    const invalidNames: string[] = [];

    Array.from(incoming).forEach(file => {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (allowedDocExts.has(ext)) {
        valid.push(file);
      } else {
        invalidNames.push(file.name);
      }
    });

    if (invalidNames.length > 0) {
      setUploadError(
        `Skipped unsupported file(s): ${invalidNames.join(', ')}. Only Word (.doc, .docx) and PowerPoint (.ppt, .pptx) files are allowed.`
      );
    }

    if (valid.length > 0) {
      setSelectedFiles(prev => {
        const existingKeys = new Set(prev.map(f => `${f.name}_${f.size}`));
        const filteredNew = valid.filter(f => !existingKeys.has(`${f.name}_${f.size}`));
        const combined = [...prev, ...filteredNew];
        if (prev.length === 0 && combined.length === 1 && !docTitle) {
          setDocTitle(combined[0].name.replace(/\.[^/.]+$/, ''));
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
      setUploadError('Please select at least one Word or PowerPoint document file.');
      return;
    }

    setUploadError(null);
    setUploadSuccess(null);

    const formData = new FormData();
    selectedFiles.forEach(file => {
      formData.append('documents', file);
    });
    if (docTitle.trim()) {
      formData.append('title', docTitle.trim());
    }
    if (docNotes.trim()) {
      formData.append('notes', docNotes.trim());
    }

    try {
      await uploadDocument.mutateAsync({ taskId: task.id, formData });
      setUploadSuccess(`Successfully uploaded ${selectedFiles.length} ${selectedFiles.length === 1 ? 'document' : 'documents'}!`);
      setSelectedFiles([]);
      setDocTitle('');
      setDocNotes('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to upload document.';
      setUploadError(msg);
    }
  };

  const handleDelete = async (doc: TaskDocument) => {
    const isOwner = doc.uploadedBy?.id === user?.id;
    if (!isPrivileged && !isOwner) {
      alert('You can only delete documents that you uploaded.');
      return;
    }

    if (window.confirm(`Are you sure you want to delete "${doc.title || doc.fileName}"?`)) {
      try {
        await deleteDocument.mutateAsync({ taskId: task.id, documentId: doc.id });
      } catch (err: any) {
        alert(err.response?.data?.message || 'Failed to delete document.');
      }
    }
  };

  const wordDocsCount = documents.filter(d => getDocType(d.fileName) === 'WORD').length;
  const pptDocsCount = documents.filter(d => getDocType(d.fileName) === 'PPT').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Upload Box / Card */}
      <div
        style={{
          background: 'var(--bg-input)',
          border: '1px solid var(--border)',
          borderRadius: 14,
          padding: 20,
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.25)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.2), rgba(59, 130, 246, 0.2))',
                border: '1px solid rgba(6, 182, 212, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FileCheck size={18} color="#06b6d4" />
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                {task.assignedDepartment?.name ? `${task.assignedDepartment.name} Deliverables Upload` : 'Document Deliverables Upload'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Upload Word documents (.doc, .docx) & PowerPoint presentations (.ppt, .pptx)
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11,
                fontWeight: 700,
                padding: '4px 8px',
                borderRadius: 6,
                background: 'rgba(37, 99, 235, 0.15)',
                color: '#60a5fa',
                border: '1px solid rgba(37, 99, 235, 0.3)',
              }}
            >
              <FileText size={12} /> Word
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11,
                fontWeight: 700,
                padding: '4px 8px',
                borderRadius: 6,
                background: 'rgba(234, 88, 12, 0.15)',
                color: '#fb923c',
                border: '1px solid rgba(234, 88, 12, 0.3)',
              }}
            >
              <Presentation size={12} /> PowerPoint
            </span>
          </div>
        </div>

        {!canUpload ? (
          <div
            style={{
              padding: 16,
              borderRadius: 10,
              background: 'rgba(234, 179, 8, 0.08)',
              border: '1px solid rgba(234, 179, 8, 0.25)',
              color: '#eab308',
              fontSize: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <Info size={18} style={{ flexShrink: 0 }} />
            <div>
              <strong>Employee Upload Restricted:</strong> Only employees assigned to this task or department team leads can upload deliverables.
            </div>
          </div>
        ) : (
          <form onSubmit={handleUploadSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Drop Zone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              style={{
                border: `2px dashed ${dragOver ? '#06b6d4' : selectedFiles.length > 0 ? '#22c55e' : 'var(--border)'}`,
                borderRadius: 12,
                padding: '24px 20px',
                textAlign: 'center',
                cursor: 'pointer',
                background: dragOver
                  ? 'rgba(6, 182, 212, 0.08)'
                  : selectedFiles.length > 0
                    ? 'rgba(34, 197, 94, 0.06)'
                    : 'rgba(255, 255, 255, 0.01)',
                transition: 'all 0.2s ease',
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".doc,.docx,.dot,.dotx,.ppt,.pptx,.pps,.ppsx,.pot,.potx"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />

              {selectedFiles.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                    <CheckCircle2 size={24} color="#22c55e" />
                    <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                      {selectedFiles.length} {selectedFiles.length === 1 ? 'Document' : 'Documents'} Selected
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
                      const isPpt = getDocType(file.name) === 'PPT';
                      return (
                        <div
                          key={`${file.name}_${file.size}_${idx}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '5px 10px',
                            background: isPpt
                              ? 'rgba(234, 88, 12, 0.12)'
                              : 'rgba(37, 99, 235, 0.12)',
                            border: `1px solid ${isPpt
                                ? 'rgba(234, 88, 12, 0.3)'
                                : 'rgba(37, 99, 235, 0.3)'
                              }`,
                            borderRadius: 20,
                            fontSize: 12,
                            color: 'var(--text-primary)',
                          }}
                        >
                          {isPpt ? (
                            <Presentation size={14} color="#fb923c" />
                          ) : (
                            <FileText size={14} color="#60a5fa" />
                          )}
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

                  <div style={{ fontSize: 11, color: '#06b6d4', marginTop: 2 }}>
                    + Click or drop more documents to add to this batch
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                  <Upload size={32} style={{ color: '#06b6d4', opacity: 0.85 }} />
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                    Click to select or drag & drop multiple PPT or Word documents
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    Accepted file formats: <strong>.docx</strong>, <strong>.doc</strong> (Word) and <strong>.pptx</strong>, <strong>.ppt</strong> (PowerPoint) (Select multiple at once)
                  </div>
                </div>
              )}
            </div>

            {/* Title & Notes fields */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Document Title / Deliverable Version {selectedFiles.length > 1 && '(Optional prefix)'}
                </label>
                <input
                  type="text"
                  value={docTitle}
                  onChange={e => setDocTitle(e.target.value)}
                  placeholder={selectedFiles.length > 1 ? "e.g. Campaign Pitch Deck" : "e.g. Weekly Social Media Deck, Content Pitch Copy"}
                  style={{
                    width: '100%',
                    marginTop: 6,
                    padding: '9px 12px',
                    background: 'var(--bg-card)',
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
                  Deliverable Notes (Optional)
                </label>
                <input
                  type="text"
                  value={docNotes}
                  onChange={e => setDocNotes(e.target.value)}
                  placeholder="e.g. Includes slides for IG, LinkedIn, & captions"
                  style={{
                    width: '100%',
                    marginTop: 6,
                    padding: '9px 12px',
                    background: 'var(--bg-card)',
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
                <AlertCircle size={15} style={{ flexShrink: 0 }} /> {uploadError}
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
                <CheckCircle2 size={15} style={{ flexShrink: 0 }} /> {uploadSuccess}
              </div>
            )}

            <button
              type="submit"
              disabled={selectedFiles.length === 0 || uploadDocument.isPending}
              style={{
                alignSelf: 'flex-start',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '9px 20px',
                borderRadius: 8,
                background: selectedFiles.length > 0 && !uploadDocument.isPending
                  ? 'linear-gradient(135deg, #06b6d4, #2563eb)'
                  : 'rgba(255, 255, 255, 0.05)',
                color: selectedFiles.length > 0 && !uploadDocument.isPending ? '#ffffff' : 'var(--text-muted)',
                border: 'none',
                fontSize: 13,
                fontWeight: 700,
                cursor: selectedFiles.length > 0 && !uploadDocument.isPending ? 'pointer' : 'not-allowed',
                boxShadow: selectedFiles.length > 0 && !uploadDocument.isPending ? '0 4px 14px rgba(6, 182, 212, 0.35)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              {uploadDocument.isPending ? (
                <>
                  <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} /> Uploading {selectedFiles.length} {selectedFiles.length === 1 ? 'Document' : 'Documents'}...
                </>
              ) : (
                <>
                  <Upload size={15} /> Upload {selectedFiles.length > 1 ? `${selectedFiles.length} Documents` : 'Deliverable'}
                </>
              )}
            </button>
          </form>
        )}
      </div>

      {/* Uploaded Documents List */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
              Uploaded Deliverables ({documents.length})
            </div>
            {documents.length > 0 && (
              <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', gap: 10 }}>
                {wordDocsCount > 0 && <span><strong>{wordDocsCount}</strong> Word {wordDocsCount === 1 ? 'doc' : 'docs'}</span>}
                {pptDocsCount > 0 && <span><strong>{pptDocsCount}</strong> PowerPoint {pptDocsCount === 1 ? 'deck' : 'decks'}</span>}
              </div>
            )}
          </div>

          {/* Multiple Selection & Delete Controls (Team Portal & Management) */}
          {(() => {
            const deletableDocs = documents.filter(canDelete);
            if (deletableDocs.length === 0) return null;
            const allSelected = deletableDocs.length > 0 && deletableDocs.every(d => selectedDocIds.includes(d.id));

            return (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {/* Select All Toggle */}
                <button
                  type="button"
                  id="select-all-docs-btn"
                  onClick={() => {
                    if (allSelected) {
                      setSelectedDocIds([]);
                    } else {
                      setSelectedDocIds(deletableDocs.map(d => d.id));
                    }
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '5px 11px',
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
                      <Square size={13} /> Select All ({deletableDocs.length})
                    </>
                  )}
                </button>

                {/* Delete Selected (when 1 or more selected) */}
                {selectedDocIds.length > 0 && (
                  <button
                    type="button"
                    id="delete-selected-docs-btn"
                    disabled={bulkDeleteDocs.isPending}
                    onClick={async () => {
                      if (window.confirm(`Are you sure you want to delete ${selectedDocIds.length} selected deliverable(s)? This will delete them from the database and file system.`)) {
                        await bulkDeleteDocs.mutateAsync({
                          taskId: task.id,
                          payload: { documentIds: selectedDocIds },
                        });
                        setSelectedDocIds([]);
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
                      cursor: bulkDeleteDocs.isPending ? 'not-allowed' : 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {bulkDeleteDocs.isPending ? (
                      <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
                    ) : (
                      <Trash2 size={13} />
                    )}
                    Delete Selected ({selectedDocIds.length})
                  </button>
                )}

                {/* Delete All Deliverables at once */}
                <button
                  type="button"
                  id="delete-all-docs-btn"
                  disabled={bulkDeleteDocs.isPending}
                  onClick={async () => {
                    if (window.confirm(`Are you sure you want to delete all ${deletableDocs.length} deliverable(s) at once? This will permanently delete them from the database and file structure.`)) {
                      await bulkDeleteDocs.mutateAsync({
                        taskId: task.id,
                        payload: isPrivileged ? { all: true } : { documentIds: deletableDocs.map(d => d.id) },
                      });
                      setSelectedDocIds([]);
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
                    cursor: bulkDeleteDocs.isPending ? 'not-allowed' : 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {bulkDeleteDocs.isPending ? (
                    <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
                  ) : (
                    <Trash2 size={13} />
                  )}
                  Delete All ({deletableDocs.length})
                </button>
              </div>
            );
          })()}
        </div>

        {documents.length === 0 ? (
          <div
            style={{
              padding: '36px 20px',
              textAlign: 'center',
              borderRadius: 12,
              background: 'rgba(255, 255, 255, 0.01)',
              border: '1px dashed var(--border)',
              color: 'var(--text-muted)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <FileText size={32} style={{ opacity: 0.35 }} />
            <div style={{ fontSize: 13, fontWeight: 600 }}>No documents uploaded yet</div>
            <div style={{ fontSize: 12 }}>
              Upload your PowerPoint presentation (.ppt, .pptx) or Word document (.doc, .docx) above.
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
            {documents.map(doc => {
              const docType = getDocType(doc.fileName);
              const isWord = docType === 'WORD';
              const ext = doc.fileName.split('.').pop()?.toUpperCase() || 'DOC';
              const downloadUrl = getDocumentDownloadUrl(doc.fileUrl);
              const isSelected = selectedDocIds.includes(doc.id);

              return (
                <div
                  key={doc.id}
                  style={{
                    background: isSelected ? 'rgba(239, 68, 68, 0.04)' : 'var(--bg-card)',
                    border: `1px solid ${isSelected ? 'rgba(239, 68, 68, 0.6)' : 'var(--border)'}`,
                    borderRadius: 12,
                    padding: 16,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 12,
                    boxShadow: isSelected ? '0 0 0 2px rgba(239, 68, 68, 0.25)' : '0 2px 10px rgba(0, 0, 0, 0.2)',
                    transition: 'border-color 0.15s ease, transform 0.15s ease',
                  }}
                  onMouseOver={e => {
                    if (!isSelected) {
                      e.currentTarget.style.borderColor = isWord ? 'rgba(37, 99, 235, 0.5)' : 'rgba(234, 88, 12, 0.5)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                    }
                  }}
                  onMouseOut={e => {
                    if (!isSelected) {
                      e.currentTarget.style.borderColor = 'var(--border)';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }
                  }}
                >
                  {/* Top: Icon + Title + Pill + Selection Checkbox */}
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 10,
                          background: isWord
                            ? 'linear-gradient(135deg, rgba(37, 99, 235, 0.2), rgba(30, 64, 175, 0.3))'
                            : 'linear-gradient(135deg, rgba(234, 88, 12, 0.2), rgba(194, 65, 12, 0.3))',
                          border: `1px solid ${isWord ? 'rgba(37, 99, 235, 0.4)' : 'rgba(234, 88, 12, 0.4)'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {isWord ? (
                          <FileText size={22} color="#60a5fa" />
                        ) : (
                          <Presentation size={22} color="#fb923c" />
                        )}
                      </div>

                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 800,
                              padding: '2px 6px',
                              borderRadius: 4,
                              background: isWord ? 'rgba(37, 99, 235, 0.25)' : 'rgba(234, 88, 12, 0.25)',
                              color: isWord ? '#93c5fd' : '#fed7aa',
                              border: `1px solid ${isWord ? 'rgba(37, 99, 235, 0.4)' : 'rgba(234, 88, 12, 0.4)'}`,
                            }}
                          >
                            {ext}
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {formatFileSize(doc.fileSize)}
                          </span>
                        </div>

                        <div
                          style={{
                            fontSize: 13,
                            fontWeight: 700,
                            color: 'var(--text-primary)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                          title={doc.title || doc.fileName}
                        >
                          {doc.title || doc.fileName}
                        </div>

                        <div
                          style={{
                            fontSize: 11,
                            color: 'var(--text-muted)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            marginTop: 1,
                          }}
                          title={doc.fileName}
                        >
                          {doc.fileName}
                        </div>
                      </div>
                    </div>

                    {/* Selection Checkbox */}
                    {canDelete(doc) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDocIds(prev =>
                            prev.includes(doc.id) ? prev.filter(id => id !== doc.id) : [...prev, doc.id]
                          );
                        }}
                        title={isSelected ? "Deselect" : "Select"}
                        style={{
                          background: isSelected ? 'var(--accent, #6366f1)' : 'rgba(255, 255, 255, 0.05)',
                          border: `1.5px solid ${isSelected ? 'var(--accent, #6366f1)' : 'var(--border)'}`,
                          borderRadius: 6,
                          width: 24,
                          height: 24,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          color: '#fff',
                          flexShrink: 0,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {isSelected && <Check size={14} strokeWidth={3} />}
                      </button>
                    )}
                  </div>

                  {/* Notes snippet if present */}
                  {doc.notes && (
                    <div
                      style={{
                        fontSize: 12,
                        color: 'var(--text-secondary)',
                        background: 'rgba(255, 255, 255, 0.02)',
                        padding: '6px 10px',
                        borderRadius: 6,
                        border: '1px solid var(--border)',
                        lineHeight: 1.4,
                      }}
                    >
                      {doc.notes}
                    </div>
                  )}

                  {/* Metadata info */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: 11,
                      color: 'var(--text-muted)',
                      paddingTop: 8,
                      borderTop: '1px solid var(--border)',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <User size={11} /> {doc.uploadedBy?.name || 'Employee'}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Calendar size={11} />
                      {new Date(doc.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>

                  {/* Action buttons */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                    <a
                      href={downloadUrl}
                      download={doc.fileName}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        flex: 1,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        padding: '7px 12px',
                        borderRadius: 6,
                        background: isWord ? '#1d4ed8' : '#c2410c',
                        color: '#ffffff',
                        fontSize: 12,
                        fontWeight: 700,
                        textDecoration: 'none',
                        transition: 'opacity 0.15s ease',
                      }}
                      onMouseOver={e => (e.currentTarget.style.opacity = '0.9')}
                      onMouseOut={e => (e.currentTarget.style.opacity = '1')}
                    >
                      <Download size={13} /> Download
                    </a>

                    <button
                      type="button"
                      onClick={() => setInspectingDoc(doc)}
                      title="View Details"
                      style={{
                        padding: '7px 10px',
                        borderRadius: 6,
                        background: 'var(--bg-input)',
                        color: 'var(--text-secondary)',
                        border: '1px solid var(--border)',
                        cursor: 'pointer',
                        fontSize: 12,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.15s',
                      }}
                      onMouseOver={e => {
                        e.currentTarget.style.color = 'var(--text-primary)';
                        e.currentTarget.style.borderColor = 'var(--accent)';
                      }}
                      onMouseOut={e => {
                        e.currentTarget.style.color = 'var(--text-secondary)';
                        e.currentTarget.style.borderColor = 'var(--border)';
                      }}
                    >
                      <Info size={14} />
                    </button>

                    {canDelete(doc) && (
                      <button
                        type="button"
                        onClick={() => handleDelete(doc)}
                        title="Delete Document"
                        style={{
                          padding: '7px 10px',
                          borderRadius: 6,
                          background: 'rgba(239, 68, 68, 0.1)',
                          color: '#ef4444',
                          border: '1px solid rgba(239, 68, 68, 0.25)',
                          cursor: 'pointer',
                          fontSize: 12,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'all 0.15s',
                        }}
                        onMouseOver={e => (e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)')}
                        onMouseOut={e => (e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)')}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Inspect Document Modal */}
      {inspectingDoc && (
        <div
          onClick={() => setInspectingDoc(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(5px)',
            zIndex: 10002,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 14,
              maxWidth: 500,
              width: '100%',
              padding: 24,
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.6)',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              fontFamily: 'var(--font)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {getDocType(inspectingDoc.fileName) === 'PPT' ? (
                  <Presentation size={24} color="#fb923c" />
                ) : (
                  <FileText size={24} color="#60a5fa" />
                )}
                <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
                  {inspectingDoc.title || inspectingDoc.fileName}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setInspectingDoc(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: 4,
                }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 12 }}>
              <div style={{ background: 'var(--bg-input)', padding: 10, borderRadius: 8, border: '1px solid var(--border)' }}>
                <div style={{ color: 'var(--text-muted)', marginBottom: 2 }}>File Type</div>
                <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {getDocType(inspectingDoc.fileName) === 'PPT' ? 'PowerPoint Presentation' : 'Word Document'} (.{inspectingDoc.fileName.split('.').pop()})
                </div>
              </div>

              <div style={{ background: 'var(--bg-input)', padding: 10, borderRadius: 8, border: '1px solid var(--border)' }}>
                <div style={{ color: 'var(--text-muted)', marginBottom: 2 }}>File Size</div>
                <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {formatFileSize(inspectingDoc.fileSize)}
                </div>
              </div>

              <div style={{ background: 'var(--bg-input)', padding: 10, borderRadius: 8, border: '1px solid var(--border)' }}>
                <div style={{ color: 'var(--text-muted)', marginBottom: 2 }}>Uploaded By</div>
                <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {inspectingDoc.uploadedBy?.name || 'Employee'}
                </div>
              </div>

              <div style={{ background: 'var(--bg-input)', padding: 10, borderRadius: 8, border: '1px solid var(--border)' }}>
                <div style={{ color: 'var(--text-muted)', marginBottom: 2 }}>Date & Time</div>
                <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {new Date(inspectingDoc.createdAt).toLocaleString()}
                </div>
              </div>
            </div>

            {inspectingDoc.notes && (
              <div style={{ background: 'var(--bg-input)', padding: 12, borderRadius: 8, border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>
                  Notes / Description
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  {inspectingDoc.notes}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
              <a
                href={getDocumentDownloadUrl(inspectingDoc.fileUrl)}
                download={inspectingDoc.fileName}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  flex: 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  padding: '10px 16px',
                  borderRadius: 8,
                  background: getDocType(inspectingDoc.fileName) === 'PPT'
                    ? 'linear-gradient(135deg, #ea580c, #c2410c)'
                    : 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                  color: '#ffffff',
                  fontSize: 13,
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                <Download size={15} /> Download Document
              </a>

              <button
                type="button"
                onClick={() => setInspectingDoc(null)}
                style={{
                  padding: '10px 16px',
                  borderRadius: 8,
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
