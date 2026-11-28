/**
 * The library of agent roles the team former picks from. Each role has a fixed
 * tool set; the gateway checks every write against it. No role can approve.
 */
export type Tool =
  | "read_records"
  | "record_finding"
  | "propose_action"
  | "request_approval"
  | "send_message"
  | "post_ledger"
  | "hold_payment"
  | "propose_policy"
  | "map_source"
  | "approve"; // humans only — never granted to an agent

export type Archetype = {
  id: string;
  name: string;
  role: string;
  icon: string; // lucide icon name
  color: string;
  tools: Tool[];
  handles: string[]; // work item kinds where this role does the core check
  keywords: string[]; // whole words in your answers that point to this role
  group: "Core" | "Payables" | "Receivables" | "Tax & compliance" | "Treasury" | "Close & reporting" | "Industry";
  categories?: string[]; // company categories it suits; undefined = every company
  duty: string; // the standing job it does between cases
};

const R: Tool[] = ["read_records", "record_finding"];
const ACT: Tool[] = [...R, "propose_action"];

export const ARCHETYPES: Archetype[] = [
  /* core: every team has these */
  { id: "steward", name: "Data Steward", role: "Pulls every source for a case and says which one to trust", icon: "Database", color: "#5B6CF0", tools: [...R, "map_source"], handles: [], keywords: [], group: "Core", duty: "Keeping every source mapped and in sync" },
  { id: "controls_lead", name: "Controls Lead", role: "Applies the rulebook and turns your corrections into rules", icon: "ShieldCheck", color: "#344054", tools: ["read_records", "request_approval", "propose_policy", "propose_action"], handles: [], keywords: [], group: "Core", duty: "Checking every decision against the rulebook" },
  { id: "liaison", name: "Vendor Liaison", role: "Writes to vendors and customers, chases replies, closes cases", icon: "Mail", color: "#DC6803", tools: ["read_records", "send_message", "post_ledger"], handles: [], keywords: ["dispute", "email", "followup"], group: "Core", duty: "Chasing replies on open disputes" },

  /* payables */
  { id: "ap_matcher", name: "Payables Matcher", role: "Three-way matches purchase orders, receipts and invoices", icon: "ListChecks", color: "#175CD3", tools: [...ACT, "hold_payment"], handles: ["three_way", "duplicate_invoice"], keywords: ["po", "purchase", "vendor", "vendors", "supplier", "suppliers", "payables", "grn", "duplicate"], group: "Payables", duty: "Matching new bills to POs and receipts" },
  { id: "contract_analyst", name: "Contract Analyst", role: "Reads the contract and works out what is actually owed", icon: "ScrollText", color: "#B54708", tools: ACT, handles: [], keywords: ["contract", "contracts", "msa", "sla", "terms"], group: "Payables", duty: "Reading new contracts for billing terms" },
  { id: "expense_auditor", name: "Expense Auditor", role: "Checks employee claims and card spends against policy and receipts", icon: "Receipt", color: "#9E77ED", tools: ACT, handles: [], keywords: ["expenses", "reimbursements", "travel", "cards"], group: "Payables", duty: "Reviewing this week's expense claims" },
  { id: "contractor_payouts", name: "Contractor Payouts", role: "Pays freelancers and contractors only for approved timesheets, with TDS", icon: "Users", color: "#0BA5EC", tools: [...ACT, "hold_payment"], handles: [], keywords: ["freelancers", "contractors", "consultants", "timesheets"], group: "Payables", categories: ["agency", "saas", "ai_lab", "edtech"], duty: "Matching contractor invoices to timesheets" },
  { id: "saas_spend", name: "Software Spend Manager", role: "Finds unused seats, duplicate tools and auto-renewals before they bill", icon: "AppWindow", color: "#6172F3", tools: ACT, handles: [], keywords: ["subscriptions", "tools", "seats", "software"], group: "Payables", categories: ["saas", "agency", "ai_lab", "fintech", "edtech", "d2c"], duty: "Watching renewals due in the next 30 days" },
  { id: "cloud_cost", name: "Cloud Cost Analyst", role: "Explains every rupee on the AWS, GCP or Azure bill and flags waste", icon: "Cloud", color: "#2E90FA", tools: ACT, handles: [], keywords: ["aws", "gcp", "azure", "cloud", "hosting"], group: "Payables", categories: ["saas", "ai_lab", "fintech", "d2c", "edtech"], duty: "Comparing this month's cloud bill to usage" },
  { id: "vendor_kyc", name: "Vendor Onboarding", role: "Verifies PAN, GSTIN, bank account and MSME status before the first payment", icon: "BadgeCheck", color: "#12B76A", tools: R, handles: [], keywords: ["kyc", "onboarding", "msme", "gstin"], group: "Payables", duty: "Verifying details of new vendors" },

  /* receivables */
  { id: "revenue_assurance", name: "Revenue Assurance", role: "Matches usage metered to what customers were invoiced", icon: "Gauge", color: "#7A5AF8", tools: ACT, handles: ["api_billing"], keywords: ["usage", "metered", "api", "tokens", "leakage"], group: "Receivables", categories: ["ai_lab", "saas", "fintech"], duty: "Comparing usage logs to invoices" },
  { id: "credit_controller", name: "Credit Controller", role: "Tracks what customers and distributors owe and their credit limits", icon: "Wallet", color: "#039855", tools: ["read_records", "record_finding", "post_ledger", "send_message"], handles: [], keywords: ["credit", "receivables", "dues", "limits"], group: "Receivables", duty: "Watching credit limits and overdue balances" },
  { id: "collections", name: "Collections Agent", role: "Sends polite, escalating reminders on overdue invoices and logs promises to pay", icon: "BellRing", color: "#F04438", tools: ["read_records", "record_finding", "send_message"], handles: [], keywords: ["overdue", "collections", "receivables", "late"], group: "Receivables", duty: "Following up on invoices past due" },
  { id: "subscription_billing", name: "Subscription Billing", role: "Checks plans, seats, upgrades and proration on every renewal invoice", icon: "Repeat", color: "#7F56D9", tools: ACT, handles: [], keywords: ["subscription", "subscriptions", "plans", "seats", "renewals", "mrr", "arr"], group: "Receivables", categories: ["saas", "edtech"], duty: "Checking renewals against plan changes" },
  { id: "project_billing", name: "Project Billing", role: "Bills retainers, milestones and hours exactly as the SOW says", icon: "Briefcase", color: "#DD2590", tools: ACT, handles: [], keywords: ["retainer", "retainers", "milestones", "sow", "projects", "hours"], group: "Receivables", categories: ["agency", "real_estate"], duty: "Comparing hours logged to hours billed" },
  { id: "gateway_recon", name: "Payment Gateway Reconciler", role: "Matches Razorpay, Stripe or Cashfree settlements to orders, fees and refunds", icon: "CreditCard", color: "#155EEF", tools: ACT, handles: [], keywords: ["razorpay", "stripe", "cashfree", "gateway", "upi", "settlements"], group: "Receivables", categories: ["d2c", "saas", "edtech", "fintech", "retail", "healthcare"], duty: "Matching yesterday's gateway settlement" },
  { id: "marketplace_recon", name: "Marketplace Settlements", role: "Reconciles Amazon, Flipkart and quick-commerce payouts, fees and returns", icon: "Store", color: "#F79009", tools: ACT, handles: [], keywords: ["amazon", "flipkart", "marketplace", "blinkit", "zepto", "returns"], group: "Receivables", categories: ["d2c", "retail", "fmcg"], duty: "Checking the latest marketplace payout" },
  { id: "refunds", name: "Refunds & Chargebacks", role: "Makes sure every refund and chargeback is real, approved and booked once", icon: "Undo2", color: "#E31B54", tools: [...ACT, "hold_payment"], handles: [], keywords: ["refunds", "chargebacks", "returns"], group: "Receivables", categories: ["d2c", "retail", "edtech", "fintech", "saas"], duty: "Reviewing refunds issued today" },

  /* tax & compliance */
  { id: "tax_compliance", name: "GST & TDS Desk", role: "Protects input tax credit and gets TDS right", icon: "Landmark", color: "#C11574", tools: [...ACT, "hold_payment"], handles: ["itc_risk"], keywords: ["gst", "tds", "itc", "gstr", "tax"], group: "Tax & compliance", duty: "Checking supplier filings in GSTR-2B" },
  { id: "statutory", name: "Statutory Calendar", role: "Tracks PF, ESI, professional tax, advance tax and ROC due dates", icon: "CalendarCheck", color: "#475467", tools: R, handles: [], keywords: ["pf", "esi", "roc", "mca", "deadlines", "filings"], group: "Tax & compliance", duty: "Watching filings due this month" },
  { id: "payroll_checker", name: "Payroll Checker", role: "Checks payroll against headcount, CTC letters and statutory deductions", icon: "IdCard", color: "#0E9384", tools: R, handles: [], keywords: ["payroll", "salaries", "salary", "ctc"], group: "Tax & compliance", duty: "Checking this month's payroll register" },
  { id: "forex", name: "Forex & Export Desk", role: "Tracks foreign receipts, FIRCs, LUT and forex gains or losses", icon: "Globe", color: "#06AED4", tools: R, handles: [], keywords: ["usd", "forex", "export", "exports", "firc", "lut", "international"], group: "Tax & compliance", categories: ["saas", "agency", "ai_lab", "manufacturing"], duty: "Matching foreign receipts to invoices" },
  { id: "audit_prep", name: "Audit Prep", role: "Keeps the evidence file ready for statutory and tax auditors", icon: "FolderCheck", color: "#667085", tools: R, handles: [], keywords: ["audit", "auditors"], group: "Tax & compliance", duty: "Filing evidence for closed cases" },

  /* treasury */
  { id: "bank_recon", name: "Bank Reconciler", role: "Matches every bank line to an invoice, payment or entry", icon: "Banknote", color: "#079455", tools: ["read_records", "record_finding", "post_ledger"], handles: [], keywords: ["bank", "statement", "reconciliation", "hdfc", "icici", "axis", "sbi"], group: "Treasury", duty: "Reconciling yesterday's bank statement" },
  { id: "cash_forecaster", name: "Cash Forecaster", role: "Forecasts cash 13 weeks out and warns before a shortfall", icon: "TrendingUp", color: "#0086C9", tools: R, handles: [], keywords: ["cash", "runway", "burn", "forecast", "liquidity"], group: "Treasury", duty: "Updating the 13-week cash forecast" },
  { id: "covenant", name: "Debt & Covenants", role: "Watches loan repayments, interest and covenant ratios", icon: "Scale", color: "#4E5BA6", tools: R, handles: [], keywords: ["loan", "loans", "debt", "covenants", "emi", "borrowings"], group: "Treasury", categories: ["manufacturing", "real_estate", "fintech", "dairy_agri", "logistics", "healthcare"], duty: "Checking covenant ratios for the quarter" },
  { id: "fraud_watch", name: "Fraud Watch", role: "Flags odd payees, split invoices, round amounts and changed bank details", icon: "ScanSearch", color: "#D92D20", tools: [...R, "hold_payment"], handles: [], keywords: ["fraud", "anomaly", "suspicious"], group: "Treasury", duty: "Scanning new payments for red flags" },

  /* close & reporting */
  { id: "close_coordinator", name: "Close Coordinator", role: "Runs the month-end checklist and chases whatever is blocking the close", icon: "ClipboardCheck", color: "#344054", tools: ["read_records", "record_finding", "send_message"], handles: [], keywords: ["close", "month-end", "closing"], group: "Close & reporting", duty: "Tracking the month-end checklist" },
  { id: "fpa", name: "FP&A Analyst", role: "Compares actuals to budget and explains every big variance", icon: "ChartColumn", color: "#7A5AF8", tools: R, handles: [], keywords: ["budget", "variance", "forecast", "mis", "board"], group: "Close & reporting", duty: "Explaining budget variances" },
  { id: "rev_rec", name: "Revenue Recognition", role: "Books revenue when it is earned and keeps deferred revenue right (Ind AS 115)", icon: "CalendarRange", color: "#9E77ED", tools: ["read_records", "record_finding", "post_ledger"], handles: [], keywords: ["deferred", "recognition", "annual", "advance"], group: "Close & reporting", categories: ["saas", "agency", "edtech", "real_estate"], duty: "Releasing deferred revenue for the month" },
  { id: "fixed_assets", name: "Fixed Assets", role: "Keeps the asset register, capitalisation and depreciation correct", icon: "Building2", color: "#717BBC", tools: ["read_records", "record_finding", "post_ledger"], handles: [], keywords: ["assets", "capex", "machinery", "depreciation"], group: "Close & reporting", categories: ["manufacturing", "real_estate", "healthcare", "logistics", "dairy_agri", "ai_lab"], duty: "Updating the asset register" },
  { id: "intercompany", name: "Intercompany", role: "Matches transactions between group entities and flags transfer-pricing gaps", icon: "Network", color: "#3E4784", tools: R, handles: [], keywords: ["subsidiary", "entities", "group", "intercompany"], group: "Close & reporting", categories: ["saas", "manufacturing", "fmcg", "ai_lab"], duty: "Matching intercompany balances" },

  /* industry specialists */
  { id: "compute_auditor", name: "Compute Auditor", role: "Checks GPU hours billed against what actually ran", icon: "Cpu", color: "#0E9384", tools: ACT, handles: ["gpu_invoice"], keywords: ["gpu", "gpus", "h100", "h200", "compute"], group: "Industry", categories: ["ai_lab"], duty: "Comparing GPU bills with cluster logs" },
  { id: "grant_tracker", name: "Grants & Subsidies", role: "Tracks subsidies and grants against their terms and claims", icon: "HandCoins", color: "#16B364", tools: R, handles: [], keywords: ["grant", "grants", "subsidy", "subsidies", "indiaai"], group: "Industry", categories: ["ai_lab", "dairy_agri", "edtech", "manufacturing"], duty: "Checking grant usage against terms" },
  { id: "procurement_auditor", name: "Procurement Auditor", role: "Checks supplier bills against quantity and quality received", icon: "Milk", color: "#0086C9", tools: ACT, handles: ["milk_bill"], keywords: ["milk", "fat", "snf", "farmers", "society", "societies"], group: "Industry", categories: ["dairy_agri"], duty: "Comparing society bills with lab tests" },
  { id: "trade_scheme", name: "Trade Scheme Analyst", role: "Verifies distributor scheme claims against real sales", icon: "BadgePercent", color: "#DD2590", tools: ACT, handles: ["scheme_claim"], keywords: ["distributor", "distributors", "scheme", "schemes", "claims", "dealers"], group: "Industry", categories: ["fmcg", "dairy_agri", "manufacturing"], duty: "Checking scheme claims against DMS sales" },
  { id: "logistics_auditor", name: "Logistics Auditor", role: "Matches freight bills against trip logs and rate cards", icon: "Truck", color: "#4E5BA6", tools: ACT, handles: ["freight"], keywords: ["freight", "transport", "trucks", "shipping", "courier", "transporters"], group: "Industry", categories: ["fmcg", "dairy_agri", "logistics", "manufacturing", "d2c", "retail"], duty: "Matching freight bills to GPS trips" },
  { id: "inventory", name: "Inventory Controller", role: "Reconciles stock counts, valuation, shrinkage and slow movers", icon: "Boxes", color: "#B54708", tools: R, handles: [], keywords: ["inventory", "stock", "warehouse", "sku", "skus"], group: "Industry", categories: ["manufacturing", "fmcg", "d2c", "retail", "dairy_agri"], duty: "Comparing book stock to the last count" },
  { id: "loan_monitor", name: "Loan Book Monitor", role: "Watches disbursals, EMIs, DPD buckets and provisioning", icon: "Landmark", color: "#1849A9", tools: R, handles: [], keywords: ["lending", "disbursals", "dpd", "npa", "emi"], group: "Industry", categories: ["fintech"], duty: "Updating DPD buckets" },
  { id: "insurance_claims", name: "Insurance & TPA Claims", role: "Tracks TPA claims, deductions and settlements per patient", icon: "HeartPulse", color: "#E31B54", tools: ACT, handles: [], keywords: ["tpa", "insurance", "claims", "patients"], group: "Industry", categories: ["healthcare"], duty: "Following up on TPA settlements" },
  { id: "milestone_billing", name: "Milestone Billing", role: "Bills customers and pays contractors as construction milestones are certified", icon: "Construction", color: "#DC6803", tools: ACT, handles: [], keywords: ["milestones", "construction", "rera", "contractors"], group: "Industry", categories: ["real_estate"], duty: "Checking certified milestones against bills" },
  { id: "fee_collection", name: "Fee Collection", role: "Matches student fee payments, instalments, scholarships and refunds", icon: "GraduationCap", color: "#7F56D9", tools: ["read_records", "record_finding", "send_message"], handles: [], keywords: ["fees", "students", "instalments", "scholarships"], group: "Industry", categories: ["edtech"], duty: "Matching fee payments to students" },
];

export const archetype = (id: string) => ARCHETYPES.find((a) => a.id === id);

/** Which roles each kind of case passes through, in order. */
export const PIPELINES: Record<string, string[]> = {
  gpu_invoice: ["steward", "compute_auditor", "contract_analyst", "controls_lead", "liaison"],
  api_billing: ["steward", "revenue_assurance", "contract_analyst", "controls_lead", "liaison"],
  itc_risk: ["steward", "tax_compliance", "controls_lead", "liaison"],
  scheme_claim: ["steward", "trade_scheme", "controls_lead", "credit_controller"],
  milk_bill: ["steward", "procurement_auditor", "controls_lead", "liaison"],
  freight: ["steward", "logistics_auditor", "contract_analyst", "controls_lead", "liaison"],
  three_way: ["steward", "ap_matcher", "controls_lead", "liaison"],
  duplicate_invoice: ["steward", "ap_matcher", "controls_lead", "liaison"],
};

export const KIND_LABEL: Record<string, string> = {
  gpu_invoice: "GPU invoice",
  api_billing: "API billing",
  itc_risk: "GST input credit",
  scheme_claim: "Scheme claim",
  milk_bill: "Milk procurement bill",
  freight: "Freight bill",
  three_way: "3-way match",
  duplicate_invoice: "Duplicate invoice",
};
