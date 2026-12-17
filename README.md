<div align="center">

# 🔁 ReTransit

### Every return is a new opportunity.

A B2B reverse logistics platform that decides, within seconds of a refused delivery,
whether the parcel should go straight to a nearby customer instead of back to the warehouse.

![Status](https://img.shields.io/badge/status-in%20development-orange)
![Stack](https://img.shields.io/badge/stack-MERN-blue)
![Frontend](https://img.shields.io/badge/frontend-React%20%2B%20Vite%20%2B%20Tailwind-61dafb)
![Backend](https://img.shields.io/badge/backend-Node%20%2B%20Express-339933)
![Database](https://img.shields.io/badge/database-MongoDB%20Atlas-47a248)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

</div>

---

## 📑 Table of Contents

1. [The Problem](#-the-problem)
2. [The Solution](#-the-solution)
3. [How It Works](#-how-it-works)
4. [Key Features](#-key-features)
5. [Decision Engine](#-decision-engine)
6. [Tech Stack](#-tech-stack)
7. [Project Structure](#-project-structure)
8. [Data Model](#-data-model)
9. [API Overview](#-api-overview)
10. [Getting Started](#-getting-started)
11. [Simulation](#-simulation)
12. [Market Impact (Modelled)](#-market-impact-modelled)
13. [Roadmap](#-roadmap)
14. [Contributing and Git Workflow](#-contributing-and-git-workflow)
15. [Documentation](#-documentation)
16. [License](#-license)

---

## ❗ The Problem

When a customer refuses a parcel at the door, it usually travels back to the warehouse,
is inspected and restocked, and is later shipped again to someone else. Often another
customer a few kilometres away has ordered the very same product and is still waiting.

At the moment of refusal, the rider and manager have only minutes to decide, and they cannot tell:

| Question | Why it matters |
|---|---|
| Why was it refused? | Damaged or wrong items must never be resold. |
| Is the package still sealed? | Prevents fraud and tampered goods. |
| Can another customer really receive it? | Their order may already be delivered or out for delivery. |
| Is rerouting actually cheaper? | Straight-line distance can hide a long road detour. |

So the default is always "return to warehouse".

## ✅ The Solution

ReTransit is a **reroute decision engine**. Once a refusal is logged and the package is
verified as sealed, it:

- checks the refusal reason and product eligibility
- finds eligible nearby customers who ordered the same product
- calculates the **net saving** using road distance
- ranks candidates and **reserves** the best match so no order is double-assigned
- shows the manager an **explainable suggestion** with a countdown timer
- falls back to the **nearest hub** if nobody qualifies

Every decision, accepted or rejected, is stored with its reasons.

## 🔄 How It Works

```mermaid
flowchart TD
    A["Customer A refuses parcel"] --> B["Rider logs reason and verification photo"]
    B --> C{"Reason and seal OK?"}
    C -- No --> X["Return to warehouse or quality check"]
    C -- Yes --> D{"Product eligible?"}
    D -- No --> X
    D -- Yes --> E["Find open orders for same SKU nearby"]
    E --> F{"Candidates pass order, payment and road-distance checks?"}
    F -- None --> H["Fallback: nearest hub"]
    F -- Some --> G{"Net saving above threshold?"}
    G -- No --> H
    G -- Yes --> I["Score and rank candidates"]
    I --> J["Reserve best Customer B order"]
    J --> K["Manager and rider approve before timer expires"]
    K -- Approved --> L["Deliver to Customer B"]
    K -- Rejected or expired --> H
```

## ✨ Key Features

- 🔐 **Role-based access:** Admin, Warehouse Manager, Delivery Manager, Delivery Partner
- 📦 **Refusal workflow:** mandatory reason, sealed-package photo, tamper checklist, barcode check
- 🧠 **Decision engine:** 10 eligibility gates, road-distance net saving, weighted scoring
- 🔒 **Atomic reservation:** one Customer B can never be assigned twice
- ⏱️ **Live approvals:** countdown timer and real-time updates with Socket.io
- 🗺️ **Map view:** rider, destination and hub on Leaflet + OpenStreetMap
- 🧾 **Explainable decisions:** see why a match was chosen or rejected
- 📊 **Analytics:** KPIs, match-rate funnel, before/after comparison, CO₂ saved
- 🧪 **Simulator:** generate orders and refusals, compare "with" vs "without" ReTransit
- 🙈 **Privacy masking:** Customer A's details are hidden after refusal
- 📜 **Audit log:** every action and configuration change is recorded

## 🧠 Decision Engine

Gates run in order and stop at the first failure. Each gate is a separate, unit-tested function.

| Gate | Rule |
|---|---|
| G1 Reason | Refusal reason is in the allowed list |
| G2 Verified | Photo, checklist and barcode submitted |
| G3 Product | Category allows rerouting; value under the limit |
| G4 Same SKU | Identical SKU and variant |
| G5 Order state | B is Confirmed, Packed or (if allowed) Dispatched |
| G6 Payment | B is prepaid, or COD with COD-reroute enabled |
| G7 Not reserved | B is not already reserved |
| G8 Rider fit | Rider on shift, has capacity and time |
| G9 Road distance | Within configured radius and time limit |
| G10 Net saving | Saving above the minimum threshold |

**Net saving**

```text
baseline_cost = (km_A_to_hub_or_warehouse + km_warehouse_to_B) * cost_per_km
              + return_handling + restock_handling

reroute_cost  = km_A_to_B * cost_per_km + verification_handling
              + (recall_cost if B already dispatched else 0)

net_saving    = baseline_cost - reroute_cost
pass if net_saving >= min_saving_threshold
```

**Scoring** (weights are admin-editable and sum to 1)

```text
score = 0.40 * norm(net_saving)
      + 0.25 * norm(delivery_time_gain_for_B)
      + 0.15 * norm(1 / road_km_A_to_B)
      + 0.10 * rider_fit
      + 0.10 * customer_reliability
```

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express |
| Database | MongoDB Atlas (2dsphere geospatial indexes) |
| Real-time | Socket.io |
| Maps and routing | Leaflet, OpenStreetMap, OSRM |
| Authentication | JWT, bcrypt |
| Deployment | Vercel (client), Railway or Render (server) |

## 📁 Project Structure

```text
retransit/
├── client/                      # React + Vite + Tailwind
│   └── src/
│       ├── pages/
│       ├── components/
│       ├── api/
│       ├── hooks/
│       └── socket/
├── server/
│   ├── src/
│   │   ├── models/              # Mongoose schemas
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── middleware/          # auth, roles, privacy masking
│   │   ├── engine/
│   │   │   ├── gates/           # g1Reason.js ... g10NetSaving.js
│   │   │   ├── score.js
│   │   │   ├── netSaving.js
│   │   │   ├── reserve.js
│   │   │   ├── fallback.js
│   │   │   └── runEngine.js
│   │   ├── services/            # osrm, simulator, analytics, notify
│   │   └── jobs/                # expireReservations.js
│   └── tests/
├── docs/                        # PRD and design notes
├── .env.example
└── README.md
```

## 🗄️ Data Model

| Collection | Purpose |
|---|---|
| `users` | Accounts and roles |
| `products` | SKUs with eligibility flags |
| `warehouses`, `hubs` | Locations (GeoJSON points) |
| `inventory` | Stock, including floating stock on riders |
| `orders` | Orders with status, payment, location and reservation |
| `deliveryAgents` | Riders, vehicle type, live location |
| `refusalEvents` | Refusal reason and verification data |
| `rerouteSuggestions` | Suggestions with savings, score and expiry |
| `decisionRecords` | Gate results per candidate, for explainability |
| `settings` | Radius, costs, weights, emission factors, expiry |
| `notifications`, `auditLogs` | Live alerts and append-only history |
| `analytics` | Daily rollups for fast dashboards |

## 🔌 API Overview

| Method and path | Purpose |
|---|---|
| `POST /api/auth/login` | Log in and receive a token |
| `GET/POST/PUT/DELETE /api/products` | Product management |
| `GET/POST/PUT /api/orders` | Order management and status updates |
| `POST /api/refusals` | Log a refusal with reason |
| `POST /api/refusals/:id/verify` | Submit verification; triggers the engine |
| `GET /api/suggestions` | List suggestions |
| `GET /api/suggestions/:id/decision` | Full decision record |
| `POST /api/suggestions/:id/approve` or `reject` | Manager decision |
| `POST /api/suggestions/:id/accept` or `decline` | Rider decision |
| `GET /api/analytics/summary` and `/compare` | KPIs and before/after |
| `GET/PUT /api/settings` | Engine configuration |
| `POST /api/simulator/generate` and `/run` | Create data and run scenarios |

Real-time events: `suggestion:new`, `suggestion:updated`, `suggestion:expiring`, `reservation:released`.

## 🚀 Getting Started

### Prerequisites

- Node.js (LTS) and npm
- Git
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### 1. Clone

```bash
git clone https://github.com/YOUR-USERNAME/retransit.git
cd retransit
```

### 2. Set up the server

```bash
cd server
npm install
cp .env.example .env     # then fill in your values
npm run dev
```

### 3. Set up the client

```bash
cd ../client
npm install
npm run dev
```

### 4. Environment variables

`server/.env.example`

```env
PORT=5000
MONGO_URI=
JWT_SECRET=
CLIENT_URL=http://localhost:5173
OSRM_URL=https://router.project-osrm.org
```

> Never commit your real `.env` file.

## 🧪 Simulation

There is no real logistics data, so the project includes a simulator.

- Generates a city area with warehouses, hubs, riders, customers and orders
- Applies a configurable refusal rate with a mix of safe and unsafe reasons
- Runs two passes on identical data: **without ReTransit** (everything returns) and **with ReTransit**
- Reports match rate, returns avoided, cost, kilometres and CO₂ saved
- Sliders for refusal rate, radius and cost per km to show where the system helps most

> Every figure produced from simulated data is labelled **Simulated**, and the formulas are visible.

## 📈 Market Impact (Modelled)

A public-data model sized the problem for large marketplaces and carriers
(Amazon India, Flipkart, Meesho, UPS, FedEx, Amazon Logistics US, Geopost).

| Scenario | Annual loss on refused parcels | Possible ReTransit saving | Share recovered |
|---|---|---|---|
| Low | $1.2B | $4M | 0.3% |
| Mid | $3.9B | $44M | 1.1% |
| High | $10.7B | $338M | 3.2% |

> ⚠️ These are **modelled estimates, not company-reported figures.** The companies do not
> publish refusal rates, so failure and match rates are stated assumptions. The match
> rate is the biggest unknown and will be replaced by measured values from real data.
> Full method and sources are in the PRD.

## 🗺️ Roadmap

- [ ] **M1 Foundation:** repo, Express server, MongoDB connection, JWT login, role guards
- [ ] **M2 Core data:** products, warehouses, hubs, orders, agents (CRUD)
- [ ] **M3 Simulator:** data generator and scenario presets
- [ ] **M4 Refusal flow:** reason, verification photo, checklist
- [ ] **M5 Decision engine:** gates, OSRM, net saving, scoring, reservation, tests
- [ ] **M6 Approval and live updates:** suggestions, Socket.io, expiry job
- [ ] **M7 Map and floating inventory:** Leaflet map, hub fallback
- [ ] **M8 Analytics:** KPIs, before/after comparison, funnel
- [ ] **M9 Hardening and deploy:** privacy tests, audit log, deployment

**Future ideas:** refusal-risk prediction, global assignment across many refusals,
fraud detection, demand forecasting, multi-tenant isolation, real carrier integrations.

## 🤝 Contributing and Git Workflow

- One branch per feature, for example `feat/auth-login`
- Open a pull request into `main`; keep `main` always working
- Commit message format: `type: short description`

| Type | Use for |
|---|---|
| `feat` | New feature |
| `fix` | Bug fix |
| `docs` | Documentation |
| `test` | Tests |
| `refactor` | Code change without new behaviour |
| `chore` | Setup and tooling |

Example: `feat: add reservation lock for candidate orders`

## 📚 Documentation

- [Product Requirements Document](docs/ReTransit_PRD_Final_v2.1.pdf): problem, requirements, decision engine, market impact

## 📄 License

Released under the [MIT License](LICENSE).

---

<div align="center">

Built by **YOUR NAME** · [GitHub](https://github.com/YOUR-USERNAME) · [LinkedIn](https://www.linkedin.com/in/YOUR-PROFILE)

</div>
