export function normalizeSource(source: string, base: string): string {
  const root = `@/registry/bases/${base}`;
  return source
    .replaceAll(`${root}/hooks/`, "@/hooks/")
    .replaceAll(`${root}/lib/`, "@/lib/")
    .replaceAll(`${root}/components/`, "@/components/")
    .replaceAll(`${root}/ui-rtl/`, "@/components/ui/")
    .replaceAll(`${root}/`, "@/components/")
    .replaceAll("export default", "export");
}
