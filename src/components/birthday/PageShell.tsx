import type { ReactNode } from "react";

type PageShellProps = {
  children: ReactNode;
};

export function PageShell({ children }: PageShellProps) {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-gradient-to-b from-suomi via-[#002a66] to-[#001a44] text-snow">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 20%, #d4af37 0, transparent 40%), radial-gradient(circle at 80% 0%, #f8fafc 0, transparent 35%)",
        }}
      />
      <main className="relative z-10 mx-auto flex max-w-5xl flex-col gap-14 px-4 pb-24 pt-16 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
