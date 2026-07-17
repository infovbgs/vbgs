import React from "react";
import Link from "next/link";
import Image from "next/image";

interface Cause {
  num: string;
  title: string;
  description: string;
  href: string;
  image: string;
}

export const Causes: React.FC = () => {
  const list: Cause[] = [
    {
      num: "01",
      title: "Education",
      description:
        "School kits, tuition support, and library access for first-generation learners.",
      href: "/projects?category=education",
      image:
        "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?q=80&w=600&auto=format&fit=crop",
    },
    {
      num: "02",
      title: "Medical Aid",
      description:
        "Free health camps, essential medicines, and emergency treatment support.",
      href: "/projects?category=medical",
      image:
        "https://images.unsplash.com/photo-1576091160550-2173dba999ef?q=80&w=600&auto=format&fit=crop",
    },
    {
      num: "03",
      title: "Food Security",
      description:
        "Daily meal programmes and ration kits for families facing food insecurity.",
      href: "/projects?category=food",
      image:
        "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?q=80&w=600&auto=format&fit=crop",
    },
    {
      num: "04",
      title: "Women's Empowerment",
      description:
        "Skill training and micro-loans that help women build independent incomes.",
      href: "/projects?category=empowerment",
      image:
        "https://images.unsplash.com/photo-1542810634-71277d95dcbb?q=80&w=600&auto=format&fit=crop",
    },
    {
      num: "05",
      title: "Environment",
      description:
        "Tree planting, clean water access, and village-level waste management.",
      href: "/projects?category=environment",
      image:
        "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?q=80&w=600&auto=format&fit=crop",
    },
    {
      num: "06",
      title: "Animal Welfare",
      description:
        "Shelter, vaccination drives, and rescue support for street and farm animals.",
      href: "/projects?category=animal",
      image:
        "https://images.unsplash.com/photo-1543466835-00a7907e9de1?q=80&w=600&auto=format&fit=crop",
    },
    {
      num: "07",
      title: "Elder Care",
      description:
        "Shelter, nutrition, and companionship for elders without family support.",
      href: "/projects?category=eldercare",
      image:
        "https://images.unsplash.com/photo-1516627145497-ae6968895b74?q=80&w=600&auto=format&fit=crop",
    },
  ];

  return (
    <section className="py-14 bg-paper">
      <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-6 lg:px-8">
        <div className="max-w-xl mb-10">
          <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-navy leading-tight">
            What we work on
          </h2>
          <p className="mt-3 text-base text-ink-soft leading-relaxed">
            Choose a cause that matters to you, or let us put your gift where
            it&apos;s needed most.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {list.map((cause) => (
            <Link
              key={cause.num}
              href={cause.href}
              className="group relative h-[320px] rounded-2xl overflow-hidden shadow-diffused flex flex-col justify-end p-6 hover:-translate-y-1 transition-transform duration-300 bg-navy-deep"
            >
              {/* Photo background */}
              <Image
                src={cause.image}
                alt={cause.title}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                className="object-cover group-hover:scale-102 transition-transform duration-500"
              />

              {/* Gradient Overlay */}
              <div
                className="absolute inset-0 z-10"
                style={{
                  background:
                    "linear-gradient(to top, rgba(14,23,41,0.92) 0%, rgba(14,23,41,0.4) 60%, transparent 100%)",
                }}
              />

              {/* Bottom blur layer */}
              <div
                className="absolute inset-x-0 bottom-0 h-1/3 z-10"
                style={{
                  backdropFilter: "blur(4px)",
                  WebkitBackdropFilter: "blur(4px)",
                  maskImage:
                    "linear-gradient(to top, black 50%, transparent 100%)",
                  WebkitMaskImage:
                    "linear-gradient(to top, black 50%, transparent 100%)",
                }}
              />

              {/* Content overlay */}
              <div className="relative z-20">
                <span className="text-[10px] font-mono text-gold mb-2 block tracking-wider font-semibold">
                  {cause.num}
                </span>
                <h4 className="text-base font-serif font-semibold text-white mb-2 leading-tight">
                  {cause.title}
                </h4>
                <p className="text-[12.5px] leading-relaxed text-white/70">
                  {cause.description}
                </p>
              </div>
            </Link>
          ))}

          {/* All Open Projects CTA Card */}
          <Link
            href="/projects"
            className="group relative h-[320px] rounded-2xl overflow-hidden shadow-diffused flex flex-col justify-between p-6 bg-navy text-white hover:-translate-y-1 transition-transform duration-300 border border-white/5"
          >
            <div>
              <span className="text-[10px] font-mono text-gold mb-2 block tracking-wider font-semibold">
                ALL
              </span>
              <h4 className="text-lg font-serif font-semibold text-white mb-2 leading-tight">
                All open projects
              </h4>
              <p className="text-[12.5px] leading-relaxed text-white/70">
                Browse live funding goals, read ground diaries, and see
                real-time progress counters.
              </p>
            </div>
            <span className="text-xs font-semibold text-white hover:text-gold transition-colors inline-flex items-center gap-1">
              View all projects →
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
};
