import "server-only";
import { looks, products, sections, settings } from "./seed";
export * from "./types";
// P3: swap these for Supabase queries; callers stay the same.
export async function getHome() { return { sections, products, looks, settings }; }
