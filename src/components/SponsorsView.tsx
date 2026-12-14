import { ArrowLeft, CheckCircle2, Dumbbell, ExternalLink, Flame, Mail, ShieldCheck, Sparkles, Zap } from 'lucide-react';

const FOUNDING_SLOTS = [
  {
    slot: 'FOUNDING SLOT #01',
    category: 'GARAGE IRON & RACKS',
    title: 'YOUR BARBELL & HOME-GYM BRAND HERE',
    pitch:
      'Put your plates, benches, racks, and pull-up rigs directly in front of lifters logging garage workouts every week.',
    badge: 'OPEN SPOT',
    icon: Dumbbell,
  },
  {
    slot: 'FOUNDING SLOT #02',
    category: 'FUEL & HYDRATION',
    title: 'CLEAN PROTEIN, CREATINE & ELECTROLYTES',
    pitch:
      'No gimmicks, no proprietary blends. Reach athletes who care about real numbers, progressive overload, and recovery.',
    badge: 'OPEN SPOT',
    icon: Flame,
  },
  {
    slot: 'FOUNDING SLOT #03',
    category: 'RUNNING & RECOVERY',
    title: 'SHOES, APPAREL & MOBILITY GEAR',
    pitch:
      'For the lifters who also lace up on Run Days and care about gear that survives heavy iron and road miles.',
    badge: 'OPEN SPOT',
    icon: Zap,
  },
  {
    slot: 'FOUNDING SLOT #04',
    category: 'COMMUNITY PARTNER',
    title: 'LOCAL GYMS, COACHES & CREATORS',
    pitch:
      'Feature your training program, coaching roster, or community challenge right on the PlateClock Sponsors wall.',
    badge: 'OPEN SPOT',
    icon: Sparkles,
  },
];

const NO_BS_PROMISES = [
  'Zero pop-up ads interrupting your rest clock.',
  'Zero mid-set banners shrinking your weight & rep buttons.',
  'Zero invasive ad trackers slowing down the gym floor.',
  '100% transparent—if a brand backs PlateClock, they live right here.',
];

export function SponsorsView({ onBack }: { onBack?: () => void }) {
  return (
    <div className="px-4 md:px-6 pt-4 md:pt-6 pb-28 md:pb-12 max-w-[1040px] mx-auto space-y-5">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#14141A] px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white/85 hover:border-accent/45 hover:text-accent"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Workout
        </button>
      )}
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <p className="text-[11px] font-black uppercase tracking-[0.22em] text-accent">
            THE NO-BS AD PAGE
          </p>
          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-white/80">
            100% AD-FREE WORKOUTS
          </span>
        </div>
        <h1 className="mt-1 font-display italic text-4xl md:text-5xl font-black uppercase leading-none text-white">
          SPONSORS
        </h1>
      </div>

      {/* No-BS Manifesto Card */}
      <div className="rounded-3xl border border-accent/35 bg-[#121216] p-5 studio-stripes space-y-4">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-ink shadow-accent-glow">
            <ShieldCheck className="w-6 h-6 stroke-[2.4]" />
          </div>
          <div>
            <h2 className="font-display italic text-2xl font-black uppercase leading-tight text-white">
              REAL SPONSORS. ZERO GARBAGE ADS.
            </h2>
            <p className="mt-1 text-xs md:text-sm leading-relaxed text-[#C4C4CC]">
              Most workout apps cram banners next to your buttons or throw 30-second videos in front of your timer. Not here. Every brand that helps keep PlateClock fast and free lives strictly on this page—nowhere else.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          {NO_BS_PROMISES.map((line) => (
            <div
              key={line}
              className="flex items-start gap-2 rounded-2xl border border-white/8 bg-[#0C0C10]/90 px-3 py-2.5 text-xs text-white/85"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 text-accent mt-0.5" />
              <span>{line}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Founding Sponsor Slots */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#8E8E98]">
            FOUNDING PARTNER WALL
          </p>
          <span className="font-mono-num text-[11px] font-bold text-accent">
            4 SLOTS AVAILABLE
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {FOUNDING_SLOTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.slot}
                className="flex flex-col justify-between rounded-3xl border border-white/10 bg-[#121216] p-5 space-y-4 hover:border-accent/45 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/12 text-accent border border-accent/25">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[9px] font-black uppercase tracking-[0.2em] text-accent">
                          {item.slot}
                        </p>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#8E8E98]">
                          {item.category}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-lg border border-dashed border-accent/50 bg-accent/10 px-2 py-0.5 text-[9px] font-black uppercase tracking-widest text-accent">
                      {item.badge}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display italic text-2xl font-black uppercase leading-tight text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">{item.pitch}</p>
                  </div>
                </div>

                <a
                  href={`mailto:sponsors@plateclock.org?subject=${encodeURIComponent(
                    `PlateClock Sponsor Inquiry — ${item.category}`
                  )}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/12 bg-[#1A1A22] py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:border-accent hover:text-accent transition-colors"
                >
                  Claim This Spot
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            );
          })}
        </div>
      </div>

      {/* Direct Contact CTA */}
      <div className="rounded-3xl border border-white/10 bg-[#121216] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">
            PARTNER WITH PlateClock
          </p>
          <h3 className="mt-0.5 font-display italic text-2xl font-black uppercase text-white">
            WANT YOUR BRAND ON THIS PAGE?
          </h3>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            Flat, honest sponsorships—no shady ad networks, no clickbait.
          </p>
        </div>
        <a
          href="mailto:sponsors@plateclock.org?subject=PlateClock%20Sponsorship"
          className="flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-accent px-5 py-3.5 font-display text-lg font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
        >
          <Mail className="w-4 h-4" />
          sponsors@plateclock.org
        </a>
      </div>
    </div>
  );
}
