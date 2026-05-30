import { Link } from "react-router-dom";
export default function NotFound() {
  return (
    <div className="container py-24 text-center">
      <p className="font-mono text-xs uppercase tracking-widest text-primary mb-2">404</p>
      <h1 className="font-display text-3xl font-bold mb-3">Page not found</h1>
      <Link to="/" className="text-primary hover:underline">← Back to home</Link>
    </div>
  );
}
