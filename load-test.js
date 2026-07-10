import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
    scenarios: {
        website: {
            executor: 'ramping-vus',
            stages: [
                { duration: '30s', target: 100 },
                { duration: '1m', target: 300 },
                { duration: '1m', target: 500 },
                { duration: '30s', target: 0 },
            ],
        },
    },

    thresholds: {
        http_req_duration: ['p(95)<500'],
        http_req_failed: ['rate<0.01'],
    },
};

const BASE = 'http://localhost:5000';

export default function () {
    let res = http.get(`${BASE}/api/products`);
    check(res, {
        'Products OK': (r) => r.status === 200,
    });

    sleep(0.2);

    res = http.get(`${BASE}/api/offers`);
    check(res, {
        'Offers OK': (r) => r.status === 200,
    });

    sleep(0.2);

    res = http.get(`${BASE}/api/categories`);
    check(res, {
        'Categories OK': (r) => r.status === 200,
    });

    sleep(1);
}