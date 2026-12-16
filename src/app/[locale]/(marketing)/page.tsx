"use client";

import { Suspense, useEffect, useRef, useSyncExternalStore } from "react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useLocale, useTranslations } from "next-intl";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Compass,
  FileDown,
  Layers,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { LanguageSwitcher } from "@/components/language-switcher";
import TextType from "@/components/TextType";
import Galaxy from "@/components/Galaxy";
import { SpotlightCard } from "@/components/marketing/SpotlightCard";
import { LivePipelinePreview } from "@/components/marketing/LivePipelinePreview";
import { InteractiveWorkflowLoop } from "@/components/marketing/InteractiveWorkflowLoop";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const emptySubscribe = () => () => {};

const FEATURE_ITEMS = [
  { key: "planning", icon: Compass },
  { key: "discovery", icon: Search },
  { key: "extraction", icon: ShieldCheck },
  { key: "reasoning", icon: Layers },
  { key: "citations", icon: BookOpenCheck },
  { key: "export", icon: FileDown },
] as const;

const HOW_IT_WORKS_STEPS = [
  { key: "s1", step: "01" },
  { key: "s2", step: "02" },
  { key: "s3", step: "03" },
  { key: "s4", step: "04" },
] as const;

export default function LandingPage() {
  const locale = useLocale();
  const t = useTranslations("landing");
  const tNav = useTranslations("nav");
  const tCommon = useTranslations("common");
  const { resolvedTheme, setTheme } = useTheme();
  const pageRef = useRef<HTMLDivElement>(null);
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const isLight = isClient ? resolvedTheme !== "dark" : true;

  const heroPhrases = t.raw("hero.typedPhrases") as string[];
  const featureHeadings = t.raw("features.typedHeadings") as string[];
  const howHeadings = t.raw("howItWorks.typedHeadings") as string[];
  const workflowHeadings = t.raw("workflow.typedHeadings") as string[];

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      gsap.to("[data-scroll-progress]", {
        scaleX: 1,
        ease: "none",
        scrollTrigger: {
          trigger: pageRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.25,
        },
      });

      const heroTl = gsap.timeline({ defaults: { ease: "power3.out" } });
      heroTl
        .from("[data-hero-reveal]", {
          y: 22,
          opacity: 0,
          duration: 0.65,
          stagger: 0.09,
          clearProps: "transform",
        })
        .from(
          "[data-hero-card]",
          {
            y: 28,
            opacity: 0,
            scale: 0.98,
            duration: 0.75,
            clearProps: "transform",
          },
          "-=0.45",
        );

      gsap.from("[data-feature-card]", {
        y: 28,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: "power2.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: "#features",
          start: "top 78%",
          once: true,
        },
      });

      const stepsTl = gsap.timeline({
        scrollTrigger: {
          trigger: "#how-it-works",
          start: "top 78%",
          once: true,
        },
      });
      stepsTl
        .fromTo(
          "[data-steps-beam]",
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.9,
            ease: "power3.out",
          },
          0,
        )
        .from(
          "[data-step-item]",
          {
            y: 22,
            opacity: 0,
            duration: 0.6,
            stagger: 0.1,
            ease: "power3.out",
            clearProps: "transform",
          },
          0.08,
        );

      gsap.from("[data-workflow-card]", {
        y: 26,
        opacity: 0,
        duration: 0.7,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: "#workflow",
          start: "top 80%",
          once: true,
        },
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={pageRef}
      className="relative min-h-screen bg-bg-app text-fg-primary transition-colors duration-300 dark:bg-[#050c10]"
    >
      {/* Interactive Full-Viewport WebGL Galaxy Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-screen w-full"
      >
        {isClient ? (
          <Galaxy
            density={1}
            glowIntensity={isLight ? 0.28 : 0.3}
            flareIntensity={isLight ? 0.75 : 1}
            starSpeed={0.5}
            mouseRepulsion
            clickWarp
            starColors={isLight ? ["#15803D", "#0F766E", "#166534"] : []}
            hueShift={140}
            saturation={isLight ? 0.45 : 0}
            starSize={1}
            twinkleIntensity={0.3}
            speed={1}
            rotationSpeed={0.1}
            layers={4}
            direction="forward"
            repulsionStrength={2}
            mouseInteraction
            intro
            transparent
            lightMode={isLight}
            backgroundColor={isLight ? "#f8fafc" : "#050c10"}
            opacity={isLight ? 0.42 : 0.95}
          />
        ) : null}

        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            background: isLight
              ? "radial-gradient(ellipse at 50% 0%, rgba(21, 128, 61, 0.08) 0%, rgba(248, 250, 252, 0.55) 60%, rgba(248, 250, 252, 0.85) 100%)"
              : "radial-gradient(ellipse at 50% 0%, rgba(21, 128, 61, 0.14) 0%, rgba(5, 12, 16, 0.42) 60%, rgba(5, 12, 16, 0.76) 100%)",
          }}
        />
      </div>

      {/* Foreground Content Layer */}
      <div className="relative z-10">
        {/* Top Header */}
        <header className="sticky top-0 z-30 border-b border-border-subtle bg-bg-surface/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
            <Link href="/" className="min-w-0 shrink-0">
              <BrandLogo />
            </Link>

            <nav className="hidden items-center gap-6 text-sm font-medium text-fg-secondary lg:flex">
              <a href="#features" className="whitespace-nowrap transition-colors hover:text-fg-primary">
                {t("nav.features")}
              </a>
              <a href="#how-it-works" className="whitespace-nowrap transition-colors hover:text-fg-primary">
                {t("nav.howItWorks")}
              </a>
              <a href="#workflow" className="whitespace-nowrap transition-colors hover:text-fg-primary">
                {t("nav.workflow")}
              </a>
            </nav>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
              <Suspense fallback={<div className="h-9 w-16 rounded-lg border border-border-subtle" />}>
                <LanguageSwitcher compact />
              </Suspense>
              <button
                type="button"
                onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                aria-label={tCommon("toggleTheme")}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-fg-secondary transition-colors hover:bg-bg-muted hover:text-fg-primary"
              >
                <Sun className="hidden h-4 w-4 dark:block" />
                <Moon className="block h-4 w-4 dark:hidden" />
              </button>
              <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
                <Link href="/login">{t("nav.signIn")}</Link>
              </Button>
              <Button variant="outline" size="sm" asChild className="hidden md:inline-flex">
                <Link href="/dashboard">{t("nav.dashboard")}</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/register">
                  {t("nav.getStarted")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>

          {/* Scroll Progress Indicator */}
          <div className="h-[2px] w-full bg-transparent">
            <div
              data-scroll-progress
              className="h-full origin-left scale-x-0 bg-brand-primary"
            />
          </div>
        </header>

        {/* Hero Section */}
        <section className="relative border-b border-border-subtle">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
            <div className="lg:col-span-7">
              <div data-hero-reveal>
                <Badge variant="primary" className="mb-5 px-3 py-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  {t("hero.badge")}
                </Badge>
              </div>

              <h1
                data-hero-reveal
                className="min-h-[3.8em] text-3xl font-bold leading-[1.28] tracking-tight text-fg-primary sm:min-h-[2.8em] sm:text-5xl"
              >
                {t("hero.titlePrefix")}{" "}
                <TextType
                  key={`hero-${locale}`}
                  as="span"
                  className="text-brand-primary"
                  text={heroPhrases}
                  typingSpeed={75}
                  pauseDuration={1500}
                  deletingSpeed={50}
                  deleteMode="backspace"
                  typeEffect="none"
                  mistakes={0}
                  cursorStyle="underscore"
                  cursorGlide
                  showCursor
                  cursorColor="currentColor"
                  prefixColor="currentColor"
                  cursorBlinkDuration={0.5}
                  cursorCharacter="_"
                  prefix=""
                />{" "}
                {t("hero.titleSuffix")}
              </h1>

              <p
                data-hero-reveal
                className="mt-5 max-w-2xl text-base leading-relaxed text-fg-secondary sm:text-lg"
              >
                {t("hero.description")}
              </p>

              <div data-hero-reveal className="mt-8 flex flex-wrap items-center gap-3">
                <Button size="lg" asChild className="group">
                  <Link href="/research/new">
                    {t("hero.startResearch")}
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/dashboard">{t("hero.openDashboard")}</Link>
                </Button>
              </div>

              <div
                data-hero-reveal
                className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-fg-secondary"
              >
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-primary" />
                  {t("hero.trustLocalModel")}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-primary" />
                  {t("hero.trustCitations")}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-primary" />
                  {t("hero.trustExport")}
                </span>
              </div>
            </div>

            {/* Animated Live Pipeline Preview Card */}
            <div data-hero-card className="lg:col-span-5">
              <LivePipelinePreview />
            </div>
          </div>
        </section>

        {/* Key Features */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="flex max-w-2xl flex-col items-start">
            <Badge variant="secondary" className="mb-3">
              {t("features.badge")}
            </Badge>
            <TextType
              key={`features-${locale}`}
              as="h2"
              startOnVisible
              className="!block min-h-[2.8em] w-full text-2xl font-bold leading-snug tracking-tight text-fg-primary sm:min-h-[1.6em] sm:text-3xl"
              text={featureHeadings}
              typingSpeed={75}
              pauseDuration={1500}
              deletingSpeed={50}
              deleteMode="backspace"
              typeEffect="none"
              mistakes={0}
              cursorStyle="underscore"
              cursorGlide
              showCursor
              cursorColor="var(--color-primary)"
              prefixColor="currentColor"
              cursorBlinkDuration={0.5}
              cursorCharacter="_"
              prefix=""
            />
            <p className="mt-3 text-sm leading-relaxed text-fg-secondary sm:text-base">
              {t("features.subtitle")}
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURE_ITEMS.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.key} data-feature-card>
                  <SpotlightCard className="h-full bg-bg-surface/88 backdrop-blur-md">
                    <div className="p-6">
                      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-primary-light text-brand-primary transition-transform duration-300 group-hover:scale-110">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="text-base font-semibold text-fg-primary">
                        {t(`features.items.${feature.key}.title`)}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-fg-secondary">
                        {t(`features.items.${feature.key}.description`)}
                      </p>
                    </div>
                  </SpotlightCard>
                </div>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="border-y border-border-subtle bg-bg-surface/75 py-16 backdrop-blur-sm lg:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex max-w-2xl flex-col items-start">
              <Badge variant="primary" className="mb-3">
                {t("howItWorks.badge")}
              </Badge>
              <TextType
                key={`how-${locale}`}
                as="h2"
                startOnVisible
                className="!block min-h-[2.8em] w-full text-2xl font-bold leading-snug tracking-tight text-fg-primary sm:min-h-[1.6em] sm:text-3xl"
                text={howHeadings}
                typingSpeed={75}
                pauseDuration={1500}
                deletingSpeed={50}
                deleteMode="backspace"
                typeEffect="none"
                mistakes={0}
                cursorStyle="underscore"
                cursorGlide
                showCursor
                cursorColor="var(--color-primary)"
                prefixColor="currentColor"
                cursorBlinkDuration={0.5}
                cursorCharacter="_"
                prefix=""
              />
            </div>

            <div className="relative mt-10">
              <div
                aria-hidden="true"
                className="mb-5 hidden h-[2px] w-full overflow-hidden rounded-full bg-border-subtle lg:block"
              >
                <div
                  data-steps-beam
                  className="h-full origin-left bg-brand-primary will-change-transform"
                />
              </div>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {HOW_IT_WORKS_STEPS.map((item) => (
                  <div key={item.step} data-step-item className="h-full will-change-transform">
                    <div className="group flex h-full flex-col rounded-xl border border-border-subtle bg-bg-surface/90 p-6 text-fg-primary backdrop-blur-md transition-[transform,border-color,background-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-brand-primary/50 hover:bg-bg-surface hover:shadow-[var(--shadow-sm)]">
                      <div>
                        <span className="inline-flex items-center rounded-full border border-brand-secondary/30 bg-brand-secondary-light px-2.5 py-1 text-xs font-bold leading-none tracking-wider text-brand-secondary">
                          {t("howItWorks.stepPrefix", { step: item.step })}
                        </span>
                      </div>
                      <h3 className="mt-4 text-base font-semibold text-fg-primary">
                        {t(`howItWorks.steps.${item.key}.title`)}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-fg-secondary">
                        {t(`howItWorks.steps.${item.key}.description`)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Agent Workflow Explanation */}
        <section id="workflow" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <div data-workflow-card>
            <Card className="bg-bg-surface/90 p-6 backdrop-blur-md sm:p-8">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <div className="flex max-w-2xl flex-col items-start">
                  <Badge variant="secondary" className="mb-3">
                    {t("workflow.badge")}
                  </Badge>
                  <TextType
                    key={`workflow-${locale}`}
                    as="h2"
                    startOnVisible
                    className="!block min-h-[2.8em] w-full text-2xl font-bold leading-snug tracking-tight text-fg-primary sm:min-h-[1.6em]"
                    text={workflowHeadings}
                    typingSpeed={75}
                    pauseDuration={1500}
                    deletingSpeed={50}
                    deleteMode="backspace"
                    typeEffect="none"
                    mistakes={0}
                    cursorStyle="underscore"
                    cursorGlide
                    showCursor
                    cursorColor="var(--color-secondary)"
                    prefixColor="currentColor"
                    cursorBlinkDuration={0.5}
                    cursorCharacter="_"
                    prefix=""
                  />
                  <p className="mt-2 text-sm leading-relaxed text-fg-secondary">
                    {t("workflow.subtitle")}
                  </p>
                </div>
                <Button asChild className="group shrink-0">
                  <Link href="/research/new">
                    {t("workflow.cta")}
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>
                </Button>
              </div>

              <InteractiveWorkflowLoop />
            </Card>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-border-subtle bg-bg-surface/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-fg-secondary sm:flex-row sm:px-6">
            <BrandLogo />
            <div className="flex flex-wrap items-center gap-5 text-xs font-medium">
              <Link href="/dashboard" className="transition-colors hover:text-fg-primary">
                {tNav("dashboard")}
              </Link>
              <Link href="/research/new" className="transition-colors hover:text-fg-primary">
                {tNav("newResearch")}
              </Link>
              <Link href="/reports" className="transition-colors hover:text-fg-primary">
                {tNav("reports")}
              </Link>
              <Link href="/sources" className="transition-colors hover:text-fg-primary">
                {tNav("sources")}
              </Link>
              <Link href="/settings" className="transition-colors hover:text-fg-primary">
                {tNav("settings")}
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
