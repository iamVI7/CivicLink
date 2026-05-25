import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiArrowUpRight, FiFileText, FiPlus, FiMinus } from 'react-icons/fi';

const sections = [
  {
    id: 'acceptance',
    index: '01',
    title: 'Acceptance of Terms',
    content: [
      {
        subtitle: 'Agreement',
        text: 'By accessing or using CivicLink, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our platform.',
      },
      {
        subtitle: 'Eligibility',
        text: 'You must be at least 18 years of age and a resident of India to use CivicLink. By using this platform, you represent and warrant that you meet these requirements.',
      },
    ],
  },
  {
    id: 'use-of-platform',
    index: '02',
    title: 'Use of the Platform',
    content: [
      {
        subtitle: 'Permitted Use',
        text: 'CivicLink is intended solely for reporting, tracking, and resolving civic issues such as infrastructure problems, sanitation concerns, public safety hazards, and similar community matters.',
      },
      {
        subtitle: 'Account Responsibility',
        text: 'You are responsible for maintaining the confidentiality of your account credentials. You agree to notify us immediately of any unauthorized use of your account.',
      },
      {
        subtitle: 'Accurate Information',
        text: 'You agree to provide accurate, current, and complete information when reporting issues. Knowingly submitting false reports is a violation of these terms and may be subject to legal consequences.',
      },
    ],
  },
  {
    id: 'prohibited',
    index: '03',
    title: 'Prohibited Activities',
    content: [
      {
        subtitle: 'Misuse of Platform',
        text: 'You may not use CivicLink to submit frivolous, malicious, or false reports, harass government officials or other users, spam the platform with duplicate reports, or use the service for any commercial or political purposes.',
      },
      {
        subtitle: 'Technical Restrictions',
        text: "You may not attempt to reverse engineer, hack, or interfere with the platform's technical infrastructure. Automated scraping or bulk data collection without written permission is prohibited.",
      },
      {
        subtitle: 'Content Standards',
        text: "You may not upload content that is defamatory, obscene, hateful, or infringes on any third party's intellectual property rights. CivicLink reserves the right to remove any content that violates these standards.",
      },
    ],
  },
  {
    id: 'content-ownership',
    index: '04',
    title: 'Content & Intellectual Property',
    content: [
      {
        subtitle: 'Your Content',
        text: 'You retain ownership of the content you submit (reports, photos, descriptions). By submitting content, you grant CivicLink a non-exclusive, royalty-free license to use, display, and share that content for civic and governmental purposes.',
      },
      {
        subtitle: 'Platform IP',
        text: 'The CivicLink platform, including its design, code, trademarks, and brand elements, is owned by CivicLink and protected by applicable intellectual property laws.',
      },
    ],
  },
  {
    id: 'disclaimers',
    index: '05',
    title: 'Disclaimers & Limitations',
    content: [
      {
        subtitle: 'No Guarantee of Resolution',
        text: 'CivicLink is a reporting and tracking platform. We do not guarantee that reported issues will be resolved by municipal authorities within any specific timeframe or at all.',
      },
      {
        subtitle: 'Service Availability',
        text: 'We strive for 99.9% uptime but do not guarantee uninterrupted access. Scheduled maintenance and unforeseen outages may occur.',
      },
      {
        subtitle: 'Limitation of Liability',
        text: 'To the fullest extent permitted by law, CivicLink shall not be liable for any indirect, incidental, or consequential damages arising from your use of the platform.',
      },
    ],
  },
  {
    id: 'termination',
    index: '06',
    title: 'Account Termination',
    content: [
      {
        subtitle: 'By You',
        text: 'You may delete your account at any time through your account settings. Deletion will remove your personal information subject to our data retention obligations.',
      },
      {
        subtitle: 'By CivicLink',
        text: 'We reserve the right to suspend or terminate accounts that violate these Terms of Service, without prior notice, at our sole discretion.',
      },
    ],
  },
  {
    id: 'governing-law',
    index: '07',
    title: 'Governing Law & Disputes',
    content: [
      {
        subtitle: 'Jurisdiction',
        text: 'These Terms of Service shall be governed by the laws of India. Any disputes arising from these terms shall be subject to the exclusive jurisdiction of courts in India.',
      },
      {
        subtitle: 'Dispute Resolution',
        text: 'Before initiating formal legal proceedings, you agree to attempt to resolve disputes informally by contacting us at support@civiclink.com. We will endeavor to resolve disputes within 30 days.',
      },
    ],
  },
  {
    id: 'changes',
    index: '08',
    title: 'Changes to Terms',
    content: [
      {
        subtitle: 'Updates',
        text: 'CivicLink reserves the right to modify these terms at any time. We will provide at least 14 days notice for material changes via email or in-app notification. Continued use after changes constitutes acceptance.',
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

const TermsOfService = () => {
  const [openSection, setOpenSection] = useState('acceptance');

  const toggle = (id) => setOpenSection(prev => prev === id ? null : id);

  return (
    <div className="min-h-screen bg-[#f9f9f8]">

      {/* ── HERO ── */}
      <section className="max-w-3xl mx-auto px-6 pt-28 pb-12">
        <div className="flex items-center gap-3 mb-10">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-gray-200 bg-white text-xs font-medium text-gray-500 tracking-wide shadow-sm">
            <FiFileText size={11} className="text-emerald-500" />
            Legal · Effective March 13, 2026
          </span>
        </div>

        <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-gray-900 leading-[1.08] mb-5">
          Terms of Service
        </h1>
        <p className="text-base text-gray-500 max-w-lg leading-relaxed">
          These terms govern your use of CivicLink. We've written them to be as plain and readable as possible.
        </p>
      </section>

      {/* ── KEY RULES STRIP ── */}
      <section className="max-w-3xl mx-auto px-6 pb-4">
        <div className="grid grid-cols-3 divide-x divide-gray-200/60">
          {[
            { label: 'Be honest',     desc: 'Only submit genuine civic issues' },
            { label: 'Be respectful', desc: 'Treat all parties with courtesy'  },
            { label: '14-day notice', desc: 'Before any material term changes' },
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

        <p className="mt-6 text-xs text-gray-400 text-center">
          Last updated March 13, 2026 · CivicLink Legal Team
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
                Privacy Policy
              </h2>
              <p className="text-sm text-gray-500 leading-relaxed">
                Learn how we collect, use, and protect your personal data on the CivicLink platform.
              </p>
            </div>
            <div className="flex flex-col items-start md:items-end gap-3">
              <Link
                to="/privacy-policy"
                className="inline-flex items-center gap-2 px-5 py-3 bg-gray-900 text-white text-sm font-bold rounded-xl hover:bg-gray-800 transition-all duration-150 hover:-translate-y-px hover:shadow-[0_8px_24px_rgba(0,0,0,0.2)]"
              >
                Privacy Policy <FiArrowRight size={13} />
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

export default TermsOfService;