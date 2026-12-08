import { Link } from 'react-router-dom';

export default function RouteErrorPage({ statusCode, title, description, to }) {
  return (
    <main className="owner-container">
      <section
        className="kost-card"
        style={{
          maxWidth: '36rem',
          margin: '4rem auto',
          minHeight: '18rem',
          padding: '3rem 2.5rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
        }}
      >
        <h1 className="page-title" style={{ marginBottom: '0.5rem' }}>
          {statusCode} - {title}
        </h1>
        <p style={{ margin: '1rem 0 0' }}>{description}</p>
        <Link
          to={to}
          className="k-btn k-btn--primary"
          style={{ marginTop: '1.5rem' }}
        >
          Kembali ke Halaman Utama
        </Link>
      </section>
    </main>
  );
}
