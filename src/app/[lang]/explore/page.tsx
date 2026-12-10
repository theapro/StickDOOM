import { redirect } from "next/navigation";
import { getI18n } from "@/i18n/server";

/** /explore opens the stickers catalog. Posters live at /explore/posters. */
export default async function ExplorePage() {
  const { href } = await getI18n();
  redirect(href("/explore/stickers"));
}
