import { useState } from 'react';
import { useStore } from '../store/StoreContext';
import logo from '../assets/logo.jpeg';

export default function Login() {
  const { login, propertyName } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('ກະລຸນາປ້ອນອີເມວ ແລະ ລະຫັດຜ່ານ');
      return;
    }
    setSubmitting(true);
    const ok = await login(email, password);
    setSubmitting(false);
    if (!ok) setError('ອີເມວ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ');
    else setError('');
  };

  return (
    <div className="login-wrap">
      <form className="login-card pop" onSubmit={onSubmit}>
        <img src={logo} alt="logo" className="login-logo" />
        <h1 className="login-title">{propertyName}</h1>
        <p className="login-sub">ເຂົ້າສູ່ລະບົບເພື່ອຈັດການຂໍ້ມູນ</p>

        <label className="lbl">ອີເມວ (Gmail)</label>
        <input
          className="field" type="email" autoComplete="username" placeholder="example@gmail.com"
          value={email} onChange={e => { setEmail(e.target.value); setError(''); }}
        />

        <label className="lbl" style={{ marginTop: 12 }}>ລະຫັດຜ່ານ</label>
        <div style={{ position: 'relative' }}>
          <input
            className="field" type={showPw ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••"
            value={password} onChange={e => { setPassword(e.target.value); setError(''); }}
            style={{ paddingRight: 44 }}
          />
          <button type="button" className="login-eye" onClick={() => setShowPw(s => !s)} aria-label="toggle password">
            {showPw ? '🙈' : '👁️'}
          </button>
        </div>

        {error && <div className="login-error">⚠️ {error}</div>}

        <button type="submit" className="btn-primary login-submit" disabled={submitting}>{submitting ? 'ກຳລັງກວດສອບ...' : 'ເຂົ້າສູ່ລະບົບ'}</button>

        <div className="login-hint">Develop By BX Tech Solutions Laos</div>
      </form>
    </div>
  );
}
