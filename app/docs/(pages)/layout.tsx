import { DocsSidebar } from "@/components/docs/docs-sidebar";

export default function DocPagesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="hidden border-r lg:block">
        <div className="sticky top-14 h-[calc(100dvh-3.5rem)] overflow-y-auto px-5 py-7">
          <DocsSidebar />
        </div>
      </aside>
      {children}
    </div>
  );
}
