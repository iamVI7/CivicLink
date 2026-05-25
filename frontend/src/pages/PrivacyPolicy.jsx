import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiArrowUpRight, FiShield, FiPlus, FiMinus } from 'react-icons/fi';

const sections = [
  {
    id: 'information-collected',
    index: '01',
    title: 'Information We Collect',
    content: [
      {
        subtitle: 'Personal Information',
        text: 'When you register for CivicLink, we collect your name, email address, and location data (city/ward) to connect you with relevant civic issues in your area.',
      },
      {
        subtitle: 'Issue Reports',
        text: 'Information you provide when reporting civic issues, including descriptions, photographs, and geographic location of the reported problem.',
      },
      {
        subtitle: 'Usage Data',
        text: 'We automatically collect information about how you interact with our platform, including pages visited, features used, and time spent on the application.',
      },
    ],
  },
  {
    id: 'how-we-use',
    index: '02',
    title: 'How We Use Your Information',
    content: [
      {
        subtitle: 'Service Delivery',
        text: 'To process and route your civic issue reports to the appropriate municipal authorities and keep you updated on their resolution status.',
      },
      {
        subtitle: 'Communication',
        text: 'To send you notifications about the status of your reported issues, responses from authorities, and important platform updates.',
      },
      {
        subtitle: 'Platform Improvement',
        text: 'To analyze usage patterns, fix bugs, and enhance the CivicLink platform to better serve citizens and municipalities.',
      },
    ],
  },
  {
    id: 'data-sharing',
    index: '03',
    title: 'Data Sharing & Disclosure',
    content: [
      {
        subtitle: 'Municipal Authorities',
        text: 'Issue reports including your contact information may be shared with relevant government departments and municipal bodies to facilitate resolution.',
      },
      {
        subtitle: 'No Sale of Data',
        text: 'We do not sell, trade, or rent your personal information to third parties for marketing or commercial purposes.',
      },
      {
        subtitle: 'Legal Requirements',
        text: 'We may disclose your information when required by law, court order, or governmental authority.',
      },
    ],
  },
  {
    id: 'data-security',
    index: '04',
    title: 'Data Security',
    content: [
      {
        subtitle: 'Protection Measures',
        text: 'We implement industry-standard security measures including encryption, secure servers, and regular security audits to protect your personal data.',
      },
      {
        subtitle: 'Breach Notification',
        text: 'In the event of a data breach that affects your personal information, we will notify you within 72 hours as required by applicable law.',
      },
    ],
  },
  {
    id: 'your-rights',
    index: '05',
    title: 'Your Rights',
    content: [
      {
        subtitle: 'Access & Correction',
        text: 'You have the right to access, update, or correct your personal information at any time through your account settings.',
      },
      {
        subtitle: 'Deletion',
        text: 'You may request deletion of your account and associated personal data, subject to our legal obligations to retain certain records.',
      },
      {
        subtitle: 'Data Portability',
        text: 'You can request a copy of your personal data in a machine-readable format by contacting our support team.',
      },
    ],
  },
  {
    id: 'cookies',
    index: '06',
    title: 'Cookies & Tracking',
    content: [
      {
        subtitle: 'Essential Cookies',
        text: 'We use cookies necessary for authentication and core platform functionality. These cannot be disabled without affecting service.',
      },
      {
        subtitle: 'Analytics',
        text: 'With your consent, we use analytics cookies to understand platform usage and improve our services.',
      },
    ],
  },
  {
    id: 'contact',
    index: '07',
    title: 'Contact Us',
    content: [
      {
        subtitle: 'Privacy Officer',
        text: 'For any privacy-related questions or requests, please contact our Data Privacy Officer at support@civiclink.com or write to us at our registered address.',
      },
    ],
  },
];

const AccordionItem = ({ section, isOpen, onToggle }) => (
  <div className="border-b border-gray-200 last:border-b-0">
    <button
      onClick={onToggle}
      className="w-full flex items-center justify-between py-6 text-left group"
    >
      <div className="flex items-center gap-5">
        <span className="text-[11px] font-mono text-gray-400 tabular-nums w-6 flex-shrink-0">
          {section.index}
        </span>
        <span className="text-base font-semibold text-gray-900 group-hover:text-gray-600 transition-colors duration-150">
          {section.title}
        </span>
      </div>
      <div className="flex-shrink-0 ml-4 w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center transition-all duration-200 group-hover:border-gray-400">
        {isOpen
          ? <FiMinus size={12} className="text-gray-500" />
          : <FiPlus size={12} className="text-gray-400" />
        }
      </div>
    </button>

    <div
      className={`overflow-hidden transition-all duration-300 ease-in-out ${
        isOpen ? 'max-h-[800px] opacity-100' : 'max-h-0 opacity-0'
      }`}
    >
      <div className="pl-11 pb-8 flex flex-col gap-6">
        {section.content.map((item, j) => (
          <div key={j}>
            <p className="text-sm font-semibold text-gray-800 mb-1.5">{item.subtitle}</p>
            <p className="text-sm text-gray-500 leading-relaxed">{item.text}</p>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const PrivacyPolicy = () => {
  const [openSection, setOpenSection] = useState('information-collected');

  const toggle = (id) => setOpenSection(prev => prev === id ? null : id);

  return (
    <div className="min-h-screen bg-[#f9f9f8]">

      {/* ── HERO ── */}
      <section className="relative max-w-3xl mx-auto px-6 pt-28 pb-12">

        <div className="flex items-center gap-3 mb-10">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-gray-200 bg-white text-xs font-medium text-gray-500 tracking-wide shadow-sm">
            <FiShield size={11} className="text-emerald-500" />
            Legal · Effective March 13, 2026
          </span>
        </div>

        <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-gray-900 leading-[1.08] mb-5">
          Privacy Policy
        </h1>
        <p className="text-base text-gray-500 max-w-lg leading-relaxed">
          CivicLink is committed to protecting the privacy of every citizen who uses our platform. Here's exactly how we handle your information.
        </p>
      </section>

      {/* ── COMMITMENT STRIP ── */}
      <section className="max-w-3xl mx-auto px-6 pb-4">
        <div className="grid grid-cols-3 divide-x divide-gray-200/60">
          {[
            { label: 'Never sold',   desc: 'Your data stays private' },
            { label: 'Always yours', desc: 'Delete or export anytime' },
            { label: '72-hr notice', desc: 'Breach alerts, guaranteed' },
          ].map(({ label, desc }) => (
            <div key={label} className="py-4 px-5 first:pl-0 last:pr-0">
              <p className="text-sm font-semibold text-gray-900 mb-0.5">{label}</p>
              <p className="text-xs text-gray-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── ACCORDION ── */}
      <section className="max-w-3xl mx-auto px-6 py-10">
        <div className="bg-white rounded-2xl border border-gray-200 px-8 divide-y divide-gray-200">
          {sections.map((section) => (
            <AccordionItem
              key={section.id}
              section={section}
              isOpen={openSection === section.id}
              onToggle={() => toggle(section.id)}
            />
          ))}
        </div>

        {/* last updated note */}
        <p className="mt-6 text-xs text-gray-400 text-center">
          Last updated March 13, 2026 · CivicLink Privacy Team
        </p>
      </section>

      {/* ── CTA ── */}
      <section className="py-10">
        <div className="max-w-3xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-8">
            <div className="flex flex-col gap-2 max-w-sm">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Also read
              </span>
              <h2 className="text-2xl font-black text-gray-900 tracking-tight">
                Terms of Service
              </h2>
              <p className="text-sm text-gray-500 leading-relaxed">
                The rules and guidelines governing your use of CivicLink.
              </p>
            </div>
            <div className="flex flex-col items-start md:items-end gap-3">
              <Link
                to="/terms-of-service"
                className="inline-flex items-center gap-2 px-5 py-3 bg-gray-900 text-white text-sm font-bold rounded-xl hover:bg-gray-800 transition-all duration-150 hover:-translate-y-px hover:shadow-[0_8px_24px_rgba(0,0,0,0.2)]"
              >
                Read Terms <FiArrowRight size={13} />
              </Link>
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-gray-400 text-xs font-medium hover:text-gray-700 transition-colors duration-150 group"
              >
                Back to home
                <FiArrowUpRight size={11} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-150" />
              </Link>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};

export default PrivacyPolicy;