import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Baby,
  BookOpen,
  Briefcase,
  Building2,
  Car,
  ChevronLeft,
  ChevronRight,
  FileSearch,
  FileText,
  GraduationCap,
  HeartHandshake,
  House,
  IdCard,
  Landmark,
  MessagesSquare,
  Mic,
  MousePointerClick,
  Newspaper,
  Paperclip,
  Umbrella,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Chat } from "@/components/Chat";
import { Topics } from "@/components/Topics";
import { LifeEventWorkspace } from "@/components/LifeEventWorkspace";
import { ProfileMenu } from "@/components/ProfileMenu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getLifeEvent, type LifeEventId } from "@/lib/life-events";
import { CitizenProfileProvider, DEMO_CITIZEN_PROFILE, useCitizenProfile } from "@/lib/citizen-profile";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CivicAI — Твој водич низ државните услуги" },
      {
        name: "description",
        content:
          "Прашај на македонски и добиј јасен одговор: потребни документи, услови и чекори, со извори.",
      },
      { property: "og:title", content: "CivicAI — Твој водич низ државните услуги" },
      {
        property: "og:description",
        content: "AI асистент за државни услуги, закони и постапки во Северна Македонија.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const HERO_SLIDES: { src: string; mobileSrc?: string; alt: string; position: string }[] = [
  {
    src: "/images/stone-bridge-dusk.jpg",
    // Tighter crop from the same photo without the baked-in search pill,
    // used on phones where the wide image would otherwise be center-cropped.
    mobileSrc: "/images/stone-bridge-dusk-mobile.jpg",
    alt: "Камен мост во Скопје на самрак",
    position: "center",
  },
  { src: "/images/stone-bridge-day.jpg", alt: "Камен мост во Скопје", position: "center 62%" },
  { src: "/images/stone-bridge-night.jpg", alt: "Камен мост во Скопје ноќе", position: "center 58%" },
  { src: "/images/stone-bridge-day2.jpg", alt: "Камен мост и скулптури во Скопје", position: "center 62%" },
];

type LandingAction =
  | { type: "life-event"; id: LifeEventId }
  | { type: "question"; text: string };

const QUICK_PILLS: { label: string; action: LandingAction }[] = [
  {
    label: "МВР · Пасоси и лична карта",
    action: { type: "question", text: "Што ми треба за да извадам пасош за прв пат?" },
  },
  {
    label: "АВРСМ · М1/М2 образец",
    action: {
      type: "question",
      text: "Како да добијам М1/М2 образец за пријава или одјава од работа?",
    },
  },
  {
    label: "УЈП · Даночна пријава",
    action: {
      type: "question",
      text: "Како да добијам електронско уверение за остварен доход?",
    },
  },
  {
    label: "ФЗОМ · Здравствено",
    action: {
      type: "question",
      text: "Како да проверам дали сум здравствено осигуран?",
    },
  },
];

// Order matches the landing design (row-wise): left column and right column
// in the mockup. Life-event entries open the guided workspace; the rest ask
// CivicAI the matching catalog question in the chat below.
const LIFE_EVENT_ITEMS: { label: string; icon: LucideIcon; action: LandingAction }[] = [
  { label: "Раѓање на дете", icon: Baby, action: { type: "life-event", id: "novorodence" } },
  {
    label: "Лична карта и пасош · МВР",
    icon: IdCard,
    action: { type: "life-event", id: "licni-dokumenti" },
  },
  {
    label: "Вработување и М1/М2",
    icon: Briefcase,
    action: {
      type: "question",
      text: "Како да добијам М1/М2 образец за пријава или одјава од работа?",
    },
  },
  {
    label: "Склучување брак · УВМК",
    icon: HeartHandshake,
    action: {
      type: "question",
      text: "Како да добијам уверение за слободна брачна состојба?",
    },
  },
  {
    label: "Купување имот · Катастар",
    icon: House,
    action: { type: "question", text: "Како да извадам имотен лист?" },
  },
  {
    label: "Пензионирање · ПИОМ",
    icon: Umbrella,
    action: {
      type: "question",
      text: "Како да добијам уверение за пензиски стаж, плати и надоместоци?",
    },
  },
  { label: "Отворање фирма · ЦРРСМ", icon: Building2, action: { type: "life-event", id: "nov-biznis" } },
  {
    label: "Возачка дозвола · МВР",
    icon: Car,
    action: { type: "question", text: "Како да ја обновам возачката дозвола?" },
  },
  {
    label: "Стипендии · МОН",
    icon: GraduationCap,
    action: {
      type: "question",
      text: "Кои се условите за ученичка стипендија за социјална поддршка?",
    },
  },
  {
    label: "Даночна пријава · УЈП",
    icon: FileText,
    action: {
      type: "question",
      text: "Како да добијам електронско уверение за остварен доход?",
    },
  },
];

const NEWS_ITEMS: { label: string; icon: LucideIcon }[] = [
  { label: "Вести", icon: Newspaper },
  { label: "Настани", icon: Users },
  { label: "Проекти", icon: MousePointerClick },
  { label: "Анализи", icon: FileSearch },
];

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function Index() {
  // When a topic is clicked we pass its question to <Chat />. The counter makes repeated clicks work.
  const [preset, setPreset] = useState<{ text: string; id: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [lifeEventId, setLifeEventId] = useState<LifeEventId | null>(null);
  const [heroQuery, setHeroQuery] = useState("");
  const [slide, setSlide] = useState(0);
  const [slidePaused, setSlidePaused] = useState(false);

  useEffect(() => {
    if (slidePaused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(
      () => setSlide((current) => (current + 1) % HERO_SLIDES.length),
      6500,
    );
    return () => window.clearInterval(timer);
  }, [slidePaused]);

  function askQuestion(text: string) {
    setPreset((previous) => ({ text, id: (previous?.id ?? 0) + 1 }));
  }

  function runAction(action: LandingAction) {
    if (action.type === "life-event") {
      setLifeEventId(action.id);
    } else {
      askQuestion(action.text);
    }
  }

  const showSlide = (next: number) =>
    setSlide(((next % HERO_SLIDES.length) + HERO_SLIDES.length) % HERO_SLIDES.length);

  return (
    <CitizenProfileProvider initialProfile={DEMO_CITIZEN_PROFILE}>
      <div className="min-h-screen bg-background text-foreground">
        <SiteHeader hidden={lifeEventId === "nov-biznis"} />

        <main
          className={lifeEventId ? "hidden" : undefined}
          aria-hidden={lifeEventId ? true : undefined}
        >
          <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-6">
            {/* Headline */}
            <section className="pt-10 text-center sm:pt-12">
              <p className="text-[13px] font-bold uppercase tracking-[0.18em] text-primary">
                Државни услуги, објаснети
              </p>
              <h1 className="mt-3 font-serif text-4xl font-bold leading-[1.15] sm:text-[44px]">
                Прашај што те интересира.
                <br />
                Добиј јасен одговор.
              </h1>
              <p className="mt-4 text-[15px] text-muted-foreground">
                Сите процедури, документи и рокови во Македонија — со проверени извори.
              </p>
            </section>

            {/* Hero photo carousel with the search pill on top */}
            <section
              className="relative mt-9 aspect-[4.66/1] min-h-[180px] w-full overflow-hidden rounded-2xl shadow-sm"
              aria-roledescription="carousel"
              aria-label="Камен мост во Скопје"
              onMouseEnter={() => setSlidePaused(true)}
              onMouseLeave={() => setSlidePaused(false)}
            >
              {HERO_SLIDES.map((heroSlide, index) => (
                <picture
                  key={heroSlide.src}
                  className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${
                    index === slide ? "opacity-100" : "pointer-events-none opacity-0"
                  }`}
                >
                  {heroSlide.mobileSrc && (
                    <source media="(max-width: 639px)" srcSet={heroSlide.mobileSrc} />
                  )}
                  <img
                    src={heroSlide.src}
                    alt={index === slide ? heroSlide.alt : ""}
                    aria-hidden={index !== slide}
                    style={{ objectPosition: heroSlide.position }}
                    className="h-full w-full object-cover"
                  />
                </picture>
              ))}

              <button
                type="button"
                aria-label="Претходна слика"
                onClick={() => showSlide(slide - 1)}
                className="absolute left-2 top-1/2 z-10 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-stone-600 shadow transition-colors hover:bg-white hover:text-foreground"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Следна слика"
                onClick={() => showSlide(slide + 1)}
                className="absolute right-2 top-1/2 z-10 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-stone-600 shadow transition-colors hover:bg-white hover:text-foreground"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              <form
                className="absolute left-1/2 top-[4%] z-10 flex h-[28%] min-h-[52px] w-[92%] -translate-x-1/2 items-center gap-1 rounded-full bg-white py-2 pl-3 pr-2 shadow-[0_10px_35px_rgba(60,20,0,0.22)] sm:w-[68%] sm:pl-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  const question = heroQuery.trim();
                  if (question) askQuestion(question);
                  else scrollToId("civic-chat");
                  setHeroQuery("");
                }}
              >
                <button
                  type="button"
                  aria-label="Гласовно прашање во разговорот"
                  title="Гласовно прашање во разговорот"
                  onClick={() => scrollToId("civic-chat")}
                  className="shrink-0 rounded-full p-1.5 text-amber-600 transition-colors hover:bg-cream hover:text-amber-700"
                >
                  <Mic className="h-[18px] w-[18px]" />
                </button>
                <button
                  type="button"
                  aria-label="Прикачи слика во разговорот"
                  title="Прикачи слика во разговорот"
                  onClick={() => scrollToId("civic-chat")}
                  className="shrink-0 rounded-full p-1.5 text-amber-600 transition-colors hover:bg-cream hover:text-amber-700"
                >
                  <Paperclip className="h-[18px] w-[18px]" />
                </button>
                <label htmlFor="hero-question" className="sr-only">
                  Вашето прашање
                </label>
                <input
                  id="hero-question"
                  value={heroQuery}
                  onChange={(event) => setHeroQuery(event.target.value)}
                  placeholder="Како да извадам М1/М2 образец преку АВРСМ или eID?"
                  className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-stone-500 sm:text-[15px]"
                />
                <button
                  type="submit"
                  aria-label="Испрати прашање"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90 sm:h-10 sm:w-10"
                >
                  <ArrowRight className="h-5 w-5" />
                </button>
              </form>

              <div className="absolute bottom-3 left-1/2 z-10 flex min-w-[140px] -translate-x-1/2 items-center justify-center gap-1.5 rounded-full bg-white/85 px-5 py-2 shadow-sm">
                {HERO_SLIDES.map((heroSlide, index) => (
                  <button
                    key={heroSlide.src}
                    type="button"
                    aria-label={`Слика ${index + 1}: ${heroSlide.alt}`}
                    aria-current={index === slide ? "true" : undefined}
                    onClick={() => showSlide(index)}
                    className="grid h-4 place-items-center"
                  >
                    <span
                      className={`block rounded-full transition-all ${
                        index === slide ? "h-1.5 w-6 bg-gold" : "h-1.5 w-1.5 bg-primary/35"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </section>

            {/* Quick institution pills */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {QUICK_PILLS.map((pill) => (
                <button
                  key={pill.label}
                  type="button"
                  disabled={busy}
                  onClick={() => runAction(pill.action)}
                  className="rounded-full border border-[#ead9c2] bg-cream px-4 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:border-gold hover:text-foreground disabled:opacity-60"
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {/* Life events */}
            <section id="life-events" className="mt-12 scroll-mt-24" aria-labelledby="life-events-title">
              <h2 id="life-events-title" className="font-serif text-[22px] font-bold">
                Животни настани
              </h2>
              <div className="mt-4 grid gap-x-6 gap-y-2.5 md:grid-cols-2">
                {LIFE_EVENT_ITEMS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => runAction(item.action)}
                    className="flex items-center gap-3 rounded-lg border border-[#f0e4ce] border-l-4 border-l-gold bg-cream px-4 py-3 text-left shadow-[0_1px_2px_rgba(80,50,0,0.06)] transition-colors hover:border-gold hover:bg-white"
                  >
                    <item.icon className="h-[18px] w-[18px] shrink-0 text-primary" aria-hidden />
                    <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-stone-900">
                      {item.label}
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-stone-400" aria-hidden />
                  </button>
                ))}
              </div>
            </section>

            {/* News, events and projects */}
            <section
              id="news-section"
              className="mt-12 scroll-mt-24 border-t border-border pt-10"
              aria-labelledby="news-title"
            >
              <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
                <div className="max-w-sm shrink-0">
                  <h2 id="news-title" className="text-xl font-bold">
                    Вести, настани и проекти
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Бидете во тек со најновите вести, претстојни настани, активни проекти и
                    официјални анализи.
                  </p>
                </div>
                <div className="grid flex-1 grid-cols-4 gap-2 sm:gap-4">
                  {NEWS_ITEMS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => scrollToId("topics-section")}
                      title={`${item.label} — популарни теми`}
                      className="group flex flex-col items-center gap-2.5"
                    >
                      <span className="grid h-16 w-16 place-items-center rounded-full border-2 border-primary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground sm:h-[72px] sm:w-[72px]">
                        <item.icon className="h-7 w-7" aria-hidden />
                      </span>
                      <span className="text-sm font-bold">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Conversation — the hero search and topic questions land here */}
            <section id="civic-chat" className="mx-auto mt-16 max-w-4xl scroll-mt-24">
              <Chat preset={preset} onBusyChange={setBusy} onLifeEvent={setLifeEventId} />
            </section>

            {/* Popular topics */}
            <section id="topics-section" className="mx-auto mt-14 max-w-4xl scroll-mt-24">
              <Topics
                busy={busy}
                onQuestion={(text) => {
                  setPreset((previous) => ({ text, id: (previous?.id ?? 0) + 1 }));
                }}
              />
            </section>
          </div>

          <footer className="mt-16 border-t border-border">
            <div className="mx-auto w-full max-w-[1240px] px-4 py-5 sm:px-6">
              <p className="text-center text-xs text-muted-foreground">
                CivicAI е помошна алатка. За конечни информации секогаш проверете кај надлежната
                институција.
              </p>
              <p className="mt-2 text-center text-[11px] tracking-wide text-muted-foreground">
                uslugi.gov.mk&nbsp;&nbsp;·&nbsp;&nbsp;МВР&nbsp;&nbsp;·&nbsp;&nbsp;УЈП&nbsp;&nbsp;·&nbsp;&nbsp;АВРСМ&nbsp;&nbsp;·&nbsp;&nbsp;ФЗОМ&nbsp;&nbsp;·&nbsp;&nbsp;АКН&nbsp;&nbsp;·&nbsp;&nbsp;ЦРРСМ
              </p>
            </div>
          </footer>
        </main>

        <LifeEventWorkspace event={getLifeEvent(lifeEventId)} onClose={() => setLifeEventId(null)} />
      </div>
    </CitizenProfileProvider>
  );
}

function SiteHeader({ hidden }: { hidden?: boolean }) {
  const { setProfileDialogOpen } = useCitizenProfile();

  if (hidden) return null;

  const menuItems: { label: string; icon: LucideIcon; onSelect: () => void }[] = [
    {
      label: "Мој профил",
      icon: UserRound,
      onSelect: () => setProfileDialogOpen(true),
    },
    {
      label: "Разговор со CivicAI",
      icon: MessagesSquare,
      onSelect: () => scrollToId("civic-chat"),
    },
    {
      label: "Животни настани",
      icon: HeartHandshake,
      onSelect: () => scrollToId("life-events"),
    },
    {
      label: "Популарни теми",
      icon: BookOpen,
      onSelect: () => scrollToId("topics-section"),
    },
  ];

  return (
    <header className="site-header sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-[1240px] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <a href="/" className="flex items-center gap-2" aria-label="CivicAI — почетна">
            <Landmark className="h-6 w-6 shrink-0 text-primary" />
            <span className="font-serif text-[22px] font-bold leading-none">CivicAI</span>
          </a>
          <span className="hidden items-center rounded-full bg-accent px-3 py-1 text-[11px] font-semibold text-accent-foreground md:inline-flex">
            Македонија · uslugi.gov.mk
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Hosts the profile dialog; opened from the Мени below to match the mockup header. */}
          <span className="hidden" aria-hidden>
            <ProfileMenu />
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex items-center justify-center rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Мени
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-52">
              {menuItems.map((item) => (
                <DropdownMenuItem
                  key={item.label}
                  onSelect={item.onSelect}
                  className="cursor-pointer gap-2.5 py-2.5"
                >
                  <item.icon className="h-4 w-4 text-primary" aria-hidden />
                  {item.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
