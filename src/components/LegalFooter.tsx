import Link from "next/link";

export function LegalFooter() {
  return (
    <footer className="mx-auto mt-10 max-w-4xl border-t border-white/10 px-4 py-5 pb-20 text-xs text-gray-400">
      <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
        <span>© {new Date().getFullYear()} EarnTasks. All rights reserved.</span>
        <Link
          href="/legal"
          className="text-purple-300 underline-offset-4 hover:text-white hover:underline"
        >
          Terms of Service & Privacy Policy
        </Link>
      </div>
    </footer>
  );
}
