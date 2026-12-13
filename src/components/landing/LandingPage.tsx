import { GuideLink } from "@/components/GuideIcon";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Info, Landmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HeroDemo } from "@/components/landing/HeroDemo";
import { AnswerMock, StudioMock } from "@/components/landing/Mocks";
import {
  ANSWER_POINTS,
  GUIDES,
  NAV_LINKS,
  PRIVACY_POINTS,
  STEPS,
} from "@/components/landing/landing-content";

const CONTAINER = "mx-auto max-w-6xl px-4 sm:px-6";
const SECTION = "scroll-mt-16 py-20 sm:py-28";

function SectionHeading({ eyebrow, id, title }: { eyebrow: string; id: string; title: string }) {
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">{eyebrow}</p>
      <h2 id={id} className="mt-3 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
        {title}
      </h2>
    </>
  );
}

function StartButton({ label = "Започни", className = "" }: { label?: string; className?: string }) {
  return (
    <Button asChild size="lg" className={`h-12 rounded-full px-7 font-semibold ${className}`}>
      <Link to="/chat">
        {label} <ArrowRight className="h-4 w-4" />
      </Link>
    </Button>
  );
}

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className={`${CONTAINER} flex items-center justify-between gap-4 py-3`}>
          <Link to="/" className="inline-flex items-center gap-2.5 hover:opacity-80">
            <Landmark className="h-6 w-6 text-primary" />
            <span className="font-serif text-xl font-bold tracking-tight">CivicAI</span>
          </Link>
          <nav aria-label="Делови на страницата" className="hidden gap-7 text-sm md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-muted-foreground transition-colors hover:text-primary"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <GuideLink />
            <Button asChild className="rounded-full px-5 font-semibold">
              <Link to="/chat">Започни</Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* 1. Hero */}
        <section aria-labelledby="hero-title" className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 [background-image:radial-gradient(var(--color-border)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
          />
          <div
            aria-hidden="true"
            className="absolute -top-40 right-[-10%] h-[36rem] w-[36rem] rounded-full bg-primary/15 blur-3xl"
          />
          <div
            className={`${CONTAINER} relative grid items-center gap-14 py-16 sm:py-24 lg:grid-cols-[1.15fr_0.85fr]`}
          >
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
              <p className="inline-flex rounded-full border border-primary/25 bg-card px-4 py-1.5 text-xs font-semibold text-primary shadow-2xs">
                Еден асистент за државните услуги
              </p>
              <h1
                id="hero-title"
                className="mt-6 font-serif text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl"
              >
                Кажи го еднаш. <span className="text-primary">CivicAI ги пополнува документите.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
                Јасен одговор на македонски, со извори. Точните документи за твојата ситуација, со
                полиња предложени од твојот профил.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <StartButton />
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="h-12 rounded-full bg-card px-7 font-semibold"
                >
                  <a href="#kako">Погледни како работи</a>
                </Button>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                {["Одговори со извори", "На македонски", "ЕМБГ во текст се маскира"].map((chip) => (
                  <li key={chip} className="inline-flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-success" /> {chip}
                  </li>
                ))}
              </ul>
            </div>
            <HeroDemo />
          </div>
        </section>

        {/* 2. Three steps */}
        <section id="kako" aria-labelledby="kako-title" className={`${SECTION} border-y border-border bg-card`}>
          <div className={CONTAINER}>
            <div className="text-center">
              <SectionHeading eyebrow="Како работи" id="kako-title" title="Три чекори до готови документи" />
            </div>
            <ol className="mt-14 grid gap-6 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className="relative rounded-3xl border border-border bg-background p-7 transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
                >
                  <span
                    aria-hidden="true"
                    className="absolute right-6 top-4 text-6xl font-semibold text-primary/10"
                  >
                    {index + 1}
                  </span>
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary text-primary-foreground">
                    <step.icon className="h-6 w-6" />
                  </span>
                  <h3 className="mt-6 text-lg font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
                  {step.tags && (
                    <ul className="mt-4 flex gap-2">
                      {step.tags.map((tag) => (
                        <li key={tag} className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
                          {tag}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 3. Cited answers */}
        <section id="odgovori" aria-labelledby="odgovori-title" className={SECTION}>
          <div className={`${CONTAINER} grid items-center gap-12 lg:grid-cols-2`}>
            <div>
              <SectionHeading eyebrow="Прашај" id="odgovori-title" title="Одговори што можеш да ги провериш" />
              <p className="mt-5 max-w-lg leading-relaxed text-muted-foreground">
                Прашај со свои зборови. CivicAI бара во проверени информации за државни услуги и ти
                покажува од каде доаѓа одговорот.
              </p>
              <ul className="mt-7 space-y-3.5">
                {ANSWER_POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-sm">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent text-primary">
                      <Check className="h-3 w-3" />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <AnswerMock />
          </div>
        </section>

        {/* 4. Guided procedures and the document studio */}
        <section id="vodichi" aria-labelledby="vodichi-title" className={`${SECTION} border-y border-border bg-card`}>
          <div className={CONTAINER}>
            <div className="text-center">
              <SectionHeading eyebrow="Водени постапки" id="vodichi-title" title="Само документите што ти требаат" />
              <p className="mx-auto mt-4 max-w-xl leading-relaxed text-muted-foreground">
                Одговори на неколку кратки прашања и CivicAI го составува пакетот за твојата ситуација.
              </p>
            </div>
            <div className="mx-auto mt-12 grid max-w-4xl gap-6 md:grid-cols-2">
              {GUIDES.map((guide) => (
                <article
                  key={guide.title}
                  className="rounded-3xl border border-border bg-background p-7 transition-all hover:border-primary/40 hover:shadow-lg"
                >
                  <div className="flex items-center gap-4">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent text-primary">
                      <guide.icon className="h-6 w-6" />
                    </span>
                    <div>
                      <h3 className="text-lg font-semibold">{guide.title}</h3>
                      <p className="text-sm text-muted-foreground">{guide.text}</p>
                    </div>
                  </div>
                  <ul className="mt-6 space-y-3 border-t border-border pt-5 text-sm">
                    {guide.items.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /> {item}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            <div className="mx-auto mt-14 max-w-4xl">
              <StudioMock />
            </div>
          </div>
        </section>

        {/* 5. Privacy */}
        <section id="privatnost" aria-labelledby="privatnost-title" className={`${SECTION} bg-foreground text-background`}>
          <div className={CONTAINER}>
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-background/70">
                Приватност
              </p>
              <h2 id="privatnost-title" className="mt-3 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
                Твоите податоци, твоја одлука
              </h2>
            </div>
            <ul className="mt-12 grid gap-5 md:grid-cols-3">
              {PRIVACY_POINTS.map((point) => (
                <li key={point.title} className="rounded-3xl border border-background/15 bg-background/5 p-7">
                  <point.icon className="h-7 w-7" />
                  <h3 className="mt-5 text-lg font-semibold">{point.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-background/75">{point.text}</p>
                </li>
              ))}
            </ul>
            <p className="mx-auto mt-8 flex max-w-2xl items-start gap-3 text-sm leading-relaxed text-background/75">
              <Info className="mt-0.5 h-5 w-5 shrink-0" />
              Сликите и гласовните снимки ги обработува надворешна ВИ услуга и тие не се маскираат.
              Прикачувај само она што сакаш да го споделиш.
            </p>
          </div>
        </section>

        {/* 6. Final call to action */}
        <section aria-labelledby="start-title" className={SECTION}>
          <div className={CONTAINER}>
            <div className="relative overflow-hidden rounded-[2rem] bg-primary px-6 py-16 text-center text-primary-foreground sm:px-12">
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-20 [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:20px_20px]"
              />
              <div className="relative">
                <h2 id="start-title" className="font-serif text-3xl font-bold tracking-tight sm:text-4xl">
                  Почни со едно прашање
                </h2>
                <p className="mx-auto mt-4 max-w-md text-primary-foreground/85">
                  Кажи што сакаш да завршиш, а CivicAI ќе ти ги покаже следните чекори.
                </p>
                <StartButton label="Прашај CivicAI" className="mt-8 bg-card text-primary hover:bg-card/90" />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <p className={`${CONTAINER} text-center text-xs leading-relaxed text-muted-foreground`}>
          CivicAI е помошна алатка, а не државна институција. Пред поднесување, провери ги
          документите, роковите и таксите кај надлежната институција.
        </p>
      </footer>
    </div>
  );
}
