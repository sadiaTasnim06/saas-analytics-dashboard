# SaaS Analytics Dashboard

This folder is the entire application. It does not depend on any other project in the parent repository.

## Scripts

```bash
npm run dev
npm run build
npm run lint
```

`npm run dev` starts the app at http://localhost:3000.

## Database

Postgres runs in Docker. The seed writes the same fictional Northstar history every time.

```bash
cp .env.example .env
npm run db:up
npm run db:migrate
npm run db:seed
```

Demo accounts, for when sign-in is added:

- `admin@northstar.dev`
- `analyst@northstar.dev`
- password: `northstar-demo`

## Metrics

Every number is calculated from the seeded history for the selected date range and plan. Amounts are in cents. A zero means the result really is zero. An empty result means the number cannot be calculated, such as a rate with nothing to divide by.

### Overview

- **MRR.** Monthly price of subscriptions still active at the end of the range, added together.
- **ARR.** MRR times 12.
- **Active users.** Customers who have an active subscription at the end of the range. One customer on two plans counts once.
- **Subscriptions.** How many of those subscriptions are active. The same customer on two plans counts twice.
- **Churn rate.** Subscriptions that were active at the start, canceled during the range, and are still canceled at the end, divided by the subscriptions active at the start. A customer who cancels and comes back is not counted.
- **Revenue growth.** Change in collected money compared with the previous range of the same length. Collected money is successful charges minus refunds.
- **ARPU.** MRR divided by active users. It stays empty when nobody is active.
- **NRR.** For customers who were already paying at the start, their monthly revenue at the end divided by what they paid at the start. New customers are left out.

### Charts

The range is split into days, weeks, or months. Weeks start on Monday.

- **Revenue trend.** Collected money in each bucket. Successful charges minus refunds. Failed charges are ignored.
- **User growth.** Signups in each bucket, and customers with an active subscription at the end of that bucket. A plan filter changes the active count only.
- **Subscription distribution.** Active subscriptions at the end of the range, split by Starter, Growth, and Scale.
- **Customer acquisition.** Customers whose first subscription starts in that bucket.
- **Retention cohorts.** Always monthly. Each row is a month when customers first subscribed. Each column is the share of that group still active in a later month.
- **MRR movement.** New, expansion, reactivation, contraction, and canceled monthly revenue from subscription events inside the range.
- **Revenue by plan.** Collected money for the whole range, grouped by the plan the customer was on when they paid.
- **Conversion funnel.** Of people who signed up in the range: who started a trial, activated, paid, and were still active at the end. A selected plan changes only the paid and still-active counts.

### Operational insights

- **Failed payments.** How many charges failed in the range, and the total amount.
- **Payment success rate.** Successful charges divided by successful plus failed charges. Refunds are not included. It stays empty when there are no charges.
- **Upcoming renewals.** Subscriptions that are still active at the end of the range and whose renewal date falls inside the range.
- **At-risk customers.** Customers who, inside the range, had a failed payment, a downgrade, or an active subscription set to cancel on a renewal date in that range.
- **Refund rate.** Refunded money divided by successful charges. It stays empty when there are no successful charges.
