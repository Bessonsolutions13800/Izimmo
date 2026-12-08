import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { PAGES } from "@/content/pages";

export const dynamicParams = false;
export function generateStaticParams() { return Object.keys(PAGES).map((page) => ({ page })); }

export async function generateMetadata({ params }: { params: Promise<{ page: string }> }): Promise<Metadata> {
  const c = PAGES[(await params).page];
  return c ? { title: c.title, description: c.description, alternates: { canonical: `/${(await params).page}` } } : {};
}

export default async function ContentRoute({ params }: { params: Promise<{ page: string }> }) {
  const c = PAGES[(await params).page];
  if (!c) notFound();
  return (
    <>
      <SiteHeader />
      <main className="wrap py-16">
        <div className="max-w-3xl">
          <h1 className="display-l">{c.title}</h1>
          <p className="lead mt-5">{c.lead}</p>
          {c.draftLegal && <p className="notice mt-6">Document provisoire, à faire valider par un juriste avant la mise en production.</p>}
        </div>
        <div className="mt-14 grid max-w-3xl gap-10">
          {c.sections.map((s) => (
            <section key={s.title}>
              <h2 className="text-2xl">{s.title}</h2>
              {s.body.map((p, i) => <p key={i} className="mt-3 text-[1.05rem]">{p}</p>)}
            </section>
          ))}
        </div>
        {c.cta && <div className="mt-12 flex flex-wrap gap-3">{c.cta.map(([href, label], i) => <Link key={href} href={href} className={`btn ${i === 0 ? "btn-primary" : "btn-ghost"}`}>{label}</Link>)}</div>}
      </main>
      <SiteFooter />
    </>
  );
}
