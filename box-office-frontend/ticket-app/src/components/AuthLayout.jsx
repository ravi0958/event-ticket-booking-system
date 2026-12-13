import Brand from './Brand';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <Brand />
      <section className="card mt-8 w-full max-w-md p-8">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mb-6 mt-1 text-sm text-muted">{subtitle}</p>
        {children}
      </section>
      <p className="mt-6 text-sm text-muted">{footer}</p>
    </main>
  );
}
