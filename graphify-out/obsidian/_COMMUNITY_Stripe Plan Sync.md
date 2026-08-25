---
type: community
members: 3
---

# Stripe Plan Sync

**Members:** 3 nodes

## Members
- [[Synchronizes local Plan records with Stripe Products & Prices. Creates Stripe…]] - rationale - sync_stripe_plans.py
- [[sync()]] - code - sync_stripe_plans.py
- [[sync_stripe_plans.py]] - code - sync_stripe_plans.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Stripe_Plan_Sync
SORT file.name ASC
```

## Connections to other communities
- 1 edge to [[_COMMUNITY_FastAPI App Bootstrap]]
- 1 edge to [[_COMMUNITY_Order & Dish Models]]
- 1 edge to [[_COMMUNITY_DB Schema & Seeds]]

## Top bridge nodes
- [[sync_stripe_plans.py]] - degree 5, connects to 3 communities