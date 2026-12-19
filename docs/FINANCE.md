# Campus+ | Financial reference

19 December revision · Team appendix · Simulated amounts in INR

## What the student pays

The quoted food subtotal is after compatible merchant markdowns. It must reach ₹75 before packing, taxes or fees. Food GST is 5% rounded per kitchen invoice. Packing passes through at the menu amount per unit. The platform fee is 10% of the combined food subtotal, with a ₹10 floor and ₹15 ceiling, inclusive of GST. Round half up to a paisa. Recover net fee by dividing by 1.18 and rounding. Fee GST is the remainder. Never tax the gross fee again.

For an eligible order, payable equals food + food GST + packing + one gross fee + other disclosed charges − verified compatible platform credit. Delivery is zero only on a qualifying checkout. The student simulation has no assumed coupons or automatic credit. Unknown or incompatible benefits block confirmation. Explicit discount fixtures exercise the shared calculator and are unavailable as student controls.

| Basket | Food | Packing | Food GST | Fee | Total if eligible | Complete delivery cost ceiling |
|---|---:|---:|---:|---:|---:|---:|
| Dal Chawal Bowl | 75 | 5 | 3.75 | 10 | 93.75 | 17.47 |
| Cheese Masala Maggi or Veg Momos | 80 | 5 | 4 | 10 | 99 | 18.57 |
| Veg Roll | 80 | 6 | 4 | 10 | 100 | 18.57 |
| Chole Rice Bowl | 95 | 5 | 4.75 | 10 | 114.75 | 21.87 |
| Operations example | 100 | 5 | 5 | 10 | 120 | 22.97 |
| Veg Thali | 120 | 10 | 6 | 12 | 148 | 29.07 |
| Paneer Rice Bowl | 150 | 10 | 7.50 | 15 | 182.50 | 38.21 |
| Chole Rice Bowl and Veg Thali | 215 | 15 | 10.75 | 15 | 255.75 | 45.01 |
| Dal Chawal Bowl and Maggi | 155 | 10 | 7.75 | 15 | 187.75 | 31.81 |

The last row is an accounting test. Two simulated ₹17 trips cost ₹34 and exceed the ceiling. It cannot be confirmed at H1. A separate engine test for a verified complete ₹28 route qualifies. No default sharing saving enters the cart. Chole Rice Bowl and Veg Thali at H1 cost ₹21 + ₹17 to deliver. The order contributes ₹7.01 directly before recurring cost and displaced orders.

The final model does not cap uplift at 22%. At ₹75 food the uplift is 25%, at ₹80 with ₹5 packing it is 23.75%, and at ₹95 it is about 20.79%. These follow the revised rule without concealing charges.

## Accounting and operational decisions

- Commission is 22% of net food per merchant. GST on commission is 18% of rounded commission. Merchant settlement equals net food + packing − commission − commission GST. Subtract ingredients, labour, packaging costs and adjustments separately to assess actual merchant profitability.
- Net platform revenue combines commission and the single net fee. Direct contribution deducts full delivery costs, ₹6 variable costs and ₹1.50 risk per kitchen, plus platform-funded benefits. The ceiling equals revenue less these non-delivery costs. The ₹100 reference gives ₹30.47 revenue and ₹79.04 merchant settlement. At delivery costs of ₹20, ₹22.97 and ₹25, contribution is +₹2.97, zero and −₹2.03. The third route fails.
- A ₹3 platform credit on the ₹100 example gives ₹117 payable and −₹0.03 direct at ₹20 cost, so it fails. A ₹5 merchant markdown reprices the same food to ₹95, the total to ₹114.75 and the ceiling to ₹21.87. Credits must come from a trusted entitlement system for any real use.
- The demo assumes all three ₹80 options use Night Owl Canteen on route A, and Annapurna also uses ₹17 at H1. Chole Junction uses ₹21. The Rajma House, Tandoor Express, G.E. Road Kathi Rolls and Nawab Biryani use illustrative ₹20, ₹22, ₹25 and ₹24 costs. Other delivery points apply the existing location adjustments to each leg. The local catalogue uses a 1.5 km limit. Costs are test inputs with no claim of merchant commitments or observed rider savings.
- Every confirmed ticket freezes its own food, packing and tax plus an allocation of the one checkout fee. Cumulative proportional rounding preserves the sum to the paisa. Refunds never reprice the remaining tickets. With no additional benefits in the simulation, the sum of ticket shares equals the original payment. In production, real benefits, credit notes, merchant clawbacks and refund funding would need separate settlement rules. The displayed merchant estimate is before refund adjustments. The stress scenario uses a risk provision and does not post demo refunds to a real ledger.

## Internal stress test

The stress mix contains 1,000 / 1,000 / 800 / 800 / 400 single-kitchen orders at ₹75 / ₹90 / ₹100 / ₹150 / ₹180 food. Food GMV is ₹4,37,000. Commission is ₹96,140 and net fees ₹38,968. Net platform revenue is ₹1,35,108. The model subtracts ₹30,000 variable costs and risk, 4,000 times the assumed delivery cost, ₹5,000 recurring cost and ₹13,132 displaced contribution at 2,800 × ₹4.69. No ad revenue is assumed.

| Delivery cost | Hypothetical monthly contribution |
|---|---:|
| ₹16.28 | ₹21,856 |
| ₹20 | ₹6,976 |
| ₹25 | −₹13,024 |
| ₹40 | −₹73,024 |

This tests sensitivity only. At ₹20 the ₹75 class fails the individual route check, so the full stress volume is infeasible under a uniform ₹20 cost. The portfolio operating break-even is ₹21.744 per order. A 5% food GMV hurdle requires ₹16.2815 or less with the same inputs.

The proposed 12-week pilot uses ₹2.20 lakh setup and a ₹25,000 incremental operating-loss cap inclusive of recurring costs. Limit the trial to 3,000 orders and monitor the ₹1,000 weekly direct-loss stop. Measure actual comparable costs, ETA, refund and cancellation rates, rider earnings, merchant contribution and incrementality before scaling. No enrolment, order volume, investment return or profitability is guaranteed.
