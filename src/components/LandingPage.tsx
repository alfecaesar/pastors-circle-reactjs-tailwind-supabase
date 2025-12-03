import { Church, Users, MessageSquare, Heart, UserCircle, ArrowRight, Menu, X } from 'lucide-react';
import { useState } from 'react';

interface LandingPageProps {
  onNavigateToAuth: () => void;
}

export default function LandingPage({ onNavigateToAuth }: LandingPageProps) {
  const [currentPage, setCurrentPage] = useState<'home' | 'about' | 'why-join' | 'contact'>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'home' as const, label: 'Home' },
    { id: 'about' as const, label: 'About' },
    { id: 'why-join' as const, label: 'Why Join Us' },
    { id: 'contact' as const, label: 'Contact' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="bg-slate-900 p-2 rounded-lg">
                <Church className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Pastor's Circle</h1>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-2">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setCurrentPage(item.id)}
                  className={`px-4 py-2 rounded-lg transition ${
                    currentPage === item.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <button
                onClick={onNavigateToAuth}
                className="ml-4 bg-slate-900 text-white px-6 py-2 rounded-lg hover:bg-slate-800 transition"
              >
                Sign In
              </button>
            </div>

            <button
              className="md:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-lg"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white">
            <div className="px-4 py-3 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setCurrentPage(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full text-left px-4 py-3 rounded-lg transition ${
                    currentPage === item.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <button
                onClick={onNavigateToAuth}
                className="w-full bg-slate-900 text-white px-4 py-3 rounded-lg hover:bg-slate-800 transition"
              >
                Sign In
              </button>
            </div>
          </div>
        )}
      </nav>

      <main>
        {currentPage === 'home' && <HomePage onGetStarted={onNavigateToAuth} />}
        {currentPage === 'about' && <AboutPage />}
        {currentPage === 'why-join' && <WhyJoinPage />}
        {currentPage === 'contact' && <ContactPage />}
      </main>
    </div>
  );
}

function HomePage({ onGetStarted }: { onGetStarted: () => void }) {
  return (
    <>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center max-w-3xl mx-auto">
          <h1 className="text-5xl md:text-6xl font-bold text-slate-900 mb-6">
            A Community Built for Pastors
          </h1>
          <p className="text-xl text-slate-600 mb-8 leading-relaxed">
            Connect with fellow pastors, share experiences, find mentorship, and grow together
            in a supportive community dedicated to ministry excellence.
          </p>
          <button
            onClick={onGetStarted}
            className="inline-flex items-center gap-2 bg-slate-900 text-white px-8 py-4 rounded-lg text-lg font-medium hover:bg-slate-800 transition shadow-lg hover:shadow-xl"
          >
            Get Started
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-slate-900 mb-12">
            What We Offer
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <FeatureCard
              icon={<Users className="w-8 h-8" />}
              title="Pastor Community"
              description="Connect with pastors from diverse backgrounds and denominations"
            />
            <FeatureCard
              icon={<MessageSquare className="w-8 h-8" />}
              title="Discussion Forums"
              description="Engage in meaningful conversations about ministry challenges and victories"
            />
            <FeatureCard
              icon={<UserCircle className="w-8 h-8" />}
              title="Mentorship Groups"
              description="Join peer-to-peer support groups for guidance and accountability"
            />
            <FeatureCard
              icon={<Heart className="w-8 h-8" />}
              title="Support Network"
              description="Be part of a caring community that understands your calling"
            />
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="bg-slate-900 rounded-2xl p-12 text-center text-white">
          <h2 className="text-3xl font-bold mb-4">Ready to Join?</h2>
          <p className="text-slate-300 mb-8 max-w-2xl mx-auto">
            Become part of a thriving community of pastors supporting one another in ministry
          </p>
          <button
            onClick={onGetStarted}
            className="bg-white text-slate-900 px-8 py-3 rounded-lg font-medium hover:bg-slate-100 transition"
          >
            Create Your Account
          </button>
        </div>
      </section>
    </>
  );
}

function AboutPage() {
  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
      <h1 className="text-4xl font-bold text-slate-900 mb-8">About Pastor's Circle</h1>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 mb-8">
        <h2 className="text-2xl font-semibold text-slate-900 mb-4">Our Mission</h2>
        <p className="text-slate-700 leading-relaxed mb-6">
          Pastor's Circle exists to provide a safe, supportive space where pastors can connect,
          share their experiences, and find encouragement in their ministry journey. We believe
          that no pastor should walk alone, and that the collective wisdom and support of fellow
          ministers can strengthen churches and communities worldwide.
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 mb-8">
        <h2 className="text-2xl font-semibold text-slate-900 mb-4">Our Vision</h2>
        <p className="text-slate-700 leading-relaxed mb-6">
          We envision a world where every pastor has access to meaningful relationships, practical
          resources, and genuine support. Through our platform, we aim to foster collaboration,
          encourage spiritual growth, and help pastors thrive in their calling.
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        <h2 className="text-2xl font-semibold text-slate-900 mb-4">Our Values</h2>
        <ul className="space-y-3 text-slate-700">
          <li className="flex items-start gap-3">
            <span className="font-semibold min-w-[140px]">Community:</span>
            <span>Building genuine connections that transcend denominational boundaries</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="font-semibold min-w-[140px]">Confidentiality:</span>
            <span>Creating a safe space for honest conversations and vulnerability</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="font-semibold min-w-[140px]">Encouragement:</span>
            <span>Uplifting one another through prayer, support, and practical wisdom</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="font-semibold min-w-[140px]">Excellence:</span>
            <span>Supporting pastors in pursuing excellence in ministry leadership</span>
          </li>
        </ul>
      </div>
    </section>
  );
}

function WhyJoinPage() {
  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
      <h1 className="text-4xl font-bold text-slate-900 mb-8">Why Join Pastor's Circle?</h1>

      <div className="space-y-6">
        <BenefitCard
          title="Combat Isolation"
          description="Ministry can be lonely. Connect with pastors who understand your unique challenges and can offer encouragement when you need it most."
        />

        <BenefitCard
          title="Learn from Experience"
          description="Access insights from pastors with diverse backgrounds and ministry experiences. Learn practical strategies that have worked in real-world ministry contexts."
        />

        <BenefitCard
          title="Find Mentorship"
          description="Whether you're seeking guidance or ready to mentor others, our mentorship groups facilitate meaningful relationships that foster growth and accountability."
        />

        <BenefitCard
          title="Share Resources"
          description="Discover sermon ideas, leadership strategies, and ministry resources shared by fellow pastors. Save time and enhance your ministry effectiveness."
        />

        <BenefitCard
          title="Get Prayer Support"
          description="Experience the power of pastors praying for pastors. Share your prayer requests and lift up others in their times of need."
        />

        <BenefitCard
          title="Maintain Confidentiality"
          description="Discuss sensitive topics in a secure environment. Our private forums ensure your conversations remain confidential."
        />

        <BenefitCard
          title="Grow Your Leadership"
          description="Develop your leadership skills through peer feedback, best practices, and accountability that helps you become a more effective shepherd."
        />

        <BenefitCard
          title="Stay Encouraged"
          description="Ministry has its ups and downs. Stay motivated through stories of breakthrough, testimonies of God's faithfulness, and authentic community."
        />
      </div>
    </section>
  );
}

function ContactPage() {
  return (
    <section className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
      <h1 className="text-4xl font-bold text-slate-900 mb-8">Contact Us</h1>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 mb-8">
        <h2 className="text-2xl font-semibold text-slate-900 mb-4">Get in Touch</h2>
        <p className="text-slate-700 leading-relaxed mb-6">
          We'd love to hear from you! Whether you have questions about joining Pastor's Circle,
          need technical support, or want to share feedback, we're here to help.
        </p>

        <div className="space-y-4 mb-8">
          <div>
            <h3 className="font-semibold text-slate-900 mb-2">Email</h3>
            <a
              href="mailto:support@pastorscircle.org"
              className="text-slate-700 hover:text-slate-900 transition"
            >
              support@pastorscircle.org
            </a>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 mb-2">Office Hours</h3>
            <p className="text-slate-700">Monday - Friday, 9:00 AM - 5:00 PM EST</p>
          </div>
        </div>

        <form className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Name</label>
            <input
              type="text"
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none"
              placeholder="Your name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Email</label>
            <input
              type="email"
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none"
              placeholder="your@email.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Message</label>
            <textarea
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none"
              rows={6}
              placeholder="How can we help you?"
            ></textarea>
          </div>

          <button
            type="submit"
            className="w-full bg-slate-900 text-white py-3 rounded-lg font-medium hover:bg-slate-800 transition"
          >
            Send Message
          </button>
        </form>
      </div>
    </section>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="text-center">
      <div className="inline-flex items-center justify-center w-16 h-16 bg-slate-900 text-white rounded-xl mb-4">
        {icon}
      </div>
      <h3 className="text-xl font-semibold text-slate-900 mb-2">{title}</h3>
      <p className="text-slate-600">{description}</p>
    </div>
  );
}

function BenefitCard({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition">
      <h3 className="text-xl font-semibold text-slate-900 mb-3">{title}</h3>
      <p className="text-slate-700 leading-relaxed">{description}</p>
    </div>
  );
}
