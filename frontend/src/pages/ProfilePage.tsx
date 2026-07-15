import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div>
      <h1>Profil</h1>
      <div className="card" style={{ maxWidth: 460 }}>
        <div className="flex" style={{ gap: '1rem' }}>
          {user.profile_image ? (
            <img src={user.profile_image} alt="" style={{ width: 72, height: 72, borderRadius: '50%', objectFit: 'cover' }} />
          ) : (
            <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'var(--amber-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.8rem' }}>🐝</div>
          )}
          <div>
            <h2 style={{ margin: 0 }}>{user.first_name} {user.last_name}</h2>
            <p className="muted" style={{ margin: 0 }}>@{user.username}</p>
          </div>
        </div>
        <div style={{ marginTop: '1rem' }}>
          <p><span className="muted">Email: </span>{user.email}</p>
          <p className="flex" style={{ gap: '0.4rem' }}><span className="muted">Uloga: </span><span className="badge status-active">{user.role === 'admin' ? 'Administrator' : 'Pčelar'}</span></p>
          <p><span className="muted">Član od: </span>{user.created_at?.slice(0, 10)}</p>
        </div>
      </div>
    </div>
  );
}
