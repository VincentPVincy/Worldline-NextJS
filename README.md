This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Environment Variables

This project requires certain environment variables to be set. You can copy the example below into a `.env` file in the root of your project.

### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `merchantId` | Your Merchant ID | `W000000000` |
| `salt` | Salt key for encryption | `9898GHGJHGJUJ77` |
| `defaultConsumerId` | Default consumer ID | `WORLD@W000000000` |
| `defaultConsumerEmail` | Default consumer email | `support@domain.co` |
| `defaultConsumerMobile` | Default consumer mobile number | `9876543210` |
| `defaultConsumerName` | Default consumer name | `"My company name"` |
| `returnUrl` | URL to redirect after payment | `https://domain.co/payment/callback` |
| `merchantLogoUrl` | URL for the merchant logo | `https://domain.co/uploads/applogo-white-1.png` |

### Example `.env` File

```env
merchantId=W000000000
salt=9898GHGJHGJUJ77
defaultConsumerId=WORLD@W000000000
defaultConsumerEmail=support@domain.co
defaultConsumerMobile=9876543210
defaultConsumerName="My company name"
returnUrl=https://domain.co/payment/callback
merchantLogoUrl=https://domain.co/uploads/applogo-white-1.png
```

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
# worldline-next-js
# Worldline-NextJS
