const defaultTimeout = Number(process.env.FETCH_TIMEOUT) || 60000;
const userAgent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15";

export const APIs = {
    andre: {
        baseURL: "https://andre-api.biz.id"
    },
    faaa: {
        baseURL: "https://api-faa.my.id"
    },
    nexray: {
        baseURL: "https://api.nexray.eu.cc"
    },
    omegatech: {
        baseURL: "https://api.omegatech.app"
    },
    zellrayy: {
        baseURL: "https://zellrayy.com"
    }
};

export function listApis() {
    return APIs;
}

export function createUrl(nameOrUrl, endpoint = "", params = {}) {
    const entry = APIs[nameOrUrl];
    const baseURL = entry ? entry.baseURL : new URL(nameOrUrl).origin;
    const cleanParams = Object.entries(params || {}).filter(([, value]) => value !== undefined && value !== null);
    const query = new URLSearchParams(cleanParams);
    const url = new URL(endpoint, baseURL);
    url.search = query.toString();
    return url.toString();
}

async function fetchWithRetry(url, options = {}, retries = 2) {
    const timeout = options.timeout ?? defaultTimeout;
    const headers = {
        "User-Agent": userAgent,
        ...(options.headers || {})
    };

    let lastError;
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const response = await fetch(url, {
                method: options.method || "GET",
                headers,
                body: options.body,
                signal: AbortSignal.timeout(timeout)
            });

            if ((response.status === 408 || response.status === 429 || response.status >= 500) && attempt < retries) {
                await new Promise(r => setTimeout(r, 700 * 2 ** attempt));
                continue;
            }

            return response;
        } catch (error) {
            lastError = error;
            if (attempt < retries) {
                await new Promise(r => setTimeout(r, 700 * 2 ** attempt));
                continue;
            }
        }
    }

    throw lastError;
}

export const request = {
    async get(url, options = {}) {
        const res = await fetchWithRetry(url, {
            ...options,
            method: "GET"
        });
        if (!res.ok && !options.allowErrorStatus) {
            const err = new Error(`HTTP ${res.status} ${res.statusText}`);
            err.status = res.status;
            throw err;
        }
        const contentType = res.headers.get("content-type") || "";
        if (options.responseType === "arraybuffer" || options.responseType === "buffer")
            return {
                status: res.status,
                headers: Object.fromEntries(res.headers.entries()),
                data: Buffer.from(await res.arrayBuffer())
            };
        const data = contentType.includes("application/json") ? await res.json() : await res.text();
        return {
            status: res.status,
            headers: Object.fromEntries(res.headers.entries()),
            data
        };
    },

    async post(url, body, options = {}) {
        const isJson = body && typeof body === "object" && !Buffer.isBuffer(body);
        const res = await fetchWithRetry(url, {
            ...options,
            method: "POST",
            headers: {
                ...(isJson ? {
                    "Content-Type": "application/json"
                } : {}),
                ...(options.headers || {})
            },
            body: isJson ? JSON.stringify(body) : body
        });
        if (!res.ok && !options.allowErrorStatus) {
            const err = new Error(`HTTP ${res.status} ${res.statusText}`);
            err.status = res.status;
            throw err;
        }
        const contentType = res.headers.get("content-type") || "";
        const data = contentType.includes("application/json") ? await res.json() : await res.text();
        return {
            status: res.status,
            headers: Object.fromEntries(res.headers.entries()),
            data
        };
    }
};