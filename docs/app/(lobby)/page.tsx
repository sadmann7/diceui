import { JsonLd } from "@/components/json-ld";
import { Catalog } from "@/components/lobby/catalog";
import { Hero } from "@/components/lobby/hero";
import { Source } from "@/components/lobby/source";
import { getHomeJsonLd } from "@/lib/json-ld";

export default function IndexPage(_props: PageProps<"/">) {
  return (
    <>
      <JsonLd data={getHomeJsonLd()} />
      <Hero />
      <Catalog />
      <Source />
    </>
  );
}
