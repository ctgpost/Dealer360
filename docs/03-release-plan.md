# Dealer360 — Release পরিকল্পনা

## Release 1 — Core Foundation ও Sales Profit

- Organization / Branch / Sales Channel master
- Brand & Product master
- Commission Rule Engine (version, effective date, approval, circular)
- Offer ও discount funding split, stacking compatibility
- IMEI-ভিত্তিক inventory ও POS বিক্রয়
- Sale profit snapshot ও Pending Commission
- Daily profit report
- Basic accounting integration, audit log, permission

## Release 2 — Sales Network

- SR management ও brand/model-ভিত্তিক SR commission
- Retailer management, due, credit limit, dual margin report
- Dealer ও SR dual target, incentive allocation
- Branch/channel/SR/retailer performance report

## Release 3 — Commission Settlement

- Brand-wise claim ও claim statement
- Approval/rejection, partial collection
- Brand ledger, outstanding ও unclaimed commission alert
- Collection reconciliation

## Release 4 — Advanced Financial Intelligence

- Monthly P&L, cash flow, balance sheet
- Returns/exchange reconciliation
- Advanced analytics ও profit ranking
- Audit ও security hardening

## প্রতিটি release-এর ধারা

Schema audit → পরিকল্পনা → বাস্তবায়ন → unit/integration/financial test → review → merge → verify। আর্থিক test fail হলে পরের release শুরু হবে না।
