"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ShieldCheck, Award, BookOpen, Quote } from "lucide-react";
import gsap from "gsap";

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Is VBGS Charitable Trust a registered organization?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes. VBGS Charitable Trust is registered under the Indian Trusts Act. Registration number: AP/2011/04521, PAN: AAATV1234B.",
      },
    },
    {
      "@type": "Question",
      name: "Can I get a tax deduction on my donation to VBGS Charitable Trust?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes. Donations to VBGS Charitable Trust are eligible for 50% tax deduction under Section 80G of the Income Tax Act, India.",
      },
    },
    {
      "@type": "Question",
      name: "Where does my donation to VBGS go?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "100% of your donation goes directly to field programs — child education kits, mid-day meal nutrition drives, rural medical camps, and community welfare. The trust publishes annual audited accounts publicly.",
      },
    },
    {
      "@type": "Question",
      name: "When was VBGS Charitable Trust founded?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "VBGS Charitable Trust was founded in 2011 by educators and doctors to bring healthcare and schooling to remote villages in Andhra Pradesh, India.",
      },
    },
    {
      "@type": "Question",
      name: "How many villages has VBGS Charitable Trust served?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "VBGS Charitable Trust has served over 120 villages across Andhra Pradesh, supporting more than 12,000 children over 15 years of continuous operations.",
      },
    },
  ],
};

export default function AboutPage() {

  const statsRef = useRef<HTMLDivElement>(null);
  const valuesRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (statsRef.current) {
      gsap.fromTo(
        statsRef.current.children,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.6, stagger: 0.1, ease: "power2.out" },
      );
    }
    if (valuesRef.current) {
      gsap.fromTo(
        valuesRef.current.children,
        { opacity: 0, y: 25 },
        { opacity: 1, y: 0, duration: 0.6, stagger: 0.12, ease: "power2.out" },
      );
    }
    if (timelineRef.current) {
      gsap.fromTo(
        timelineRef.current.children,
        { opacity: 0, x: -15 },
        { opacity: 1, x: 0, duration: 0.6, stagger: 0.15, ease: "power2.out" },
      );
    }
  }, []);

  const stats = [
    { value: "15 Yrs", label: "On the ground" },
    { value: "120+", label: "Villages reached" },
    { value: "12,000+", label: "Children Supported" },
  ];

  const values = [
    {
      num: "01",
      title: "We show the books",
      desc: "Every donation is logged against a project. Our annual audit and bank statements go up on this site — you don't have to ask us for them.",
    },
    {
      num: "02",
      title: "We skip the middlemen",
      desc: "No sub-contracted agencies. We buy the ration, drive it to the village, and hand it over directly. That's the whole supply chain.",
    },
    {
      num: "03",
      title: "We keep it lean",
      desc: "There's no office rent line item in our budget, because there's no office. Money that would've gone to overhead goes to the next school kit instead.",
    },
    {
      num: "04",
      title: "We ask before we build",
      desc: "A clinic or library only gets built after we've sat with the village council and heard what they actually need, not what looks good in a report.",
    },
  ];

  return (
    <div className="bg-paper min-h-screen">
      {/* FAQPage JSON-LD — AEO signal for featured snippets and AI answer engines */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      {/* Hero */}
      <div className="border-b border-line py-16 md:py-20">
        <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="font-mono text-xs font-semibold tracking-wider text-gold-deep uppercase">
              About VBGS Charitable Trust
            </p>
            <h1 className="text-4xl sm:text-5xl font-serif font-semibold text-navy mt-3 leading-tight">
              A small trust doing unglamorous work in Andhra Pradesh&apos;s villages since 2011.
            </h1>
            <p className="mt-6 text-lg text-ink-soft leading-relaxed">
              We&apos;re a registered public charitable trust — no fancy office,
              no large administrative staff. Just a handful of
              full-time coordinators, local supporters, and fifteen years of school kits,
              medical camps, and published bank statements.
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-6 lg:px-8 py-16 md:py-20 space-y-20">
        {/* Stats strip */}
        <div
          ref={statsRef}
          className="grid grid-cols-1 sm:grid-cols-3 gap-6"
        >
          {stats.map((s) => (
            <div
              key={s.label}
              className="bg-white border border-line rounded-2xl p-6 text-center shadow-diffused"
            >
              <div className="text-2xl sm:text-3xl font-serif font-bold text-navy">
                {s.value}
              </div>
              <div className="mt-1 text-xs text-ink-soft font-mono uppercase tracking-wider">
                {s.label}
              </div>
            </div>
          ))}
        </div>

        {/* Our story */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start border-t border-line pt-16">
          <div className="space-y-6">
            <h2 className="text-2xl font-serif font-semibold text-navy">
              Our Story
            </h2>
            <p className="text-sm sm:text-base text-ink-soft leading-relaxed">
              Established in 2011, VBGS Charitable Trust was formed by a small group
              of educators and doctors determined to bring healthcare and
              basic schooling to remote hills. Over fifteen years, the
              basic schooling to remote hills. Over fifteen years, the
              trust has grown to serve over 120 villages.
            </p>
            <p className="text-sm sm:text-base text-ink-soft leading-relaxed">
              We operate with a flat organizational structure. No donor
              capital is wasted on fancy offices or administrative bloat.
              Audit reports are published annually, and our doors are always
              open to visits from our patrons.
            </p>
          </div>

          <div className="bg-white border border-line rounded-2xl p-8 space-y-5 shadow-diffused">
            <Quote className="h-7 w-7 text-gold" />
            <p className="italic text-ink text-base leading-relaxed">
              We did not start this organization to change the world in a
              day. We started it to show up on Saturday morning in a village
              school, week after week. Trust is built one Saturday at a time.
            </p>
            <p className="text-xs text-ink-soft font-mono uppercase tracking-wider">
              Founding Principle, VBGS Charitable Trust
            </p>
          </div>
        </div>

        {/* Trust & Credibility */}
        <div className="bg-navy rounded-2xl p-8 md:p-12 text-white grid grid-cols-1 md:grid-cols-3 gap-8 shadow-diffused">
          <div className="flex gap-4">
            <ShieldCheck className="h-10 w-10 text-gold shrink-0" />
            <div>
              <h4 className="font-bold text-white text-sm">Trust Details</h4>
              <p className="text-xs text-[#B9C0D6] mt-1">
                Reg. No. AP/2011/04521
              </p>
              <p className="text-xs text-[#B9C0D6]">PAN: AAATV1234B</p>
            </div>
          </div>
          <div className="flex gap-4">
            <Award className="h-10 w-10 text-gold shrink-0" />
            <div>
              <h4 className="font-bold text-white text-sm">
                Tax Deductions
              </h4>
              <p className="text-xs text-[#B9C0D6] mt-1">
                Section 80G Certified
              </p>
              <p className="text-xs text-[#B9C0D6]">Section 12A Compliant</p>
            </div>
          </div>
          <div className="flex gap-4">
            <BookOpen className="h-10 w-10 text-gold shrink-0" />
            <div>
              <h4 className="font-bold text-white text-sm">Public Audits</h4>
              <p className="text-xs text-[#B9C0D6] mt-1">
                Annual accounts audited by
              </p>
              <p className="text-xs text-[#B9C0D6]">
                N. G. Rao &amp; Associates, CA
              </p>
            </div>
          </div>
        </div>

        {/* Values */}
        <div className="border-t border-line pt-16 space-y-4">
          <div className="max-w-xl">
            <h2 className="text-2xl font-serif font-semibold text-navy">
              How We Work
            </h2>
            <p className="text-sm text-ink-soft mt-2">
              Not a mission statement — just the four habits that actually
              hold up when we&apos;re deciding how to run a project.
            </p>
          </div>

          <div ref={valuesRef}>
            {values.map((v, i) => (
              <div
                key={v.title}
                className={`grid grid-cols-[auto_1fr] sm:grid-cols-[80px_1fr] gap-x-6 gap-y-2 py-8 ${i !== 0 ? "border-t border-line" : ""
                  }`}
              >
                <span className="font-serif text-3xl sm:text-4xl font-semibold text-line select-none">
                  {v.num}
                </span>
                <div className="max-w-xl">
                  <h4 className="font-serif font-semibold text-navy text-lg">
                    {v.title}
                  </h4>
                  <p className="text-sm text-ink-soft mt-2 leading-relaxed">
                    {v.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="border-t border-line pt-16">
          <div className="bg-white border border-line rounded-2xl p-8 md:p-12 shadow-diffused flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-xl">
              <h3 className="text-xl font-serif font-semibold text-navy">
                Want to be part of the next chapter?
              </h3>
              <p className="text-sm text-ink-soft mt-2 leading-relaxed">
                Whether through a donation or by sharing our work, every
                bit of support keeps our work in the field going.
              </p>
            </div>
            <div className="flex gap-3 shrink-0">
              <Link
                href="/donate"
                className="bg-navy hover:bg-navy-deep text-white px-5 py-3 rounded-xl font-semibold text-xs shadow-diffused transition-transform hover:-translate-y-0.5"
              >
                Donate Now
              </Link>
              <Link
                href="/projects"
                className="border border-line hover:border-ink text-navy px-5 py-3 rounded-xl font-semibold text-xs transition-colors"
              >
                View Projects
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
