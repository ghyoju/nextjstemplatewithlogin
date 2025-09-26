console.log('hello world');


const data = {
    "_links": {
        "self": {
            "href": "https://api-sandbox.dwolla.com/customers/9302cddc-2a01-47bb-aea6-a7e68fc86838/funding-sources",
            "type": "application/vnd.dwolla.v1.hal+json",
            "resource-type": "funding-source"
        },
        "customer": {
            "href": "https://api-sandbox.dwolla.com/customers/9302cddc-2a01-47bb-aea6-a7e68fc86838",
            "type": "application/vnd.dwolla.v1.hal+json",
            "resource-type": "customer"
        }
    },
    "_embedded": {
        "funding-sources": [
            {
                "_links": {
                    "transfer-from-balance": {
                        "href": "https://api-sandbox.dwolla.com/transfers",
                        "type": "application/vnd.dwolla.v1.hal+json",
                        "resource-type": "transfer"
                    },
                    "self": {
                        "href": "https://api-sandbox.dwolla.com/funding-sources/6180a3f2-5d2f-4184-88ad-14520e466208",
                        "type": "application/vnd.dwolla.v1.hal+json",
                        "resource-type": "funding-source"
                    },
                    "transfer-to-balance": {
                        "href": "https://api-sandbox.dwolla.com/transfers",
                        "type": "application/vnd.dwolla.v1.hal+json",
                        "resource-type": "transfer"
                    },
                    "transfer-send": {
                        "href": "https://api-sandbox.dwolla.com/transfers",
                        "type": "application/vnd.dwolla.v1.hal+json",
                        "resource-type": "transfer"
                    },
                    "remove": {
                        "href": "https://api-sandbox.dwolla.com/funding-sources/6180a3f2-5d2f-4184-88ad-14520e466208",
                        "type": "application/vnd.dwolla.v1.hal+json",
                        "resource-type": "funding-source"
                    },
                    "customer": {
                        "href": "https://api-sandbox.dwolla.com/customers/9302cddc-2a01-47bb-aea6-a7e68fc86838",
                        "type": "application/vnd.dwolla.v1.hal+json",
                        "resource-type": "customer"
                    },
                    "transfer-receive": {
                        "href": "https://api-sandbox.dwolla.com/transfers",
                        "type": "application/vnd.dwolla.v1.hal+json",
                        "resource-type": "transfer"
                    }
                },
                "id": "6180a3f2-5d2f-4184-88ad-14520e466208",
                "status": "verified",
                "type": "bank",
                "bankAccountType": "checking",
                "name": "Plaid Checking",
                "created": "2025-09-25T21:50:42.815Z",
                "removed": false,
                "channels": [
                    "ach",
                    "real-time-payments"
                ],
                "bankName": "SANDBOX TEST BANK",
                "fingerprint": "32025261743e8ec9923d3111978a3323fb55ecfb2f1417699c9caf1050570ccf"
            },
            {
                "_links": {
                    "self": {
                        "href": "https://api-sandbox.dwolla.com/funding-sources/7c35e4a7-9312-433a-be5f-cbd06f82089d",
                        "type": "application/vnd.dwolla.v1.hal+json",
                        "resource-type": "funding-source"
                    },
                    "balance": {
                        "href": "https://api-sandbox.dwolla.com/funding-sources/7c35e4a7-9312-433a-be5f-cbd06f82089d/balance",
                        "type": "application/vnd.dwolla.v1.hal+json",
                        "resource-type": "balance"
                    },
                    "transfer-send": {
                        "href": "https://api-sandbox.dwolla.com/transfers",
                        "type": "application/vnd.dwolla.v1.hal+json",
                        "resource-type": "transfer"
                    },
                    "with-available-balance": {
                        "href": "https://api-sandbox.dwolla.com/funding-sources/7c35e4a7-9312-433a-be5f-cbd06f82089d",
                        "type": "application/vnd.dwolla.v1.hal+json",
                        "resource-type": "funding-source"
                    },
                    "customer": {
                        "href": "https://api-sandbox.dwolla.com/customers/9302cddc-2a01-47bb-aea6-a7e68fc86838",
                        "type": "application/vnd.dwolla.v1.hal+json",
                        "resource-type": "customer"
                    },
                    "transfer-receive": {
                        "href": "https://api-sandbox.dwolla.com/transfers",
                        "type": "application/vnd.dwolla.v1.hal+json",
                        "resource-type": "transfer"
                    }
                },
                "id": "7c35e4a7-9312-433a-be5f-cbd06f82089d",
                "status": "verified",
                "type": "balance",
                "name": "Balance",
                "created": "2025-09-25T21:49:39.680Z",
                "removed": false,
                "channels": []
            }
        ]
    }
}

const balance1 = data._embedded["funding-sources"]
    .find((fs: any) => fs.type === "balance");

console.log('balance node search', balance1);
console.log('self_href   \t', balance1?._links.self.href);
console.log('balance_href\t', balance1?._links.balance?.href);

/*
const balance = sources.body._embedded["funding-sources"]
    .find((fs: any) => fs.type === "balance");

    balance._links.self.href
*/
const fundingSources = data._embedded["funding-sources"];
const balanceSource = fundingSources.find(source => source.type === "balance");
console.log('balance_href\t', balanceSource?._links.balance?.href);