// ── Pharma Supply Chain Schema (BMS-style demand planning) ───────────

export const PHARMA_SCHEMA = `-- ============================================
-- Pharma Supply Chain Schema
-- Modeled on typical BMS-style demand planning
-- ============================================

CREATE TABLE PRODUCTS (
  product_id        INT PRIMARY KEY,
  product_name      VARCHAR(200),     -- e.g. Eliquis, Opdivo
  brand_name        VARCHAR(100),
  therapeutic_area  VARCHAR(100),     -- Oncology, Immunology, Cardiovascular, Hematology
  dosage_form       VARCHAR(50),      -- Tablet, Injection, Capsule, IV Infusion
  strength          VARCHAR(50),      -- 100mg, 250mg, 5mg/mL
  launch_date       DATE,
  status            VARCHAR(20)       -- Active, Discontinued, Pipeline
);

CREATE TABLE MARKETS (
  market_id         INT PRIMARY KEY,
  market_name       VARCHAR(100),     -- US, EU5, Japan, China, Canada
  region            VARCHAR(50),      -- North America, Europe, APAC, LATAM
  currency_code     VARCHAR(3),
  regulatory_body   VARCHAR(100)      -- FDA, EMA, PMDA, NMPA
);

CREATE TABLE SKU_MASTER (
  sku_id            INT PRIMARY KEY,
  product_id        INT REFERENCES PRODUCTS(product_id),
  market_id         INT REFERENCES MARKETS(market_id),
  ndc_code          VARCHAR(20),      -- National Drug Code (US)
  pack_size         INT,
  units_per_case    INT,
  status            VARCHAR(20)       -- Active, Inactive
);

CREATE TABLE FORECAST_FACT (
  forecast_id       INT PRIMARY KEY,
  sku_id            INT REFERENCES SKU_MASTER(sku_id),
  calendar_id       INT REFERENCES CALENDAR(calendar_id),
  forecast_qty      DECIMAL(15,2),    -- Units forecasted
  forecast_rev      DECIMAL(15,2),    -- Revenue forecasted (USD)
  confidence        DECIMAL(5,2),     -- 0.00 to 1.00
  forecast_type     VARCHAR(20),      -- Consensus, Statistical, Manual
  created_date      DATE
);

CREATE TABLE ACTUALS_FACT (
  actual_id         INT PRIMARY KEY,
  sku_id            INT REFERENCES SKU_MASTER(sku_id),
  calendar_id       INT REFERENCES CALENDAR(calendar_id),
  actual_qty        DECIMAL(15,2),    -- Units sold
  actual_rev        DECIMAL(15,2),    -- Revenue realized (USD)
  channel           VARCHAR(50),      -- Retail, Hospital, Specialty, Mail Order, Government
  data_source       VARCHAR(50)       -- IQVIA, Symphony, Internal
);

CREATE TABLE CALENDAR (
  calendar_id       INT PRIMARY KEY,
  full_date         DATE,
  year              INT,
  quarter           INT,              -- 1-4
  month             INT,              -- 1-12
  month_name        VARCHAR(20),
  week_of_year      INT,
  fiscal_year       INT,
  fiscal_quarter    INT               -- BMS fiscal quarters
);`;

export const SCHEMA_DESCRIPTION =
  "Pharma Supply Chain: PRODUCTS, MARKETS, SKU_MASTER, FORECAST_FACT, ACTUALS_FACT, CALENDAR — modeled on BMS-style demand planning data.";

export const EXAMPLE_QUESTIONS = [
  "Show total revenue by therapeutic area for the last 4 quarters",
  "Which products have the highest forecast accuracy (actual vs forecast)?",
  "Compare actual vs forecast revenue by market for Oncology in FY2024",
  "Top 5 SKUs by sales volume in the US Retail channel",
  "Monthly revenue trend for Eliquis across all markets",
  "What is the channel mix (Retail vs Hospital vs Specialty) for Opdivo?",
];
