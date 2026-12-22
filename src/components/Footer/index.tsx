"use client";

import { useContext, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AuthContext } from "@/auth";
import { T } from "@/i18n/T";
import { getClientScale } from "@/hooks/useLandingZoom";
import { landingContainerClassName } from "@/constants/layout";
import Keychain from "@/assets/images/footer/keychain.webp";
import TelegramIcon from "@/assets/icons/telegram_dark.svg";
import { StoreBadges } from "./StoreBadges";

const EMAIL = "double2easy@gmail.com";

const legalLinkClassName =
  "whitespace-nowrap transition-colors hover:text-brand-black";

const isStudentAppPath = (pathname: string) =>
  pathname.startsWith("/student-account") ||
  pathname === "/schedule" ||
  pathname.startsWith("/profile") ||
  pathname === "/m" ||
  pathname.startsWith("/m/");

export const Footer = () => {
  const pathname = usePathname();
  const { profile } = useContext(AuthContext);
  const footerRef = useRef<HTMLElement>(null);
  const pinMeasureRef = useRef<HTMLDivElement>(null);
  const [canPin, setCanPin] = useState(false);

  const showMarketingFooter =
    pathname === "/" || pathname === "/get-your-prize";
  const isStudentFooter =
    isStudentAppPath(pathname) &&
    (Boolean(profile?.isStudent) ||
      pathname === "/m" ||
      pathname.startsWith("/m/"));

  // The page slides up and uncovers the footer pinned to the bottom of the screen.
  // A footer taller than the screen would never show its top, so it is only pinned when it fits.
  useEffect(() => {
    if (!showMarketingFooter) return;
    const footer = footerRef.current;
    const pinMeasure = pinMeasureRef.current;
    if (!footer || !pinMeasure) return;
    const root = document.documentElement;
    const readPx = (name: string) => {
      const value = parseFloat(getComputedStyle(root).getPropertyValue(name));
      return Number.isFinite(value) ? value : 0;
    };
    let frame = 0;
    let lastCanPin: boolean | null = null;
    const apply = () => {
      frame = 0;
      const scale = getClientScale(footer);
      // `--site-chrome-h` is a calc() and does not parse to pixels.
      // Header and the app banner sit above the page sheet, so a footer that
      // fits the raw viewport can still poke out underneath them.
      const chrome = readPx("--site-header-h") + readPx("--app-install-banner-h");
      const nextCanPin =
        footer.getBoundingClientRect().height * scale <=
        window.innerHeight - chrome * scale;
      if (lastCanPin === nextCanPin) return;
      lastCanPin = nextCanPin;
      setCanPin(nextCanPin);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    apply();
    const observer = new ResizeObserver(schedule);
    // Observe inner content, not the footer whose sticky/relative class can
    // change after setCanPin. Pinning must not resize the observed node.
    observer.observe(pinMeasure);
    // Header root height includes the --site-header-h spacer; watch the bar.
    const headerBar = document.querySelector(".site-header-bar");
    if (headerBar) observer.observe(headerBar);
    const styleObserver = new MutationObserver(schedule);
    styleObserver.observe(root, {
      attributes: true,
      attributeFilter: ["style"],
    });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      styleObserver.disconnect();
      window.removeEventListener("resize", schedule);
    };
  }, [pathname, showMarketingFooter]);

  if (isStudentFooter) {
    return (
      <footer className="relative z-0 border-t border-brand-gray/60 bg-white">
        <div
          className={`${landingContainerClassName} flex flex-col items-center gap-4 py-6 md:flex-row md:items-center md:justify-between md:gap-6 lg:py-8`}
        >
          <StoreBadges />
          <div className="flex flex-col items-center gap-2 text-[11px] font-bold leading-[1.09] tracking-brand text-brand-grayFont md:items-end lg:flex-row lg:items-center lg:gap-5 lg:text-sm lg:leading-normal">
            <Link
              href="/privacy_policy"
              target="_blank"
              className={legalLinkClassName}
            >
              <T k="footer.privacyPolicy" />
            </Link>
            <Link
              href="/public_offer"
              target="_blank"
              className={legalLinkClassName}
            >
              <T k="footer.publicOffer" />
            </Link>
            <a
              href={`mailto:${EMAIL}`}
              className="text-sm text-brand-violet transition-opacity hover:opacity-80 lg:text-sm"
            >
              {EMAIL}
            </a>
          </div>
        </div>
      </footer>
    );
  }

  if (!showMarketingFooter) {
    return null;
  }

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <footer
      ref={footerRef}
      className={`${canPin ? "sticky bottom-0" : "relative"} z-0 -mt-10 lg:-mt-[60px]`}
    >
      <div
        ref={pinMeasureRef}
        className="relative overflow-hidden pt-10 lg:pt-[60px]"
        style={{
          background:
            "linear-gradient(180deg, #C9BBFF 0%, #F1EDFF 91.25%) bottom / 100% 722px no-repeat, #C9BBFF",
        }}
      >
        <div className="relative mx-auto flex max-w-[1440px] flex-col items-center gap-10 px-5 pb-[30px] pt-[260px] lg:px-[65px] lg:pt-[320px]">
          <Image
            src={Keychain}
            alt=""
            aria-hidden
            sizes="(min-width: 1024px) 506px, 346px"
            className="pointer-events-none absolute left-1/2 top-0 h-[294px] w-[346px] -translate-x-1/2 lg:ml-5 lg:h-[430px] lg:w-[506px]"
          />
          <div className="relative flex w-full max-w-[235px] flex-col items-center gap-5 text-center lg:max-w-[309px] lg:gap-[41px]">
            <T
              k="footer.community"
              as="p"
              className="whitespace-pre-line text-base font-bold leading-[1.09] tracking-brand text-brand-black lg:text-[22px] lg:leading-[1.2]"
            />
            <Link
              href="https://t.me/my2easy"
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-w-[125px] items-center justify-between gap-[15px] rounded-[14px] bg-brand-violet py-[7px] pl-3 pr-[7px] text-sm font-bold leading-none tracking-brand text-white transition-opacity hover:opacity-90 md:text-xs lg:w-[164px] lg:text-sm"
            >
              <T k="footer.communityButton" />
              <span className="flex size-8 items-center justify-center rounded-lg bg-white">
                <Image src={TelegramIcon} alt="" aria-hidden />
              </span>
            </Link>
          </div>
          <div className="relative flex w-full flex-col items-center gap-2.5 text-[11px] font-bold leading-[1.09] tracking-brand text-brand-grayFont md:grid md:grid-cols-3 md:items-end lg:items-center lg:text-sm lg:leading-normal">
            <div className="order-2 flex w-full flex-col items-center gap-4 md:order-none md:items-start">
              <StoreBadges />
              <div className="flex flex-col items-center gap-2.5 md:items-start md:gap-[5px] lg:flex-row lg:gap-5">
                <Link
                  href="/privacy_policy"
                  target="_blank"
                  className={legalLinkClassName}
                >
                  <T k="footer.privacyPolicy" />
                </Link>
                <Link
                  href="/public_offer"
                  target="_blank"
                  className={legalLinkClassName}
                >
                  <T k="footer.publicOffer" />
                </Link>
              </div>
            </div>
            <T
              k="footer.copyright"
              as="p"
              className="order-3 text-center md:order-none"
            />
            <div className="order-1 flex flex-col items-center gap-5 pb-[30px] md:order-none md:flex-row md:justify-end md:gap-2.5 md:pb-0 lg:gap-5">
              <a
                href={`mailto:${EMAIL}`}
                className="text-sm text-brand-violet transition-opacity hover:opacity-80 md:text-[11px] lg:text-sm"
              >
                {EMAIL}
              </a>
              <button
                type="button"
                onClick={scrollToTop}
                className="rounded-lg bg-white p-3 text-sm leading-[1.09] text-brand-black transition-colors hover:bg-brand-gray md:text-xs lg:text-sm lg:leading-normal"
              >
                <T k="footer.toTop" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
