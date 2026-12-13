export default function LegalPage() {
  return (
    <main className="min-h-screen bg-[#0b0716] text-gray-200 px-4 py-12">
      <div className="max-w-3xl mx-auto bg-[#140e24] border border-white/10 rounded-2xl p-6 sm:p-10 space-y-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-white">
          Terms of Service &amp; Privacy Policy — EqrnTasks
        </h1>
        <p className="text-sm text-purple-300">Last Updated: December 2026</p>

        <p className="leading-7 text-gray-300">
          Welcome to <strong>EqrnTasks</strong> (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;).
          These Terms of Service and Privacy Policy (&quot;Agreement&quot;) govern your access to and use
          of the EqrnTasks web platform and its companion Android application (collectively, the
          &quot;Service&quot;). By registering an account or using the Service, you agree to be bound
          by this Agreement.
        </p>

        <h2 className="text-xl font-semibold text-white pt-2">Part A: Terms of Service</h2>

        <h3 className="text-lg font-medium text-purple-200">1. Eligibility &amp; Account Registration</h3>
        <ul className="list-disc pl-6 space-y-2 text-gray-300 leading-7">
          <li>You must be at least 18 years old (or the age of majority in your jurisdiction) to use the Service.</li>
          <li>You agree to provide accurate account information and keep your login credentials secure.</li>
          <li>Only one account per user is permitted unless explicitly authorized in writing by EqrnTasks.</li>
        </ul>

        <h3 className="text-lg font-medium text-purple-200">2. Earning Points, Tasks &amp; Bandwidth Sharing</h3>
        <ul className="list-disc pl-6 space-y-2 text-gray-300 leading-7">
          <li>Users may earn points by completing eligible tasks/offers or by voluntarily enabling optional bandwidth sharing in the Android application.</li>
          <li>Unless stated otherwise on the platform, 100 points equal $1.00 USD in reward value.</li>
          <li>Bandwidth sharing is strictly optional and off by default. It runs only after explicit user consent (Opt-In) and may be stopped or revoked (Opt-Out) at any time. Reward rates for bandwidth sharing depend on region and data volume.</li>
          <li>Points credited to your account are subject to platform reward rules, including applicable referral commissions and platform operational allocations.</li>
        </ul>

        <h3 className="text-lg font-medium text-purple-200">3. Prohibited Conduct &amp; Anti-Fraud</h3>
        <ul className="list-disc pl-6 space-y-2 text-gray-300 leading-7">
          <li>Do not use VPNs, proxies, emulators, automated scripts, bots, or datacenter/hosting connections to manipulate tasks, bandwidth sharing, or referrals.</li>
          <li>Do not create multiple accounts, self-refer, or attempt to disrupt or abuse the Service or its APIs.</li>
          <li>Violations may result in suspension, forfeiture of points, and permanent account ban.</li>
        </ul>

        <h3 className="text-lg font-medium text-purple-200">4. Withdrawals &amp; Payouts</h3>
        <ul className="list-disc pl-6 space-y-2 text-gray-300 leading-7">
          <li>Withdrawals are subject to minimum thresholds, verification checks, and anti-fraud review.</li>
          <li>Payout methods, processing times, and fees are shown in your withdrawal dashboard and may change over time.</li>
        </ul>

        <h3 className="text-lg font-medium text-purple-200">5. Disclaimer &amp; Limitation of Liability</h3>
        <p className="leading-7 text-gray-300">
          The Service is provided &quot;AS IS&quot; and &quot;AS AVAILABLE&quot; without warranties of any kind.
          We do not guarantee uninterrupted bandwidth traffic or specific earning amounts in any country or device.
          To the fullest extent permitted by law, EqrnTasks is not liable for indirect or consequential damages or loss of profits or data.
        </p>

        <h3 className="text-lg font-medium text-purple-200">6. Termination</h3>
        <p className="leading-7 text-gray-300">
          We may suspend or terminate access for breaches of this Agreement or abusive activity, and you may stop using the Service at any time.
        </p>

        <h2 className="text-xl font-semibold text-white pt-4">Part B: Privacy Policy</h2>

        <h3 className="text-lg font-medium text-purple-200">7. Information We Collect</h3>
        <ul className="list-disc pl-6 space-y-2 text-gray-300 leading-7">
          <li><strong>Account Data:</strong> Email address, username, unique user ID (subid), and referral details.</li>
          <li><strong>Activity &amp; Transaction Data:</strong> Completed offers, bandwidth-sharing sessions, transaction IDs, point balances, and withdrawal requests.</li>
          <li><strong>Technical &amp; Network Data:</strong> IP address, device model, OS version, app version, and connection metadata for security, fraud prevention, and regional rate calculation.</li>
        </ul>

        <h3 className="text-lg font-medium text-purple-200">8. Bandwidth-Sharing Privacy &amp; Consent</h3>
        <ul className="list-disc pl-6 space-y-2 text-gray-300 leading-7">
          <li>Sharing starts only after explicit in-app consent (Opt-In).</li>
          <li>Integrated bandwidth SDKs route encrypted public web traffic for business use cases (such as market research and price monitoring) and never access personal files, photos, messages, contacts, passwords, or private browsing history.</li>
          <li>You can stop sharing and withdraw consent (Opt-Out) anytime via the app control or by uninstalling the app.</li>
        </ul>

        <h3 className="text-lg font-medium text-purple-200">9. How We Use &amp; Share Information</h3>
        <p className="leading-7 text-gray-300">
          We use collected data to operate the Service, credit rewards, process payouts, and prevent fraud. Limited technical identifiers (such as subid and IP address) may be shared with offerwall/task partners, bandwidth SDK providers, and payout processors solely for validation and fulfillment. We do not sell personal data.
        </p>

        <h3 className="text-lg font-medium text-purple-200">10. Data Security, Retention &amp; Updates</h3>
        <p className="leading-7 text-gray-300">
          We apply security safeguards and retain records as needed for active accounts, compliance, and fraud prevention. We may update this Agreement and post revisions here with an updated date.
        </p>

        <h3 className="text-lg font-medium text-purple-200">11. Contact Us</h3>
        <p className="leading-7 text-gray-300">
          For questions about this Agreement or your account, contact us through the support channels on EqrnTasks.
        </p>
      </div>
    </main>
  );
}
