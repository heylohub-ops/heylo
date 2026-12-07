import { PageTitle, Panel } from "@/features/admin/components/admin-ui";
import { CategoryForm, CategoryToggleForm } from "@/features/admin/components/category-manager";
import { getAdminCategories } from "@/features/admin/queries";
import { cn } from "@/lib/utils";

export default async function AdminCategoriesPage() {
  const categories = await getAdminCategories();

  return (
    <>
      <PageTitle
        title="Categories"
        subtitle="Add, edit, reorder and activate the talent categories stored in Supabase."
      />

      <Panel title="Add category">
        <CategoryForm />
      </Panel>

      <Panel title={`All categories (${categories.length})`} className="mt-6">
        {categories.length === 0 ? (
          <p className="text-sm text-muted">No categories in the database yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {categories.map((cat) => (
              <li key={cat.id} className="py-4 first:pt-0 last:pb-0">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-fg">{cat.name}</span>
                    <span className="font-mono text-xs text-muted">/{cat.slug}</span>
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-xs font-medium",
                        cat.active
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "border-border bg-surface-2 text-muted",
                      )}
                    >
                      {cat.active ? "Active" : "Hidden"}
                    </span>
                    <span className="text-xs text-muted">Order: {cat.sortOrder}</span>
                  </div>
                  <CategoryToggleForm category={cat} />
                </div>

                <details className="rounded-lg border border-border bg-surface-2/40 p-3">
                  <summary className="cursor-pointer text-xs font-semibold text-brand">Edit category</summary>
                  <div className="mt-3">
                    <CategoryForm category={cat} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
