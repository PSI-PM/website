/*
  PSI PM website settings. Edit this one file; no other file needs to change.
  Anything left empty ("") is hidden from the site or replaced with a safe default.
*/
window.PSI = {
  // Shown in the footer and on the Contact page; used by the contact form. Leave phone empty to hide it.
  phone: "",
  email: "info@psipm.com",
  address: "141 Traction Street #2298, Greenville, SC 29611",

  // Tuition shown on the site. The amount actually charged is the Stripe price you attach in Supabase
  // (STRIPE_PRICE_PMP, STRIPE_PRICE_CAPM, STRIPE_PRICE_CPMAI), so keep each pair matching.
  // Leave a price empty to show [PRICE] on its page until you set it.
  prices: {
    pmp: "$1,995", capm: "$1,495", cpmai: "$1,895", practical: "$1,095",
    // PDU courses (self-paced, sold one at a time)
    "pdu-wbs": "$24.99", "pdu-business-analysis": "$39.99", "pdu-evm": "$39.99", "pdu-network": "$39.99", "pdu-ccpm": "$49.99",
    // Self-paced courses that sit under Certification Courses
    "toc": "$39.99", "adv-scrum": "$69.99", "psm": "$59.99",
    // Study guides (digital books read in the LMS)
    "book-capm-visual": "$29", "book-pmp-study": "$39", "book-pmp-visual": "$29",
    "book-pmp-bundle": "$51"   // PMP Exam Study Book + The Complete PMP Visual System ($68 separately, 25% off)
  },

  // Printed copies (coil bound, printed and shipped by Lulu). Paste each book's Lulu Direct Checkout Link into url.
  // While a url is empty, that book shows the eBook only. Shipping and sales tax are added at Lulu's checkout.
  print: {
    "book-capm-visual": { price: "$39", url: "https://svc.lulu.com/?items=2aef1bf2-f420-44c2-9ea0-3af381b5b54d" },
    "book-pmp-study":   { price: "$59", url: "https://svc.lulu.com/?items=10b332d2-f264-448d-9ddc-d1080d1bedb9" },
    "book-pmp-visual":  { price: "$45", url: "https://svc.lulu.com/?items=8f106b37-2a13-4fea-a5d9-a9fe754d1e75" },
    // The bundle link opens one cart with both bundle products (Study Book $50 + Visual Book $39 in the
    // "PSI Project Management Bundle" channel). Keep this price equal to their total.
    "book-pmp-bundle":  { price: "$89", url: "https://svc.lulu.com/?items=323c6ccf-02b7-4fab-b9c2-eb944af0368e&items=c9ef6451-12b9-4d82-9ae7-20d66d89bbe2" }   // $104 separately
  },

  // Class dates students can choose at checkout, one list per course. Leave a list empty to hide the
  // choice. Each class is { date: "how it appears to students", code: "its class code" }, for example
  // { date: "Nov 9-13, 2026 (8:00 AM to 5:00 PM ET)", code: "D26-PMP-009" }. A plain "date" string still works but
  // has no code, so that student is flagged for staff to place in a class by hand.
  classDates: {
    // Open-enrollment classes, in date order. Add a class by adding a line; remove a class once it has started.
    // PMI asks us to say whether each class is a day or an evening class, so each PMP and CAPM date ends in (Day) or
    // (Evening). Codes that start with E are evening classes (Mon to Thu, 6:00 to 9:00 PM ET); codes that start with D are day classes.
    // "code" must be the class's Title in the SharePoint Courses list: it is how a website student lands on that
    // class's roster in the Hub and the Attendance Portal, and how the LMS knows the class start date.
    pmp: [
      { date: "Jan 11-15, 2027 (Day)", code: "D27-PMP-001" },
      { date: "Feb 1-18, 2027 (Evening)", code: "E27-TTC-P1" },
      { date: "Mar 8-12, 2027 (Day)", code: "D27-PMP-002" },
      { date: "Apr 12-16, 2027 (Day)", code: "D27-JCC-P1" },
      { date: "May 10-14, 2027 (Day)", code: "D27-PMP-003" },
      { date: "May 10-27, 2027 (Evening)", code: "E27-TTC-P2" },
      { date: "Jul 12-16, 2027 (Day)", code: "D27-PMP-004" },
      { date: "Aug 9-26, 2027 (Evening)", code: "E27-TTC-P3" },
      { date: "Sep 13-17, 2027 (Day)", code: "D27-PMP-005" },
      { date: "Oct 4-8, 2027 (Day)", code: "D27-JCC-P2" },
      { date: "Oct 11-28, 2027 (Evening)", code: "E27-TTC-P4" },
      { date: "Nov 15-19, 2027 (Day)", code: "D27-PMP-006" }
    ],
    capm: [
      { date: "Feb 8-11, 2027 (Day)", code: "D27-CAPM-001" },
      { date: "Apr 26-29, 2027 (Day)", code: "D27-CAPM-002" },
      { date: "Jun 7-10, 2027 (Day)", code: "D27-CAPM-003" },
      { date: "Aug 16-19, 2027 (Day)", code: "D27-CAPM-004" },
      { date: "Oct 18-21, 2027 (Day)", code: "D27-CAPM-005" },
      { date: "Dec 6-9, 2027 (Day)", code: "D27-CAPM-006" }
    ],
    cpmai: [],   // no dates yet
    practical: [
      { date: "Mar 16-18, 2027", code: "D27-PPM-001" },
      { date: "May 4-6, 2027", code: "D27-PPM-002" },
      { date: "Jul 27-29, 2027", code: "D27-PPM-003" },
      { date: "Nov 9-11, 2027", code: "D27-PPM-004" }
    ]
  },

  // Where students sign in.
  lmsUrl: "https://psi-pm.github.io/LMS/",
  lmsPrograms: {
    capm: "https://psi-pm.github.io/LMS/capm/",
    pmp: "https://psi-pm.github.io/LMS/pmp/",
    cpmai: "https://psi-pm.github.io/LMS/cpmai/",
    practical: "https://psi-pm.github.io/LMS/pdu/"   // Practical has no LMS content of its own: its students get the PDU program
  },

  // The eight self-paced PDU courses are sold by the LMS: Buy now opens a name-and-email form, then the LMS's own
  // Stripe payment page. These are the LMS course ids printed by supabase/lms_pdu_course_ids.sql (all 8 said ok on December 15, 2026).
  // A course with no LMS id here cannot take a payment. enabled: false turns this off.
  lmsPdu: { courses: {
    "pdu-wbs": "796dd69a-9ba3-655c-a6a9-39a9c9eb8c3c",
    "pdu-business-analysis": "ed646681-a058-0ecc-8175-58a27e401bef",
    "pdu-evm": "ccf1de91-6379-e981-bfeb-05cccb5b2f1d",
    "pdu-network": "bfd32283-7020-59ca-cef6-fc839cd14993",
    "pdu-ccpm": "c9146269-5003-5396-2673-b5b4a4ddb02e",
    "toc": "d2031b67-1e5a-e3a9-4554-d87f249695ba",
    "adv-scrum": "7118734d-1b24-3afe-bc1b-e7cced99105c",
    "psm": "f7c45082-0abb-d9b1-6b32-789ea3b77a5d",
    // Study guides are sold the same way. This id is set by books/capm_ebook.sql in the LMS.
    "book-capm-visual": "55a6dda5-2580-a51d-c211-d91d20aa6667",
    "book-pmp-study": "9b150da3-9d6b-c7d5-8dad-dffc359e2593",
    "book-pmp-visual": "4eda69c4-614c-4706-c7c4-4e3bb85c3139",
    "book-pmp-bundle": "22779ab0-f0dd-1129-1299-b2c9b3643185"
  } },

  // The 10% newsletter pop-up. Set enabled to false to switch it off everywhere.
  newsletter: { enabled: true, delaySeconds: 5, snoozeDays: 30 },

  // Your Supabase project. The key is the publishable (anon) key, which is safe in a public site.
  // Every function is deployed with "Enforce JWT verification" off, so the site works without it, but the key is sent
  // along anyway so the functions can be switched to JWT-on later without changing the site.
  supabaseUrl: "https://kxpjubgxqnsursqdpezc.supabase.co",
  supabaseKey: "sb_publishable_feQrzacLNrm4Wo4qA656qA_8v8MLD5D"
};
