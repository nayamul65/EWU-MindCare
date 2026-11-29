"use client";

import * as React from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  CalendarPlus,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface SlideData {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  altText: string;
  buttonText: string;
  buttonUrl: string;
  secondaryButtonText?: string | null;
  secondaryButtonUrl?: string | null;
  displayOrder: number;
}

interface HeroSlideshowProps {
  slides: SlideData[];
  defaultBookHref: string;
}

const FALLBACK_SLIDES: SlideData[] = [
  {
    id: "fallback-1",
    title: "Support for Your Student Well-Being",
    description:
      "Confidential, compassionate psychological counseling designed around university life and personal growth.",
    imageUrl: "/images/slides/student-wellbeing.jpg",
    altText: "East West University students collaborating and smiling on campus in a calm setting",
    buttonText: "Book an Appointment",
    buttonUrl: "/student/book",
    secondaryButtonText: "Explore Services",
    secondaryButtonUrl: "/services",
    displayOrder: 1,
  },
  {
    id: "fallback-2",
    title: "Dedicated, Qualified Campus Counselors",
    description:
      "Connect one-on-one with professional mental health practitioners in a private, supportive environment.",
    imageUrl: "/images/slides/professional-counseling.jpg",
    altText: "Professional counselor in an empathetic, focused session in a private consultation room",
    buttonText: "Meet Our Counselors",
    buttonUrl: "/counselors",
    secondaryButtonText: "How It Works",
    secondaryButtonUrl: "#how-it-works",
    displayOrder: 2,
  },
  {
    id: "fallback-3",
    title: "A Welcoming Campus Community",
    description:
      "Navigating academic stress, transitions, and personal challenges with genuine care and understanding.",
    imageUrl: "/images/slides/university-community.jpg",
    altText: "University students walking together on university campus grounds",
    buttonText: "Book an Appointment",
    buttonUrl: "/student/book",
    secondaryButtonText: "Anonymous Support",
    secondaryButtonUrl: "/student/anonymous",
    displayOrder: 3,
  },
  {
    id: "fallback-4",
    title: "A Calm, Confidential Space for You",
    description:
      "Private in-person and secure online consultations adhering to strict university confidentiality standards.",
    imageUrl: "/images/slides/counseling-environment.jpg",
    altText: "Calm, welcoming consultation space with comfortable seating and natural daylight",
    buttonText: "Schedule a Session",
    buttonUrl: "/student/book",
    secondaryButtonText: "Review Privacy Model",
    secondaryButtonUrl: "/privacy",
    displayOrder: 4,
  },
];

export function HeroSlideshow({ slides, defaultBookHref }: HeroSlideshowProps) {
  const activeSlides = slides && slides.length > 0 ? slides : FALLBACK_SLIDES;
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [isPaused, setIsPaused] = React.useState(false);
  const [isHovered, setIsHovered] = React.useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(false);

  // Check user system preference for reduced motion
  React.useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);

    const listener = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    mediaQuery.addEventListener("change", listener);
    return () => mediaQuery.removeEventListener("change", listener);
  }, []);

  // Automatic slideshow transition every 5.5 seconds (paused on hover, user pause, or reduced motion)
  React.useEffect(() => {
    if (activeSlides.length <= 1 || isPaused || isHovered || prefersReducedMotion) {
      return;
    }

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeSlides.length);
    }, 5500);

    return () => clearInterval(timer);
  }, [activeSlides.length, isPaused, isHovered, prefersReducedMotion]);

  const goToNext = React.useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % activeSlides.length);
  }, [activeSlides.length]);

  const goToPrev = React.useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + activeSlides.length) % activeSlides.length);
  }, [activeSlides.length]);

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
  };

  const currentSlide = activeSlides[currentIndex] || activeSlides[0];

  // Resolve button links (replace default booking with login redirect if unauthenticated)
  const resolveButtonUrl = (url: string) => {
    if (url === "/student/book") {
      return defaultBookHref;
    }
    return url;
  };

  return (
    <section
      className="relative overflow-hidden bg-[#173D78]"
      aria-roledescription="carousel"
      aria-label="EWU MindCare Campus Psychological Support Highlights"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsHovered(true)}
      onBlur={() => setIsHovered(false)}
    >
      {/* Visual Image Slides */}
      <div className="relative h-[480px] w-full sm:h-[540px] lg:h-[580px]">
        {activeSlides.map((slide, index) => {
          const isActive = index === currentIndex;
          return (
            <div
              key={slide.id}
              className={cn(
                "absolute inset-0 transition-opacity ease-in-out",
                prefersReducedMotion ? "duration-0" : "duration-700",
                isActive ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
              )}
              aria-hidden={!isActive}
            >
              {/* High-quality photography */}
              <img
                src={slide.imageUrl}
                alt={slide.altText}
                className="h-full w-full object-cover object-center"
                loading={index === 0 ? "eager" : "lazy"}
              />

              {/* Dark institutional gradient overlay to guarantee text contrast */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#173D78]/95 via-[#173D78]/80 to-[#173D78]/25 md:via-[#173D78]/70 md:to-transparent" />
            </div>
          );
        })}

        {/* Content Overlay */}
        <div className="relative z-20 flex h-full items-center">
          <div className="mc-container w-full">
            <div className="max-w-2xl space-y-5 py-8 text-white sm:space-y-6">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 rounded-[8px] border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#E8F0FC] backdrop-blur-sm">
                <ShieldCheck className="h-4 w-4 text-[#E8F0FC]" />
                <span>East West University Psychological Support Service</span>
              </div>

              {/* Short Headline */}
              <h1 className="font-heading text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[2.75rem] lg:leading-[1.15]">
                {currentSlide.title}
              </h1>

              {/* Short Supporting Sentence */}
              <p className="text-base leading-relaxed text-[#E8F0FC]/95 sm:text-lg">
                {currentSlide.description}
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={resolveButtonUrl(currentSlide.buttonUrl)}
                  className="inline-flex items-center gap-2 rounded-[10px] bg-white px-5 py-3 text-sm font-semibold text-[#173D78] shadow-sm transition-colors hover:bg-[#E8F0FC]"
                >
                  <CalendarPlus className="h-4 w-4 text-[#173D78]" />
                  {currentSlide.buttonText}
                </Link>

                {currentSlide.secondaryButtonText && currentSlide.secondaryButtonUrl && (
                  <Link
                    href={currentSlide.secondaryButtonUrl}
                    className="inline-flex items-center gap-2 rounded-[10px] border border-white/40 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                  >
                    {currentSlide.secondaryButtonText}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Previous / Next Controls */}
        {activeSlides.length > 1 && (
          <>
            <button
              type="button"
              onClick={goToPrev}
              aria-label="Previous slide"
              className="absolute left-3 top-1/2 z-30 -translate-y-1/2 rounded-full border border-white/20 bg-black/30 p-2.5 text-white backdrop-blur-sm transition-colors hover:bg-black/50 focus:outline-none focus:ring-2 focus:ring-white sm:left-6"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goToNext}
              aria-label="Next slide"
              className="absolute right-3 top-1/2 z-30 -translate-y-1/2 rounded-full border border-white/20 bg-black/30 p-2.5 text-white backdrop-blur-sm transition-colors hover:bg-black/50 focus:outline-none focus:ring-2 focus:ring-white sm:right-6"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        {/* Bottom Pagination Indicators & Pause Control */}
        {activeSlides.length > 1 && (
          <div className="absolute bottom-5 left-0 right-0 z-30 flex items-center justify-center gap-3">
            <div className="flex items-center gap-2 rounded-full border border-white/20 bg-black/40 px-3.5 py-1.5 backdrop-blur-md">
              {activeSlides.map((slide, index) => {
                const isActive = index === currentIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => goToSlide(index)}
                    aria-label={`Go to slide ${index + 1}: ${slide.title}`}
                    aria-current={isActive ? "true" : "false"}
                    className={cn(
                      "h-2 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-white",
                      isActive ? "w-7 bg-white" : "w-2 bg-white/50 hover:bg-white/80"
                    )}
                  />
                );
              })}

              <div className="mx-1 h-3 w-[1px] bg-white/30" />

              {/* Pause / Resume Button */}
              <button
                type="button"
                onClick={() => setIsPaused((prev) => !prev)}
                aria-label={isPaused ? "Play slideshow" : "Pause slideshow"}
                className="text-white/80 hover:text-white focus:outline-none"
              >
                {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
