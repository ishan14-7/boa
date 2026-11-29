// Regenerates src/lib/logos.ts from simple-icons (dev dependency, CC0).
// Run: node scripts/logos.mjs
import fs from "node:fs";
import * as si from "simple-icons";
const map = { gsheets: "siGooglesheets", drive: "siGoogledrive", zoho: "siZoho", quickbooks: "siQuickbooks", xero: "siXero", sap: "siSap", razorpay: "siRazorpay", stripe: "siStripe", shopify: "siShopify", hubspot: "siHubspot", postgres: "siPostgresql", mysql: "siMysql" };
const head = fs.readFileSync("src/lib/logos.ts", "utf8").split("export const")[0];
let out = `${head}export const LOGOS: Record<string, { path: string; hex: string; title: string }> = {\n`;
for (const [k, v] of Object.entries(map)) out += `  ${k}: { title: ${JSON.stringify(si[v].title)}, hex: "#${si[v].hex}", path: ${JSON.stringify(si[v].path)} },\n`;
fs.writeFileSync("src/lib/logos.ts", `${out}};\n`);
