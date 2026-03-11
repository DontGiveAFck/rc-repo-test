# RevenueCat Paywall Bug Reproduction

## Bug Description

`RevenueCatUI.presentPaywall()` (with custom `PurchaseLogic` and `purchasesAreCompletedBy: MY_APP + STOREKIT_2`) returns `PAYWALL_RESULT.PURCHASED` **without the user tapping any button** and **without `performPurchase` or `performRestore` being called**.

## Reproduction Steps

1. `npm install`
2. `npm run build`
3. `npx cap add ios`
4. `npx cap sync ios`
5. Open in Xcode, run on a real device (not simulator — IAP required)
6. Tap **"Configure RevenueCat + Capawesome"**
7. Tap **"▶ Reproduce Bug"** — this will:
   - Open the paywall (close it manually)
   - Fire `promptForNotifications` **without await** in the background (1.5s delay)
   - Prompt you to open the paywall again manually
8. Tap **"Open Paywall"** to open the second paywall
9. The iOS notification permission dialog will appear on top of the paywall (after ~1.5s)
10. Dismiss the notification dialog
11. Observe the log: `presentPaywall()` returns `PURCHASED` even though **neither `performPurchase` nor `performRestore` was called**

## Environment

- `@revenuecat/purchases-capacitor`: ^12.2.1
- `@revenuecat/purchases-capacitor-ui`: ^12.2.1
- `@capawesome-team/capacitor-purchases`: ^0.3.4
- `@capacitor/core`: ^8.0.0
- iOS (tested on device)

## Configuration

RevenueCat is configured with:
```ts
PurchasesRevenueCat.configure({
  apiKey: '...',
  purchasesAreCompletedBy: {
    type: PURCHASES_ARE_COMPLETED_BY_TYPE.MY_APP,
    storeKitVersion: STOREKIT_VERSION.STOREKIT_2,
  },
});
```

## Root Cause Hypothesis

When the iOS notification permission dialog fires while `presentPaywall` is active, iOS triggers
`applicationWillResignActive` → `applicationDidBecomeActive` lifecycle events.
RevenueCat's StoreKit 2 transaction observer reacts to the `applicationDidBecomeActive` event,
processes any available transactions, and resolves the active `presentPaywall` call with
`PAYWALL_RESULT.PURCHASED` — without any user purchase action.

## Setup Notes

- Capawesome purchases plugin requires a `StoreKit Configuration File` set up in Xcode for sandbox testing
