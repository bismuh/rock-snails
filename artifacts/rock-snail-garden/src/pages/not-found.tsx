import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <svg width="80" height="80" viewBox="0 0 80 80" fill="none" className="mb-4 opacity-30">
        <circle cx="35" cy="46" r="19" fill="#2a2a3a" />
        <path d="M35 46 Q42 38 42 46 Q42 54 35 54 Q28 54 28 46 Q28 38 35 38" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1.2" />
      </svg>
      <h1 className="font-serif text-2xl font-bold text-foreground">Lost in the terrarium</h1>
      <p className="mt-2 text-sm text-muted-foreground">This page doesn't exist.</p>
      <Link href="/" className="mt-4 text-sm text-primary hover:underline">
        Back to the garden
      </Link>
    </div>
  );
}
