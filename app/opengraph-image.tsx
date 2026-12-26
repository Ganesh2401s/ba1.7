import { ImageResponse } from 'next/og';

export const alt =
  'Next.js 16 + Better Auth + Neon PostgreSQL Starter';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          backgroundColor: '#09090b',
          backgroundImage:
            'radial-gradient(circle at 15% 20%, rgba(56, 189, 248, 0.18), transparent 45%), radial-gradient(circle at 85% 80%, rgba(16, 185, 129, 0.16), transparent 45%), radial-gradient(circle at 60% 10%, rgba(139, 92, 246, 0.15), transparent 40%)',
          color: '#fafafa',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #38bdf8, #6366f1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '22px',
                fontWeight: 800,
                color: '#ffffff',
              }}
            >
              N
            </div>
            <span
              style={{
                fontSize: '26px',
                fontWeight: 700,
                letterSpacing: '-0.02em',
              }}
            >
              NextAuth
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '8px 18px',
              borderRadius: '9999px',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              fontSize: '18px',
              color: '#a1a1aa',
            }}
          >
            Next.js 16 • Better Auth • Neon PostgreSQL
          </div>
        </div>

        {/* Center headline */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            maxWidth: '960px',
          }}
        >
          <div
            style={{
              fontSize: '64px',
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
              color: '#ffffff',
            }}
          >
            Authentication &amp; Database-First PostgreSQL
          </div>
          <div
            style={{
              fontSize: '28px',
              lineHeight: 1.4,
              color: '#a1a1aa',
            }}
          >
            Email OTP, OAuth, RBAC, Drizzle ORM, Hono v5 OpenAPI, Triggers, Views &amp;
            PL/pgSQL Functions.
          </div>
        </div>

        {/* Bottom feature pills */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          {[
            'Better Auth 1.7',
            'Drizzle ORM 1.0 RC',
            '13 PG Functions',
            '10 Triggers & 8 Views',
            'GIN Array Indexing',
            'Hono + Scalar Docs',
          ].map((item) => (
            <div
              key={item}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '10px 18px',
                borderRadius: '10px',
                border: '1px solid rgba(56, 189, 248, 0.28)',
                backgroundColor: 'rgba(56, 189, 248, 0.08)',
                color: '#e0f2fe',
                fontSize: '18px',
                fontWeight: 600,
              }}
            >
              {item}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
