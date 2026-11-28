/**
 * Everything onboarding offers as a choice: company categories, the premade
 * interview, connectors and the rule library. Shared by server and client so the
 * answers the UI sends are exactly the ids the server maps to graph nodes,
 * agents and rules. Nothing here is free-form, so nothing is ambiguous.
 */

export type Category = {
  id: string;
  label: string;
  blurb: string;
  revenue: string[];
  costs: string[];
  pains: { id: string; label: string; agents: string[] }[];
  vendors: string[]; // example counterparties for the sample export
  physical: boolean; // ships goods, so freight matters
};

const COMMON_PAINS = [
  { id: "dup", label: "Duplicate or re-submitted vendor bills", agents: ["ap_matcher"] },
  { id: "itc", label: "GST input credit lost when suppliers file late", agents: ["tax_compliance"] },
  { id: "bank", label: "Bank statement doesn’t tie to the books", agents: ["bank_recon"] },
  { id: "overdue", label: "Customers pay late", agents: ["collections", "credit_controller"] },
  { id: "close", label: "Month-end close takes too long", agents: ["close_coordinator"] },
  { id: "cash", label: "We don’t see cash problems coming", agents: ["cash_forecaster"] },
];

export const CATEGORIES: Category[] = [
  {
    id: "saas", label: "SaaS / software", blurb: "Subscriptions or usage-based software", physical: false,
    revenue: ["Monthly or annual subscriptions", "Usage-based billing", "One-time licences + support", "Implementation services"],
    costs: ["Salaries", "Cloud hosting", "Software tools", "Marketing", "Contractors"],
    pains: [{ id: "seats", label: "Paying for unused seats and tools", agents: ["saas_spend"] }, { id: "cloud", label: "Cloud bill keeps growing", agents: ["cloud_cost"] }, { id: "renewals", label: "Renewal invoices miss plan changes", agents: ["subscription_billing"] }, { id: "deferred", label: "Deferred revenue is done in Excel", agents: ["rev_rec"] }, ...COMMON_PAINS],
    vendors: ["Amazon Web Services", "Google Cloud", "Atlassian", "HubSpot", "WeWork India", "Freshworks"],
  },
  {
    id: "agency", label: "Agency / services", blurb: "Marketing, design, IT services, consulting", physical: false,
    revenue: ["Monthly retainers", "Fixed-fee projects", "Hourly billing", "Media commissions"],
    costs: ["Salaries", "Freelancers and contractors", "Software tools", "Office rent", "Media buying"],
    pains: [{ id: "unbilled", label: "Hours worked but never billed", agents: ["project_billing"] }, { id: "freelancers", label: "Freelancer invoices don’t match timesheets", agents: ["contractor_payouts"] }, { id: "seats", label: "Paying for unused tools", agents: ["saas_spend"] }, { id: "forex", label: "Foreign client payments and FIRCs", agents: ["forex"] }, ...COMMON_PAINS],
    vendors: ["Upwork Freelancers", "Adobe Systems", "Google Ads", "WeWork India", "Canva", "Meta Platforms"],
  },
  {
    id: "ai_lab", label: "AI / deep tech", blurb: "Trains models, rents GPUs, sells API access", physical: false,
    revenue: ["API usage", "Enterprise licences", "Government / grant funded", "Research services"],
    costs: ["GPU compute", "Salaries", "Data labelling", "Cloud storage"],
    pains: [{ id: "gpu", label: "GPU bills don’t match what ran", agents: ["compute_auditor", "contract_analyst"] }, { id: "usage", label: "API usage not fully billed", agents: ["revenue_assurance"] }, { id: "grants", label: "Subsidies and grants to track", agents: ["grant_tracker"] }, ...COMMON_PAINS],
    vendors: ["Yotta Data Services", "E2E Networks", "Amazon Web Services", "Scale Labelling", "NVIDIA India"],
  },
  {
    id: "d2c", label: "D2C / e-commerce", blurb: "Sells online through its site and marketplaces", physical: true,
    revenue: ["Own website (Shopify etc.)", "Amazon / Flipkart", "Quick commerce", "Offline retail"],
    costs: ["Inventory and packaging", "Performance marketing", "Shipping and returns", "Marketplace fees"],
    pains: [{ id: "payouts", label: "Marketplace payouts don’t match orders", agents: ["marketplace_recon"] }, { id: "gateway", label: "Gateway settlements are hard to match", agents: ["gateway_recon"] }, { id: "refunds", label: "Refunds and RTO losses", agents: ["refunds"] }, { id: "freight", label: "Courier bills look inflated", agents: ["logistics_auditor"] }, { id: "stock", label: "Stock doesn’t match the books", agents: ["inventory"] }, ...COMMON_PAINS],
    vendors: ["Shiprocket", "Delhivery", "Pack Pro Industries", "Meta Platforms", "Amazon Seller Services"],
  },
  {
    id: "fmcg", label: "FMCG / consumer brand", blurb: "Sells through distributors and retailers", physical: true,
    revenue: ["Distributors and dealers", "Modern trade", "Exports", "E-commerce"],
    costs: ["Raw materials", "Packaging", "Freight", "Trade schemes and discounts"],
    pains: [{ id: "schemes", label: "Distributors over-claim on schemes", agents: ["trade_scheme"] }, { id: "freight", label: "Freight bills don’t match trips", agents: ["logistics_auditor"] }, { id: "stock", label: "Stock and returns don’t tie", agents: ["inventory"] }, ...COMMON_PAINS],
    vendors: ["Pack Pro Industries", "Shree Logistics", "Galaxy Chemicals", "Uflex Packaging", "Ambuja Agro"],
  },
  {
    id: "dairy_agri", label: "Dairy / agri", blurb: "Buys from farmers or societies, processes, sells", physical: true,
    revenue: ["Distributors", "Institutional buyers", "Own retail", "Exports"],
    costs: ["Raw milk / produce", "Packaging", "Cold-chain freight", "Plant operations"],
    pains: [{ id: "quality", label: "Society bills don’t match lab results", agents: ["procurement_auditor"] }, { id: "schemes", label: "Distributor scheme over-claims", agents: ["trade_scheme"] }, { id: "freight", label: "Cold-chain freight over-billed", agents: ["logistics_auditor"] }, { id: "grants", label: "Government subsidies to track", agents: ["grant_tracker"] }, ...COMMON_PAINS],
    vendors: ["Uflex Packaging", "Shree Reefer Logistics", "Tetra Pak India", "Gujarat Gas", "Anand Agro"],
  },
  {
    id: "manufacturing", label: "Manufacturing", blurb: "Makes products in its own plants", physical: true,
    revenue: ["B2B customers", "Dealers", "Exports", "Job work"],
    costs: ["Raw materials", "Power and fuel", "Labour", "Freight", "Machinery"],
    pains: [{ id: "3way", label: "Bills don’t match POs and receipts", agents: ["ap_matcher"] }, { id: "stock", label: "Inventory valuation is off", agents: ["inventory"] }, { id: "freight", label: "Freight over-billed", agents: ["logistics_auditor"] }, { id: "loans", label: "Loan covenants to watch", agents: ["covenant"] }, ...COMMON_PAINS],
    vendors: ["Tata Steel", "Galaxy Chemicals", "Shree Logistics", "Siemens India", "Pack Pro Industries"],
  },
  {
    id: "logistics", label: "Logistics / transport", blurb: "Moves goods for others", physical: true,
    revenue: ["Per-trip freight", "Contract logistics", "Warehousing"],
    costs: ["Fuel", "Market vehicles (hired trucks)", "Tolls", "Drivers", "Maintenance"],
    pains: [{ id: "hired", label: "Hired-truck bills don’t match trips", agents: ["logistics_auditor"] }, { id: "fuel", label: "Fuel spend leaks", agents: ["expense_auditor", "fraud_watch"] }, { id: "loans", label: "Vehicle loan EMIs", agents: ["covenant"] }, ...COMMON_PAINS],
    vendors: ["IndianOil", "FASTag (NHAI)", "Shree Fleet Owners", "Tata Motors Finance", "Bharat Tyres"],
  },
  {
    id: "fintech", label: "Fintech / NBFC", blurb: "Lends, processes payments or holds money", physical: false,
    revenue: ["Interest income", "Processing fees", "Interchange / MDR", "Subscriptions"],
    costs: ["Cost of funds", "Salaries", "Cloud and APIs", "Collections agencies"],
    pains: [{ id: "book", label: "Loan book and DPD tracking", agents: ["loan_monitor"] }, { id: "gateway", label: "Settlements don’t tie to the ledger", agents: ["gateway_recon"] }, { id: "fraud", label: "Fraud and odd payouts", agents: ["fraud_watch"] }, ...COMMON_PAINS],
    vendors: ["Amazon Web Services", "Karza Technologies", "Experian India", "Razorpay", "Collect Pro Agencies"],
  },
  {
    id: "healthcare", label: "Healthcare", blurb: "Hospitals, clinics, diagnostics", physical: false,
    revenue: ["Cash patients", "Insurance / TPA", "Government schemes", "Corporate tie-ups"],
    costs: ["Doctors and staff", "Medicines and consumables", "Equipment", "Rent"],
    pains: [{ id: "tpa", label: "TPA claims stuck or short-settled", agents: ["insurance_claims"] }, { id: "assets", label: "Equipment register is out of date", agents: ["fixed_assets"] }, ...COMMON_PAINS],
    vendors: ["Medline Pharma", "Siemens Healthineers", "Apollo Supplies", "Linde India", "Care Linen"],
  },
  {
    id: "retail", label: "Retail / restaurants", blurb: "Stores, outlets, cloud kitchens", physical: true,
    revenue: ["Walk-in sales", "Delivery apps", "Franchise fees", "Online orders"],
    costs: ["Inventory / ingredients", "Rent", "Staff", "Delivery app commissions"],
    pains: [{ id: "apps", label: "Delivery-app payouts don’t match orders", agents: ["marketplace_recon"] }, { id: "stock", label: "Wastage and shrinkage", agents: ["inventory"] }, { id: "upi", label: "UPI and card settlements", agents: ["gateway_recon"] }, ...COMMON_PAINS],
    vendors: ["Hyperpure", "Metro Cash & Carry", "Swiggy", "Zomato", "Pine Labs"],
  },
  {
    id: "edtech", label: "Education", blurb: "Schools, colleges, edtech", physical: false,
    revenue: ["Course fees", "Subscriptions", "Instalments / EMIs", "B2B licences"],
    costs: ["Faculty", "Marketing", "Content", "Cloud and tools"],
    pains: [{ id: "fees", label: "Fee payments hard to match to students", agents: ["fee_collection"] }, { id: "refunds", label: "Refund requests pile up", agents: ["refunds"] }, { id: "deferred", label: "Revenue recognised too early", agents: ["rev_rec"] }, ...COMMON_PAINS],
    vendors: ["Amazon Web Services", "Zoom Video", "Google Ads", "Content Studio LLP", "Razorpay"],
  },
  {
    id: "real_estate", label: "Real estate / construction", blurb: "Builds and sells or leases property", physical: true,
    revenue: ["Unit sales (milestone based)", "Leasing", "Contracts"],
    costs: ["Contractors", "Cement and steel", "Approvals", "Interest"],
    pains: [{ id: "milestones", label: "Contractor bills ahead of certified work", agents: ["milestone_billing"] }, { id: "rera", label: "RERA escrow and withdrawals", agents: ["statutory", "covenant"] }, { id: "3way", label: "Material bills vs site receipts", agents: ["ap_matcher"] }, ...COMMON_PAINS],
    vendors: ["UltraTech Cement", "JSW Steel", "L&T Construction", "Asian Paints", "Kajaria Ceramics"],
  },
];

export const category = (id?: string | null) => CATEGORIES.find((c) => c.id === id);

/* ------------------------------------------------------------------ interview */

export type Question = {
  id: string;
  level: "macro" | "micro";
  text: string;
  why: string; // shown under the question: what the answer will change
  kind: "single" | "multi";
  options: { id: string; label: string }[];
  other?: boolean; // allow one typed answer as well
};

export const SYSTEMS = ["Tally Prime", "Zoho Books", "QuickBooks", "SAP", "Oracle NetSuite", "Microsoft Dynamics", "Xero", "Excel / Google Sheets"];
export const BANKS = ["HDFC Bank", "ICICI Bank", "Axis Bank", "State Bank of India", "Kotak", "Yes Bank", "Foreign bank account"];
export const AMOUNTS = [10000, 25000, 50000, 100000, 500000, 2500000];

const opts = (xs: string[]) => xs.map((x) => ({ id: x, label: x }));
const inrLabel = (n: number) => (n >= 100000 ? `₹${n / 100000} lakh` : `₹${n.toLocaleString("en-IN")}`);

/**
 * The fixed interview for a category. `parties` are counterparties found in the
 * uploaded data, so the micro questions name real vendors and customers.
 */
export function interview(catId: string | undefined, parties: string[] = []): Question[] {
  const c = category(catId) ?? CATEGORIES[0];
  const qs: Question[] = [
    { id: "revenue", level: "macro", kind: "multi", text: "How does money come in?", why: "Decides which receivables agents you need.", options: opts(c.revenue), other: true },
    { id: "costs", level: "macro", kind: "multi", text: "Where does most of the money go?", why: "Puts your biggest cost lines on the map, so agents watch them first.", options: opts(c.costs), other: true },
    { id: "systems", level: "macro", kind: "multi", text: "Where are your books kept?", why: "These become sources the Data Steward keeps in sync.", options: opts(SYSTEMS), other: true },
    { id: "banks", level: "macro", kind: "multi", text: "Which banks do you use?", why: "The Bank Reconciler matches each one daily.", options: opts(BANKS) },
    { id: "pains", level: "macro", kind: "multi", text: "Where do you lose money or time today?", why: "Each pain hires the agent that fixes it.", options: c.pains.map((p) => ({ id: p.id, label: p.label })) },
    { id: "approver", level: "micro", kind: "single", text: "Who signs off on payments and disputes?", why: "Approvals go to this person; agents can never approve.", options: opts(["Founder / CEO", "CFO", "Finance controller", "Department head"]) },
    { id: "limit", level: "micro", kind: "single", text: "Above what amount must agents ask before acting?", why: "Becomes a rule: below it the team acts and logs, above it waits for you.", options: AMOUNTS.map((n) => ({ id: String(n), label: inrLabel(n) })).concat([{ id: "0", label: "Always ask me" }]) },
    { id: "materiality", level: "micro", kind: "single", text: "What difference is too small to chase?", why: "Becomes a rule: smaller differences are accepted and logged, not disputed.", options: [1000, 5000, 10000, 25000].map((n) => ({ id: String(n), label: `Under ${inrLabel(n)}` })).concat([{ id: "0", label: "Chase everything" }]) },
    { id: "gst", level: "micro", kind: "single", text: "What should happen when a supplier hasn’t filed GST for a bill?", why: "Tells the GST desk how to protect input credit.", options: opts(["Hold only the GST part", "Hold the whole payment", "Pay and follow up"]) },
  ];
  if (parties.length)
    qs.push({ id: "msme", level: "micro", kind: "multi", text: `I found these suppliers in your data. Which are MSME-registered?`, why: "MSME suppliers must be paid within 45 days, so agents never hold their whole bill.", options: opts(parties.slice(0, 8)).concat([{ id: "none", label: "None of them" }]) });
  qs.push({ id: "close", level: "micro", kind: "single", text: "How long does month-end close take?", why: "Sets the Close Coordinator’s checklist and deadlines.", options: opts(["Under 3 days", "3–7 days", "1–2 weeks", "More than 2 weeks"]) });
  return qs;
}

/* ------------------------------------------------------------------ connectors */

export type Connector = {
  id: string;
  name: string;
  group: "Accounting & ERP" | "Spreadsheets & files" | "Banking & payments" | "Commerce & CRM" | "Databases" | "Tax";
  mono: string; // monogram on the tile
  color: string;
  how: "sheet" | "db" | "export"; // sheet / db connect live; export loads that app's export
  exportHint: string; // where to find the export in that app
};

export const CONNECTORS: Connector[] = [
  { id: "gsheets", name: "Google Sheets", group: "Spreadsheets & files", mono: "GS", color: "#0F9D58", how: "sheet", exportHint: "Share → Anyone with the link can view, then paste the link." },
  { id: "excel", name: "Excel / OneDrive", group: "Spreadsheets & files", mono: "XL", color: "#1D6F42", how: "export", exportHint: "Upload the .xlsx or .csv file." },
  { id: "drive", name: "Google Drive folder", group: "Spreadsheets & files", mono: "GD", color: "#4285F4", how: "export", exportHint: "Download the folder as a zip of CSVs and PDFs, then upload." },
  { id: "tally", name: "Tally Prime", group: "Accounting & ERP", mono: "T", color: "#2D3A8C", how: "export", exportHint: "Gateway → Display → Day Book → Export (XML)." },
  { id: "zoho", name: "Zoho Books", group: "Accounting & ERP", mono: "Z", color: "#E42527", how: "export", exportHint: "Reports → Bills / Invoices → Export as CSV." },
  { id: "quickbooks", name: "QuickBooks", group: "Accounting & ERP", mono: "QB", color: "#2CA01C", how: "export", exportHint: "Reports → Transaction List → Export to Excel." },
  { id: "xero", name: "Xero", group: "Accounting & ERP", mono: "X", color: "#13B5EA", how: "export", exportHint: "Accounting → Reports → Account Transactions → Export." },
  { id: "sap", name: "SAP S/4HANA", group: "Accounting & ERP", mono: "SAP", color: "#0A6ED1", how: "db", exportHint: "Read-only replica connection string, or ME2N / MIRO exports." },
  { id: "netsuite", name: "Oracle NetSuite", group: "Accounting & ERP", mono: "NS", color: "#1B2E52", how: "export", exportHint: "Saved search → Export CSV." },
  { id: "dynamics", name: "Microsoft Dynamics 365", group: "Accounting & ERP", mono: "D", color: "#5C2D91", how: "export", exportHint: "Vendor transactions → Export to Excel." },
  { id: "bank", name: "Bank statements", group: "Banking & payments", mono: "₹", color: "#004C8F", how: "export", exportHint: "Net banking → Account statement → Download CSV/Excel." },
  { id: "razorpay", name: "Razorpay", group: "Banking & payments", mono: "R", color: "#0C2451", how: "export", exportHint: "Dashboard → Reports → Settlements → Download." },
  { id: "stripe", name: "Stripe", group: "Banking & payments", mono: "S", color: "#635BFF", how: "export", exportHint: "Reports → Balance → Download payouts CSV." },
  { id: "gst", name: "GST portal (GSTR-2B)", group: "Tax", mono: "GST", color: "#7A3E00", how: "export", exportHint: "Returns dashboard → GSTR-2B → Download Excel." },
  { id: "shopify", name: "Shopify", group: "Commerce & CRM", mono: "Sh", color: "#5E8E3E", how: "export", exportHint: "Orders → Export → CSV for Excel." },
  { id: "amazon", name: "Amazon Seller Central", group: "Commerce & CRM", mono: "a", color: "#FF9900", how: "export", exportHint: "Reports → Payments → Date range report." },
  { id: "salesforce", name: "Salesforce", group: "Commerce & CRM", mono: "SF", color: "#00A1E0", how: "export", exportHint: "Reports → Opportunities → Export." },
  { id: "hubspot", name: "HubSpot", group: "Commerce & CRM", mono: "H", color: "#FF7A59", how: "export", exportHint: "Deals → Export view." },
  { id: "postgres", name: "PostgreSQL", group: "Databases", mono: "PG", color: "#336791", how: "db", exportHint: "postgres://readonly_user:…@host:5432/db" },
  { id: "mysql", name: "MySQL", group: "Databases", mono: "My", color: "#00758F", how: "db", exportHint: "mysql://readonly_user:…@host:3306/db" },
];

/* ------------------------------------------------------------------ rule library */

export type RuleMode = "accept_below" | "auto_execute_below" | "grace_pct" | "always_ask" | "note";

export type RuleTemplate = {
  id: string;
  title: string;
  mode: RuleMode;
  kind: string; // case kind, or * for every case
  value?: number;
  bullets: string[];
  categories?: string[];
};

export const CASE_KINDS: { id: string; label: string }[] = [
  { id: "*", label: "Every case" },
  { id: "three_way", label: "Bills vs PO and receipt" },
  { id: "duplicate_invoice", label: "Duplicate bills" },
  { id: "itc_risk", label: "GST input credit" },
  { id: "freight", label: "Freight bills" },
  { id: "gpu_invoice", label: "GPU invoices" },
  { id: "api_billing", label: "Usage billing" },
  { id: "scheme_claim", label: "Scheme claims" },
  { id: "milk_bill", label: "Milk bills" },
];

export const RULE_MODES: { id: RuleMode; label: string; needs?: "amount" | "pct" }[] = [
  { id: "accept_below", label: "Accept differences under", needs: "amount" },
  { id: "auto_execute_below", label: "Act without asking up to", needs: "amount" },
  { id: "grace_pct", label: "Allow a grace of", needs: "pct" },
  { id: "always_ask", label: "Always ask me first" },
  { id: "note", label: "Follow this guidance" },
];

export const RULE_LIBRARY: RuleTemplate[] = [
  { id: "small-diff", title: "Don’t chase small differences", mode: "accept_below", kind: "*", value: 5000, bullets: ["Accept and log the difference", "Still flag the vendor if it repeats three months in a row"] },
  { id: "auto-small", title: "Act on small cases without asking", mode: "auto_execute_below", kind: "*", value: 25000, bullets: ["Send the letter and book the entry", "Tell me in the daily summary"] },
  { id: "dup-block", title: "Never pay a bill twice", mode: "always_ask", kind: "duplicate_invoice", bullets: ["Block the second payment", "Ask me before releasing it"] },
  { id: "grn-first", title: "No payment before goods are received", mode: "always_ask", kind: "three_way", bullets: ["Pay only what the GRN shows", "Short-pay the rest with a debit note"] },
  { id: "gst-hold", title: "Hold only the GST when a supplier hasn’t filed", mode: "note", kind: "itc_risk", bullets: ["Pay the taxable value on time", "Release GST once it shows in GSTR-2B"] },
  { id: "msme-45", title: "Pay MSME suppliers within 45 days", mode: "note", kind: "*", bullets: ["Never hold an MSME supplier’s whole bill", "Warn me 7 days before day 45"] },
  { id: "freight-5", title: "Freight: accept up to ₹2,000 per bill", mode: "accept_below", kind: "freight", value: 2000, bullets: ["GPS trips win over the transporter’s count"], categories: ["fmcg", "dairy_agri", "logistics", "manufacturing", "d2c", "retail"] },
  { id: "scheme-grace", title: "Scheme claims: 5% grace", mode: "grace_pct", kind: "scheme_claim", value: 5, bullets: ["DMS misses some van sales", "Above the grace, dispute the excess"], categories: ["fmcg", "dairy_agri"] },
  { id: "gpu-term", title: "GPU hours after shutdown are never billable", mode: "note", kind: "gpu_invoice", bullets: ["Trust our cluster lifecycle over the provider meter", "Idle hours before shutdown stay billable"], categories: ["ai_lab"] },
  { id: "usage-gw", title: "The usage meter decides what we bill", mode: "note", kind: "api_billing", bullets: ["Raise a supplementary invoice for unbilled usage", "Credit the customer for over-billing"], categories: ["ai_lab", "saas"] },
  { id: "big-ask", title: "Always ask above ₹5 lakh", mode: "always_ask", kind: "*", value: 500000, bullets: ["Whatever the other rules say"] },
];
