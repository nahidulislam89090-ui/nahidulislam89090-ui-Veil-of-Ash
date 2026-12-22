# লেভেল রিডিজাইন

সব ১০টি লেভেলের টাইল ম্যাপ, প্ল্যাটফর্ম, কয়েন ও শত্রুর অবস্থান নতুন করে সাজানো হয়েছে। আগের ID, থিম, আনলক ক্রম এবং বসের অবস্থান রাখা হয়েছে।

| লেভেল | মূল অভিজ্ঞতা |
| --- | --- |
| 1-1 Village Outskirts | ছোট ফাঁক, ধাপ ও spring দিয়ে চলা এবং জাম্পের অনুশীলন |
| 1-2 Bamboo Trail | চলন্ত সেতু, অপেক্ষার জায়গা ও spring |
| 1-3 Bamboo Crossing | পাথরের ধাপ এবং ওপরে ঐচ্ছিক ডাবল-জাম্প কয়েনের পথ |
| 1-4 Temple Ridge | রিজের ফাঁক, চলন্ত প্ল্যাটফর্ম ও dash-এর অনুশীলন |
| 1-5 Ashen Pass | আলাদা spike patch ও patrol-এর মধ্য দিয়ে পথ |
| 1-6 Fallen Castle | উঁচু পাথরের ধাপ, ওপরের পথ ও নিচে ফেরার জায়গা |
| 1-7 Moonlit Grove | ডালের মতো উঁচু পথ ও নিচের patrol |
| 1-8 Cinder Caverns | spike-এর ওপর ledge এবং চলন্ত প্ল্যাটফর্ম |
| 1-9 Sanctum Approach | জাম্প, dash ও প্ল্যাটফর্মের সমন্বয় |
| 1-10 Eclipse Reckoning | ছোট প্রস্তুতি পর্বের পরে সমতল Shadow Master arena |

## চালানো

Node.js 22.12 বা নতুন সংস্করণ ইনস্টল করে প্রজেক্ট ফোল্ডারে চালান

    npm ci
    npm run dev

Vite যে ঠিকানা দেখাবে সেটি ব্রাউজারে খুলুন। Windows PowerShell-এ প্রয়োজন হলে npm-এর বদলে npm.cmd ব্যবহার করুন।

## যাচাই

    npm run validate
    npm run typecheck
    npm test
    npm run build

ব্রাউজার টেস্টের জন্য `npx playwright install chromium` চালিয়ে `npm run test:e2e` দিন। আগে থেকে Chrome থাকলে README-তে দেওয়া PLAYWRIGHT_CHROME_PATH ব্যবহার করা যায়।

## সম্পাদনা

ম্যাপগুলো `src/levels/world1/1-1.json` থেকে `1-10.json`-এ আছে। `#` solid, `=` oneway, `^` spike এবং `S` spring। সব সারির দৈর্ঘ্য সমান রাখুন। 1-10-এর বসের কেন্দ্র ও trigger `src/entities/ShadowMaster.ts`-এ নির্দিষ্ট আছে, তাই arena সরালে ওই কোডও যাচাই করতে হবে।
