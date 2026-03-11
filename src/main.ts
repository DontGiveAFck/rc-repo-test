import { Capacitor } from '@capacitor/core';
import {
  Purchases as PurchasesRevenueCat,
  PURCHASES_ARE_COMPLETED_BY_TYPE,
  STOREKIT_VERSION,
} from '@revenuecat/purchases-capacitor';
import {
  PAYWALL_RESULT,
  PURCHASE_LOGIC_RESULT,
  type PurchaseLogic,
  RevenueCatUI,
} from '@revenuecat/purchases-capacitor-ui';
import { ErrorCode, Purchases as PurchasesCapawesome } from '@capawesome-team/capacitor-purchases';

const RC_API_KEY_IOS = 'appl_wSvZtJPsiFkLvalehLubBPpJAin';
const RC_API_KEY_ANDROID = 'goog_KFLRgOwFBEHanwTtWeKtnKXwpUK';

type LogLevel = 'info' | 'success' | 'error' | 'warn';

function log(msg: string, level: LogLevel = 'info') {
  console.log(`[${level}] ${msg}`);
  const el = document.getElementById('log');
  if (!el) return;
  const entry = document.createElement('div');
  entry.className = `log-entry ${level}`;
  entry.textContent = `${new Date().toLocaleTimeString()} ${msg}`;
  el.prepend(entry);
}

// ─── Configure ───────────────────────────────────────────────────────────────

async function configure() {
  const isAndroid = Capacitor.getPlatform() === 'android';

  await PurchasesRevenueCat.configure({
    apiKey: isAndroid ? RC_API_KEY_ANDROID : RC_API_KEY_IOS,
    purchasesAreCompletedBy: {
      type: PURCHASES_ARE_COMPLETED_BY_TYPE.MY_APP,
      storeKitVersion: STOREKIT_VERSION.STOREKIT_2,
    },
  });

  log('RevenueCat configured (MY_APP mode, StoreKit 2)', 'success');
}

// ─── Paywall ─────────────────────────────────────────────────────────────────

async function showPaywall(): Promise<boolean> {
  log('presentPaywall() called — waiting for result...');

  let performPurchaseCalled = false;
  let performRestoreCalled = false;

  const purchaseLogic: PurchaseLogic = {
    performPurchase: async ({ packageToPurchase }) => {
      performPurchaseCalled = true;
      log(`performPurchase() called — product: ${packageToPurchase.product.identifier}`, 'info');

      try {
        const { transaction } = await PurchasesCapawesome.purchaseProduct({
          productId: packageToPurchase.product.identifier,
        });

        return { result: PURCHASE_LOGIC_RESULT.CANCELLATION };
      } catch (error: any) {
        if (error.code === ErrorCode.UserCanceled) {
          log('Purchase finished via Capawesome - cancel');
          return { result: PURCHASE_LOGIC_RESULT.CANCELLATION };
        }
        log(`performPurchase error: ${error}`, 'error');
        return { result: PURCHASE_LOGIC_RESULT.ERROR };
      }
    },

    performRestore: async () => {
      performRestoreCalled = true;
      log('performRestore() called — checking Capawesome transactions...', 'warn');

      try {
        await PurchasesCapawesome.syncTransactions();
        const { transactions } = await PurchasesCapawesome.getCurrentTransactions();
        log(`Restore found ${transactions.length} transaction(s)`, transactions.length > 0 ? 'warn' : 'info');
        return transactions.length > 0
          ? { result: PURCHASE_LOGIC_RESULT.SUCCESS }
          : { result: PURCHASE_LOGIC_RESULT.CANCELLATION };
      } catch (error) {
        log(`performRestore error: ${error}`, 'error');
        return { result: PURCHASE_LOGIC_RESULT.ERROR };
      }
    },
  };

  const paywallResult = await RevenueCatUI.presentPaywall({ purchaseLogic });

  const resultName = Object.keys(PAYWALL_RESULT).find(
    (k) => PAYWALL_RESULT[k as keyof typeof PAYWALL_RESULT] === paywallResult.result
  ) ?? paywallResult.result;

  const isPurchased = paywallResult.result === PAYWALL_RESULT.PURCHASED;

  log(
    `presentPaywall() resolved → result: ${resultName} | performPurchaseCalled: ${performPurchaseCalled} | performRestoreCalled: ${performRestoreCalled}`,
    isPurchased ? 'success' : 'info'
  );

  if (isPurchased && !performPurchaseCalled && !performRestoreCalled) {
    log(
      '⚠️ BUG REPRODUCED: PURCHASED returned but neither performPurchase nor performRestore was called!',
      'error'
    );
  }

  return isPurchased;
}

// ─── Init ─────────────────────────────────────────────────────────────────────

window.addEventListener('DOMContentLoaded', async () => {
  if (Capacitor.getPlatform() === 'web') {
    log('Running on web — native IAP plugins are unavailable. Run on a real iOS/Android device.', 'warn');
  }

  await configure();

  document.getElementById('btn-paywall')?.addEventListener('click', async () => {
    try {
      await showPaywall();
    } catch (e) {
      log(`Paywall error: ${e}`, 'error');
    }
  });

  setTimeout(async () => {
    const isPurchased = await showPaywall();
    console.log('@@isPurchased', isPurchased);
  })
});
