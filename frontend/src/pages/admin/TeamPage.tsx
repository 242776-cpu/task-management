import { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, Plus, X, Loader2, CheckCircle, AlertCircle, Mail, Lock, UserCog, ShieldCheck, Building, Trash2, Edit } from 'lucide-react';
import { fetchAllUsers, createUserApi, CreateUserData, User } from '../../api/userApi';
import { useAuth } from '../../context/AuthContext';
import { useDepartments } from '../../hooks/useDepartments';
import { useDeleteUser, useUpdateUser } from '../../hooks/useUsers';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  DEPARTMENT_HEAD: 'Team Lead',
  EMPLOYEE: 'Employee',
};

const ROLE_COLORS: Record<string, string> = {
  SUPER_ADMIN: '#ef4444',
  ADMIN: '#6366f1',
  DEPARTMENT_HEAD: '#f59e0b',
  EMPLOYEE: '#22c55e',
};

function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateUserData) => createUserApi(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] });
      qc.invalidateQueries({ queryKey: ['departments'] });
    },
  });
}

export function TeamPage() {
  const { activeUser } = useAuth();
  const isTeamLead = activeUser?.role === 'DEPARTMENT_HEAD';

  const { data: users, isLoading } = useQuery({ queryKey: ['users'], queryFn: fetchAllUsers });
  const { data: departments } = useDepartments();

  const ledDeptIds = useMemo(() => activeUser?.headedDepartments?.map(d => d.id) || [], [activeUser]);
  const visibleUsers = users?.filter(u => {
    if (isTeamLead) {
      return u.id === activeUser?.id || (u.departmentId && ledDeptIds.includes(u.departmentId));
    }
    return true;
  });

  const availableMemberDepartments = useMemo(() => {
    if (isTeamLead) {
      return (departments || []).filter(d => ledDeptIds.includes(d.id));
    }
    return departments || [];
  }, [departments, isTeamLead, ledDeptIds]);

  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'DEPARTMENT_HEAD' | 'EMPLOYEE' | 'ADMIN'>(isTeamLead ? 'EMPLOYEE' : 'DEPARTMENT_HEAD');
  const [departmentId, setDepartmentId] = useState<string>('');
  const [selectedLedDeptIds, setSelectedLedDeptIds] = useState<string[]>([]);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // Enforce Employee role and default department for Team Leads when creating
  useEffect(() => {
    if (isTeamLead && !editingUser) {
      setRole('EMPLOYEE');
      if (availableMemberDepartments.length > 0 && !departmentId) {
        setDepartmentId(availableMemberDepartments[0].id);
      }
    }
  }, [isTeamLead, showModal, editingUser, availableMemberDepartments, departmentId]);

  const resetForm = () => {
    setName('');
    setEmail('');
    setPassword('');
    setRole(isTeamLead ? 'EMPLOYEE' : 'DEPARTMENT_HEAD');
    setDepartmentId('');
    setSelectedLedDeptIds([]);
    setError('');
    setSuccess('');
    setEditingUser(null);
  };

  const closeModal = () => {
    setShowModal(false);
    resetForm();
  };

  const openEditModal = (userToEdit: User) => {
    setEditingUser(userToEdit);
    setName(userToEdit.name);
    setEmail(userToEdit.email);
    setPassword('');
    setRole(userToEdit.role as any);
    setDepartmentId(userToEdit.departmentId || '');
    setSelectedLedDeptIds(userToEdit.headedDepartments?.map(d => d.id) || []);
    setError('');
    setSuccess('');
    setShowModal(true);
  };

  const toggleLedDepartment = (deptId: string) => {
    setSelectedLedDeptIds(prev =>
      prev.includes(deptId) ? prev.filter(id => id !== deptId) : [...prev, deptId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Valid Name and Email are required.');
      return;
    }

    if (!editingUser && (password.trim().length < 8 || !/^(?=.*[A-Za-z])(?=.*\d).+$/.test(password.trim()))) {
      setError('Password must be at least 8 characters and contain at least one letter and one number.');
      return;
    }

    try {
      if (editingUser) {
        await updateUser.mutateAsync({
          id: editingUser.id,
          data: {
            name: name.trim(),
            email: email.trim(),
            password: password.trim() || undefined,
            role,
            departmentId: role === 'EMPLOYEE' ? (departmentId || null) : null,
            ledDepartmentIds: role === 'DEPARTMENT_HEAD' ? selectedLedDeptIds : [],
          },
        });
        setSuccess(`Member "${name}" updated successfully!`);
      } else {
        await createUser.mutateAsync({
          name: name.trim(),
          email: email.trim(),
          password: password.trim(),
          role,
          departmentId: role === 'EMPLOYEE' ? (departmentId || undefined) : undefined,
          ledDepartmentIds: role === 'DEPARTMENT_HEAD' ? selectedLedDeptIds : undefined,
        });
        setSuccess(`${ROLE_LABELS[role]} "${name}" created successfully!`);
      }

      setTimeout(() => {
        closeModal();
      }, 1000);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to save member.');
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '10px 14px',
    background: 'var(--bg-input)', border: '1px solid var(--border)',
    borderRadius: 10, color: 'var(--text-primary)', fontSize: 14,
    fontFamily: 'var(--font)', outline: 'none', boxSizing: 'border-box',
    boxShadow: 'var(--neu-inset-sm)',
    colorScheme: 'inherit',
  };

  return (
    <div style={{ padding: '0 0 40px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Users size={24} color="var(--accent)" /> Team Members
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 }}>
            Manage all users, role assignments, and team leads in your organization
          </p>
        </div>
        <button
          onClick={() => { resetForm(); setShowModal(true); }}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: 'var(--accent)', border: 'none', color: 'white',
            padding: '10px 18px', borderRadius: 10, fontSize: 13,
            fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 14px rgba(99,102,241,0.35)'
          }}
        >
          <Plus size={16} /> Add Team Member
        </button>
      </div>

      {/* Table */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden' }}>
        {isLoading ? (
          <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>Loading team...</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border)' }}>
                {['Name', 'Email', 'Role', 'Assigned Department / Led Departments', 'Actions'].map(col => (
                  <th key={col} style={{ padding: '14px 20px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleUsers?.map(user => {
                const isSelf = activeUser?.id === user.id;
                const isAdminOrSuper = activeUser?.role === 'ADMIN' || activeUser?.role === 'SUPER_ADMIN';
                const isTeamLeadRole = user.role === 'DEPARTMENT_HEAD';
                const canEdit = isAdminOrSuper || (isTeamLead && user.role === 'EMPLOYEE');
                const canDelete = !isSelf && (isAdminOrSuper || (isTeamLead && user.role === 'EMPLOYEE'));

                return (
                  <tr key={user.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '16px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{
                          width: 38, height: 38, borderRadius: '50%',
                          background: `${ROLE_COLORS[user.role]}20`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 15, fontWeight: 800, color: ROLE_COLORS[user.role]
                        }}>
                          {user.name[0].toUpperCase()}
                        </div>
                        <div>
                          <span style={{ fontWeight: 600, fontSize: 14 }}>{user.name}</span>
                          {isSelf && <span style={{ marginLeft: 6, fontSize: 10, background: 'rgba(99,102,241,0.2)', color: '#818cf8', padding: '2px 6px', borderRadius: 4, fontWeight: 700 }}>You</span>}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '16px 20px', color: 'var(--text-secondary)', fontSize: 13 }}>{user.email}</td>
                    <td style={{ padding: '16px 20px' }}>
                      <span style={{
                        fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 99,
                        background: `${ROLE_COLORS[user.role]}20`, color: ROLE_COLORS[user.role],
                        border: `1px solid ${ROLE_COLORS[user.role]}40`
                      }}>
                        {ROLE_LABELS[user.role] || user.role}
                      </span>
                    </td>
                    <td style={{ padding: '16px 20px' }}>
                      {isTeamLeadRole ? (
                        user.headedDepartments && user.headedDepartments.length > 0 ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {user.headedDepartments.map(d => (
                              <span
                                key={d.id}
                                style={{
                                  fontSize: 12, fontWeight: 600, padding: '2px 8px', borderRadius: 6,
                                  background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', border: '1px solid rgba(245, 158, 11, 0.3)'
                                }}
                              >
                                {d.name}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: 12, fontStyle: 'italic' }}>No departments assigned</span>
                        )
                      ) : (
                        <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                          {user.department?.name ?? <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '16px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {canEdit && (
                          <button
                            title="Edit User"
                            onClick={() => openEditModal(user)}
                            style={{
                              background: 'rgba(99, 102, 241, 0.1)', border: '1px solid rgba(99, 102, 241, 0.25)',
                              color: '#818cf8', borderRadius: 8, padding: '6px 12px', cursor: 'pointer',
                              display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600,
                              transition: 'all 0.15s'
                            }}
                            onMouseOver={e => e.currentTarget.style.background = 'rgba(99, 102, 241, 0.2)'}
                            onMouseOut={e => e.currentTarget.style.background = 'rgba(99, 102, 241, 0.1)'}
                          >
                            <Edit size={14} /> Edit
                          </button>
                        )}
                        {canDelete && (
                          <button
                            title="Delete User"
                            disabled={deleteUser.isPending}
                            onClick={() => {
                              if (window.confirm(`Are you sure you want to delete ${user.name}?`)) {
                                deleteUser.mutate(user.id, {
                                  onError: (err: any) => {
                                    alert(err?.response?.data?.message || 'Failed to delete user.');
                                  }
                                });
                              }
                            }}
                            style={{
                              background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)',
                              color: '#ef4444', borderRadius: 8, padding: '6px 12px', cursor: 'pointer',
                              display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600,
                              transition: 'all 0.15s'
                            }}
                            onMouseOver={e => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)'}
                            onMouseOut={e => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'}
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Add / Edit Member Modal */}
      {showModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(0,0,0,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
        }}>
          <div style={{
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            borderRadius: 20, padding: 32, width: '100%', maxWidth: 480,
            maxHeight: '90vh', overflowY: 'auto',
            boxShadow: '0 25px 50px rgba(0,0,0,0.6)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={20} color="var(--accent)" /> {editingUser ? 'Edit Team Member' : 'Add Team Member'}
              </h2>
              <button onClick={closeModal} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            {error && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 8, marginBottom: 16, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', fontSize: 13 }}>
                <AlertCircle size={15} /> {error}
              </div>
            )}
            {success && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 8, marginBottom: 16, background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', color: '#22c55e', fontSize: 13 }}>
                <CheckCircle size={15} /> {success}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Full Name</label>
                <input style={inputStyle} placeholder="e.g. Alex Johnson" value={name} onChange={e => setName(e.target.value)} />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Email Address</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={15} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                  <input type="email" style={{ ...inputStyle, paddingLeft: 36 }} placeholder="email@company.com" value={email} onChange={e => setEmail(e.target.value)} />
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
                  Password {editingUser && <span style={{ fontWeight: 400, textTransform: 'none' }}>(Leave blank to keep unchanged)</span>}
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={15} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                  <input type="password" style={{ ...inputStyle, paddingLeft: 36 }} placeholder={editingUser ? "Leave blank to keep current" : "Set initial password"} value={password} onChange={e => setPassword(e.target.value)} />
                </div>
              </div>

              <div style={{ marginBottom: 16, display: isTeamLead ? 'none' : 'block' }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Role</label>
                <div style={{ position: 'relative' }}>
                  <UserCog size={15} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                  <select
                    value={role}
                    onChange={e => {
                      const newRole = e.target.value as any;
                      setRole(newRole);
                      if (newRole !== 'EMPLOYEE') setDepartmentId('');
                    }}
                    style={{ ...inputStyle, paddingLeft: 36, appearance: 'none' }}
                  >
                    <option value="DEPARTMENT_HEAD" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>Team Lead</option>
                    <option value="EMPLOYEE" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>Employee</option>
                    <option value="ADMIN" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>Admin</option>
                  </select>
                </div>
              </div>

              {/* Department assignment for Team Leads (Multi-select) */}
              {role === 'DEPARTMENT_HEAD' && (
                <div style={{ marginBottom: 24, background: 'rgba(255,255,255,0.02)', padding: 16, borderRadius: 12, border: '1px solid var(--border)' }}>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
                    Assign Departments Led by this Team Lead
                  </label>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
                    Admin can assign one or multiple departments. This Team Lead will manage and see tasks only for these departments.
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {departments?.map(d => {
                      const isChecked = selectedLedDeptIds.includes(d.id);
                      return (
                        <label
                          key={d.id}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer',
                            padding: '8px 12px', borderRadius: 8,
                            background: isChecked ? 'rgba(245, 158, 11, 0.12)' : 'rgba(255,255,255,0.03)',
                            border: `1px solid ${isChecked ? 'rgba(245, 158, 11, 0.4)' : 'var(--border)'}`,
                            transition: 'all 0.15s'
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleLedDepartment(d.id)}
                            style={{ accentColor: '#f59e0b', width: 16, height: 16, cursor: 'pointer' }}
                          />
                          <span style={{ fontSize: 13, fontWeight: 600, color: isChecked ? '#f59e0b' : 'var(--text-primary)' }}>
                            {d.name}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Department assignment for Employees (Single select) */}
              {role === 'EMPLOYEE' && (
                <div style={{ marginBottom: 24 }}>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Assign Department</label>
                  <div style={{ position: 'relative' }}>
                    <Building size={15} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                    <select
                      value={departmentId}
                      onChange={e => setDepartmentId(e.target.value)}
                      style={{ ...inputStyle, paddingLeft: 36, appearance: 'none' }}
                    >
                      {!isTeamLead && <option value="" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>Unassigned</option>}
                      {availableMemberDepartments?.map(d => (
                        <option key={d.id} value={d.id} style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" onClick={closeModal} style={{ flex: 1, padding: '11px', borderRadius: 10, background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-secondary)', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createUser.isPending || updateUser.isPending}
                  style={{ flex: 2, padding: '11px', borderRadius: 10, background: 'var(--accent)', border: 'none', color: 'white', fontSize: 14, fontWeight: 700, cursor: (createUser.isPending || updateUser.isPending) ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                >
                  {(createUser.isPending || updateUser.isPending) ? <><Loader2 size={15} style={{ animation: 'spin 0.8s linear infinite' }} /> Saving...</> : (editingUser ? 'Save Changes' : 'Create Member')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
