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
11. open paywall again
12. close paywall
    (sometimes need to do last 2 steps several times)

Result: paywall returned PURCHASED result however no purchase was made.

The issue not reproduced 100% attempts, if not reproduced please try again.