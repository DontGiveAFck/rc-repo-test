# RevenueCat Paywall Bug Reproduction

## Bug Description

`RevenueCatUI.presentPaywall()` (with custom `PurchaseLogic` and `purchasesAreCompletedBy: MY_APP + STOREKIT_2`) returns `PAYWALL_RESULT.PURCHASED` **without the user tapping any button** and **without `performPurchase` or `performRestore` being called**.

## Reproduction Steps

1. `npm install`
2. `npm run build`
3. `npx cap sync ios`
4. Open in Xcode, run on a real device (not simulator — IAP required)
5. Wait for paywall to be loaded
6. initiate purchase
7. cancel purchase
8. close paywall
9. open paywall again
10. close paywall

Result: paywall returned PURCHASED result however no purchase was made.

The issue not reproduced 100% attempts, if not reproduced please try again.