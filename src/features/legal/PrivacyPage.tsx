import { Link } from 'react-router-dom';
import { Logo } from '@/app/Logo';

export default function PrivacyPage() {
  return (
    <main className="min-h-dvh bg-bg px-5 py-10">
      <article className="mx-auto max-w-2xl space-y-4">
        <Link to="/" aria-label="Hometide home"><Logo /></Link>
        <h1 className="text-4xl">Privacy</h1>
        <p>Hometide is a home planner for households: meals, groceries and cleaning. Here is what happens to your information.</p>
        <h2 className="text-2xl">What we store</h2>
        <p>Your email address and a hashed password, so you can sign in. What you fill in (recipes, meal plans, grocery lists and cleaning tasks) is stored on your device and in your shared home planner, so the people you invite see the same plan.</p>
        <h2 className="text-2xl">Who can see it</h2>
        <p>Only the people in your planner: you and anyone who joined with your private invite link (up to 4 people). The owner can remove people and make a new link at any time. We don't sell or share your data, show ads, or use trackers.</p>
        <h2 className="text-2xl">Deleting your data</h2>
        <p>Download a backup any time from Settings. To delete your account and planner, message the shop you bought from and we'll remove it.</p>
        <p className="text-sm text-muted">Hosting: Vercel (app), Supabase (sign-in and storage).</p>
        <p><Link to="/" className="font-medium text-primary underline underline-offset-4">Back to the app</Link></p>
      </article>
    </main>
  );
}
