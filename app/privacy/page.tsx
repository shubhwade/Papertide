import { MarketingShell } from "@/components/site/marketing-shell";
import Link from "next/link";

export default function PrivacyPage() {
    return (
        <MarketingShell>

            <main className="max-w-4xl mx-auto py-16 px-6">
                <h1 className="text-4xl font-bold mb-8">Privacy Policy</h1>
                <p className="text-foreground/50 mb-8">Last updated: December 2026</p>

                <div className="space-y-8 text-foreground/70">
                    <section>
                        <h2 className="text-xl font-semibold text-foreground mb-3">1. Information We Collect</h2>
                        <p className="leading-relaxed">
                            We collect information you provide directly, including your email address, name,
                            and any data you enter while using our platform such as simulated trades and quiz responses.
                            Your name and scores can appear on the public leaderboard, and your name and quiz appear on
                            a certificate for anyone who has its link.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-foreground mb-3">2. How We Use Your Information</h2>
                        <p className="leading-relaxed">
                            We use your information to provide and improve our services, track your learning
                            progress, and communicate with you about updates and new features.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-foreground mb-3">3. Data Security</h2>
                        <p className="leading-relaxed">
                                                        Passwords are stored only as hashes, never as text, and the site uses HTTPS.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-foreground mb-3">4. Third-Party Services</h2>
                        <p className="leading-relaxed">
                            We may use PostHog to understand how the site is used. When you ask the AI Copilot a question,
                            the conversation and your virtual portfolio are sent to Google Gemini to write the answer. Your
                            name and email address are not. These services have their own privacy policies.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-foreground mb-3">5. Your Rights</h2>
                        <p className="leading-relaxed">
                            You can request access to, correction of, or deletion of your personal data
                            at any time by contacting us.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-foreground mb-3">6. Contact Us</h2>
                        <p className="leading-relaxed">
                            If you have questions about this Privacy Policy, please contact us at
                            learnvestx@gmail.com
                        </p>
                    </section>
                </div>
            </main>
        </MarketingShell>
    );
}
