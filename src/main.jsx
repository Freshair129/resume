import { inject } from '@vercel/analytics';
import { StrictMode, Component } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { LanguageProvider } from './LanguageContext';
import { isDoNotTrackEnabled } from './lib/visitor';
import { contact } from './data/contact';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Uncaught error:", error, errorInfo);
    this.setState({ error, errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '2rem', backgroundColor: '#f8fafc', color: '#0f172a', minHeight: '100vh', fontFamily: 'system-ui, sans-serif' }}>
          <main style={{ maxWidth: '36rem', margin: '4rem auto' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '0.75rem' }}>เกิดข้อผิดพลาด / Something went wrong</h1>
            <p style={{ color: '#475569', lineHeight: 1.6 }}>กรุณาลองโหลดหน้าอีกครั้ง / Please reload the page and try again.</p>
            <p style={{ marginTop: '1rem' }}><a href={`mailto:${contact.email}`} style={{ color: '#2563eb' }}>{contact.email}</a></p>
          </main>
          {import.meta.env.DEV && (
            <details style={{ maxWidth: '48rem', margin: '2rem auto', whiteSpace: 'pre-wrap', color: '#475569' }}>
              <summary>Error details (development only)</summary>
              <p style={{ marginTop: '1rem', fontWeight: 'bold' }}>{this.state.error && this.state.error.toString()}</p>
              <p style={{ marginTop: '0.5rem', fontSize: '0.875rem' }}>{this.state.errorInfo && this.state.errorInfo.componentStack}</p>
            </details>
          )}
          <button
            onClick={() => window.location.reload()}
            style={{ display: 'block', margin: '2rem auto', padding: '0.75rem 1.25rem', backgroundColor: '#1e293b', color: 'white', borderRadius: '0.75rem', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}
          >
            โหลดหน้าอีกครั้ง / Reload page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

if (!isDoNotTrackEnabled()) inject();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </ErrorBoundary>
  </StrictMode>,
)
