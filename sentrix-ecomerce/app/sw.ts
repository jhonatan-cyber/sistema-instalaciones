import {
	CacheFirst,
	ExpirationPlugin,
	NetworkFirst,
	NetworkOnly,
	Serwist,
	StaleWhileRevalidate,
} from "serwist"
import type { PrecacheEntry } from "serwist"

const serviceWorker = globalThis as typeof globalThis & {
	__SW_MANIFEST?: (PrecacheEntry | string)[]
}

const serwist = new Serwist({
	precacheEntries: serviceWorker.__SW_MANIFEST,
	skipWaiting: true,
	clientsClaim: true,
	runtimeCaching: [
		{
			matcher: ({ url }) => url.pathname === "/api/store/products",
			handler: new NetworkOnly(),
		},
		{
			matcher: ({ url }) =>
				/^\/api\/store\/(categories|brands|slides|ads)/.test(url.pathname),
			handler: new StaleWhileRevalidate({
				cacheName: "store-api-cache",
				plugins: [
					new ExpirationPlugin({
						maxEntries: 100,
						maxAgeSeconds: 60 * 60 * 12,
					}),
				],
			}),
		},
		{
			matcher: ({ url }) => /^\/api\/store\/branches/.test(url.pathname),
			handler: new NetworkFirst({
				cacheName: "store-stock-cache",
				networkTimeoutSeconds: 3,
				plugins: [
					new ExpirationPlugin({
						maxEntries: 50,
						maxAgeSeconds: 60 * 60,
					}),
				],
			}),
		},
		{
			matcher: ({ url }) => url.pathname === "/_next/image",
			handler: new CacheFirst({
				cacheName: "next-image-cache",
				plugins: [
					new ExpirationPlugin({
						maxEntries: 200,
						maxAgeSeconds: 60 * 60 * 24 * 30,
					}),
				],
			}),
		},
		{
			matcher: ({ url }) => /\.(png|jpg|jpeg|webp|svg)$/.test(url.pathname),
			handler: new CacheFirst({
				cacheName: "image-cache",
				plugins: [
					new ExpirationPlugin({
						maxEntries: 200,
						maxAgeSeconds: 60 * 60 * 24 * 30,
					}),
				],
			}),
		},
	],
})

serwist.addEventListeners()