import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Inbox, Mail, ShieldCheck } from "@/components/icons";
import { getServerTranslator } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/cookies";
import { getEnv } from "@/lib/cloudflare";
import { getLandingPath } from "@/lib/apps/landing";
import { LanguageSelector } from "@/components/language-selector";
import { getHomeBranding } from "./home-server-utils";
import { HomeAuthProvider } from "./home-auth";
import { HomeHeaderActions } from "./home-header-actions";
import { HomeHeroActions } from "./home-hero-actions";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const branding = await getHomeBranding();
  return {
    title: `${branding.appName} — Secure Webmail & File Portal`,
    icons: { icon: branding.hasCustomIcon ? "/api/branding/icon" : "/icon-96.png" },
  };
}

export default async function HomePage() {
  const [branding, t, sessionUser] = await Promise.all([
    getHomeBranding(),
    getServerTranslator(),
    getCurrentUser(getEnv()).catch(() => null),
  ]);

  if (sessionUser && !sessionUser.disabled) redirect(await getLandingPath(getEnv(), sessionUser));

  const initialUser = sessionUser
    ? {
        id: sessionUser.id,
        email: sessionUser.email,
        name: sessionUser.name,
        role: sessionUser.role,
        hasAvatar: !!sessionUser.avatarKey,
        calendarEnabled: sessionUser.calendarEnabled,
        driveEnabled: sessionUser.driveEnabled,
      }
    : null;

  return (
    <HomeAuthProvider initialUser={initialUser}>
      <div className="safe-area min-h-dvh bg-[#f6f8fc] text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
        <header className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-3"
            aria-label={t("home.homeLabel", { app: branding.appName })}
          >
            <img
              src={branding.hasCustomIcon ? "/api/branding/icon" : "/icon-96.png"}
              height={32}
              width={32}
              alt={branding.appName}
              className="rounded-lg"
            />
            <span className="text-base font-semibold tracking-tight text-[#0F294A] dark:text-white">
              {branding.appName}
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <LanguageSelector variant="text" />
            </div>
            <HomeHeaderActions />
          </div>
        </header>

        <main>
          <section className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 pb-16 pt-10 sm:px-6 md:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
            <div className="flex max-w-2xl flex-col justify-center">
              <div className="mb-6 flex w-fit items-center gap-2 rounded-full bg-blue-50 px-3.5 py-1.5 text-sm font-medium text-[#0F294A] dark:bg-blue-950/70 dark:text-blue-200">
                <ShieldCheck className="h-4 w-4 text-[#1D70B8] dark:text-blue-400" />
                Unitek Consulting Inc. • Managed Cloud Email
              </div>
              <h1 className="max-w-[14ch] text-4xl font-semibold leading-[1.05] tracking-tight text-neutral-950 dark:text-white sm:text-5xl lg:text-6xl">
                Secure webmail &amp; client file portal.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-neutral-600 dark:text-neutral-300">
                Sign in to access your Unitek mailbox, calendar, and encrypted file transfers from anywhere.
              </p>
              <HomeHeroActions />
            </div>

            <div className="flex flex-col justify-center">
              <div className="rounded-[2rem] border border-neutral-200/80 bg-white p-8 shadow-[0_24px_70px_-45px_rgba(15,41,74,0.45)] dark:border-neutral-800 dark:bg-neutral-900 dark:shadow-none">
                <h2 className="text-lg font-semibold text-[#0F294A] dark:text-white">
                  Portal Security &amp; Infrastructure
                </h2>
                <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                  Hosted on dedicated Cloudflare edge infrastructure for Unitek Consulting Inc.
                </p>

                <div className="mt-6 space-y-5">
                  <div className="flex items-start gap-3.5">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1D70B8] dark:bg-blue-950/70 dark:text-blue-400">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        Authenticated Mail Routing
                      </p>
                      <p className="text-sm text-neutral-600 dark:text-neutral-400">
                        Protected with SPF, DKIM, DMARC enforcement, and real-time threat filtering.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1D70B8] dark:bg-blue-950/70 dark:text-blue-400">
                      <Inbox className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        Private File &amp; Drive Sharing
                      </p>
                      <p className="text-sm text-neutral-600 dark:text-neutral-400">
                        Direct, ad-free file delivery for project deliverables and support documentation.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1D70B8] dark:bg-blue-950/70 dark:text-blue-400">
                      <Mail className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        Need an Account or Support?
                      </p>
                      <p className="text-sm text-neutral-600 dark:text-neutral-400">
                        Contact your Unitek administrator or email{" "}
                        <span className="font-medium text-neutral-900 dark:text-neutral-200">
                          support@unitek.ca
                        </span>
                        .
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>
    </HomeAuthProvider>
  );
}
