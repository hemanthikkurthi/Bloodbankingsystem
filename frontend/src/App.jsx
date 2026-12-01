import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import './App.css';
import { request, responseMessage, responseSucceeded, setSession } from './api';

const emptySignup = { fullname: '', email: '', role: '', password: '', confirmPassword: '' };

function App() {
    const navigate = useNavigate();
    const [modal, setModal] = useState(null);
    const [credentials, setCredentials] = useState({ email: '', password: '' });
    const [signup, setSignup] = useState(emptySignup);
    const [message, setMessage] = useState(null);
    const [loading, setLoading] = useState(false);

    const openModal = (view) => {
        setModal(view);
        setMessage(null);
    };

    const closeModal = () => {
        if (!loading) setModal(null);
    };

    const updateField = (setter) => (event) => {
        setter((current) => ({ ...current, [event.target.name]: event.target.value }));
        setMessage(null);
    };

    const submitSignin = async (event) => {
        event.preventDefault();
        if (!credentials.email || !credentials.password) {
            setMessage({ type: 'error', text: 'Enter your email and password to continue.' });
            return;
        }
        setLoading(true);
        try {
            const response = await request('/users/signin', {
                method: 'POST',
                body: JSON.stringify(credentials)
            });
            if (!responseSucceeded(response)) throw new Error(responseMessage(response) || 'Unable to sign in.');
            const token = response.code ? response.message : response.split('::')[1];
            setSession('csrid', token, 1);
            navigate('/dashboard');
        } catch (error) {
            setMessage({ type: 'error', text: error.message });
        } finally {
            setLoading(false);
        }
    };

    const submitSignup = async (event) => {
        event.preventDefault();
        if (!signup.fullname || !signup.email || !signup.role || !signup.password) {
            setMessage({ type: 'error', text: 'Complete all required fields.' });
            return;
        }
        if (signup.password !== signup.confirmPassword) {
            setMessage({ type: 'error', text: 'Passwords do not match.' });
            return;
        }
        setLoading(true);
        try {
            const response = await request('/users/signup', {
                method: 'POST',
                body: JSON.stringify({
                    fullname: signup.fullname,
                    email: signup.email,
                    role: Number(signup.role),
                    password: signup.password
                })
            });
            if (!responseSucceeded(response)) throw new Error(responseMessage(response) || 'Unable to create account.');
            setMessage({ type: 'success', text: responseMessage(response) || 'Account created. You can sign in now.' });
            setSignup(emptySignup);
            setModal('signin');
        } catch (error) {
            setMessage({ type: 'error', text: error.message });
        } finally {
            setLoading(false);
        }
    };

    const recoverPassword = async () => {
        if (!credentials.email) {
            setMessage({ type: 'error', text: 'Enter your email first.' });
            return;
        }
        setLoading(true);
        try {
            const response = await request(`/users/forgetpassword/${encodeURIComponent(credentials.email)}`);
            setMessage({ type: responseSucceeded(response) ? 'success' : 'error', text: responseMessage(response) });
        } catch (error) {
            setMessage({ type: 'error', text: error.message });
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="landing-page">
            <header className="landing-header">
                <a className="brand" href="/" aria-label="Blood Banking System home">
                    <span className="brand-mark">+</span>
                    <span>Blood<span>Bridge</span></span>
                </a>
                <button className="ghost-button" onClick={() => openModal('signin')}>Sign in <span aria-hidden="true">→</span></button>
            </header>
            <section className="hero">
                <div className="hero-copy">
                    <p className="eyebrow">Every donation connects a life</p>
                    <h1>Give blood.<br /><em>Give hope.</em></h1>
                    <p className="hero-description">A simpler way to coordinate donors, inventory, and urgent requests—so help reaches people when it matters most.</p>
                    <div className="hero-actions">
                        <button className="primary-button" onClick={() => openModal('signup')}>Join the network <span aria-hidden="true">→</span></button>
                        <button className="text-button" onClick={() => openModal('signin')}>I already have an account</button>
                    </div>
                    <div className="trust-line"><span className="pulse-dot" /> Built for blood banks and care teams</div>
                </div>
                <div className="hero-visual" aria-label="Blood donation illustration">
                    <div className="orb orb-one" /><div className="orb orb-two" />
                    <div className="blood-drop"><span>+</span></div>
                    <div className="stat-card stat-card-top"><strong>8</strong><span>blood groups<br />tracked</span></div>
                    <div className="stat-card stat-card-bottom"><span className="mini-check">✓</span><span>Ready to make<br /><strong>a difference?</strong></span></div>
                </div>
            </section>
            <footer className="landing-footer"><span>One system. Many lives.</span></footer>

            {modal && (
                <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && closeModal()}>
                    <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
                        <button className="modal-close" onClick={closeModal} aria-label="Close">×</button>
                        <div className="modal-icon">+</div>
                        <p className="eyebrow">BloodBridge account</p>
                        <h2 id="auth-title">{modal === 'signin' ? 'Welcome back' : 'Join the network'}</h2>
                        <p className="modal-subtitle">{modal === 'signin' ? 'Sign in to keep your team moving.' : 'Create an account to coordinate care.'}</p>
                        {modal === 'signin' ? (
                            <form onSubmit={submitSignin}>
                                <label>Email<input name="email" type="email" value={credentials.email} onChange={updateField(setCredentials)} autoComplete="email" /></label>
                                <label>Password<input name="password" type="password" value={credentials.password} onChange={updateField(setCredentials)} autoComplete="current-password" /></label>
                                <button type="button" className="forgot-link" onClick={recoverPassword}>Forgot password?</button>
                                <AuthMessage message={message} />
                                <button className="primary-button form-button" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'} <span aria-hidden="true">→</span></button>
                                <p className="switch-auth">New here? <button type="button" onClick={() => { setMessage(null); openModal('signup'); }}>Create an account</button></p>
                            </form>
                        ) : (
                            <form onSubmit={submitSignup}>
                                <label>Full name<input name="fullname" value={signup.fullname} onChange={updateField(setSignup)} autoComplete="name" /></label>
                                <label>Email<input name="email" type="email" value={signup.email} onChange={updateField(setSignup)} autoComplete="email" /></label>
                                <label>Team role<select name="role" value={signup.role} onChange={updateField(setSignup)}><option value="">Choose a role</option><option value="1">Donor care</option><option value="2">Inventory</option><option value="3">Requests</option></select></label>
                                <div className="form-grid"><label>Password<input name="password" type="password" value={signup.password} onChange={updateField(setSignup)} autoComplete="new-password" /></label><label>Confirm<input name="confirmPassword" type="password" value={signup.confirmPassword} onChange={updateField(setSignup)} autoComplete="new-password" /></label></div>
                                <AuthMessage message={message} />
                                <button className="primary-button form-button" disabled={loading}>{loading ? 'Creating account…' : 'Create account'} <span aria-hidden="true">→</span></button>
                                <p className="switch-auth">Already registered? <button type="button" onClick={() => { setMessage(null); openModal('signin'); }}>Sign in</button></p>
                            </form>
                        )}
                    </section>
                </div>
            )}
        </main>
    );
}

function AuthMessage({ message }) {
    return message ? <div className={`auth-message ${message.type}`} role="status">{message.text}</div> : null;
}

AuthMessage.propTypes = { message: PropTypes.shape({ type: PropTypes.string, text: PropTypes.string }) };

export default App;
