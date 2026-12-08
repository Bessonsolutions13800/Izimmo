import Image from "next/image";
import { Logo } from "@/components/site/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">{children}</main>
      </div>
      <div className="relative hidden lg:block">
        <Image src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1600&q=80" alt="" fill sizes="50vw" className="object-cover" />
        <p className="absolute bottom-10 left-10 right-10 font-[family-name:var(--font-display)] text-4xl leading-tight text-[var(--color-papier)] drop-shadow">Vendez mieux.<br />Achetez autrement.</p>
      </div>
    </div>
  );
}
