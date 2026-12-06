// Reference data for Scam Check. Plain data only: the analyzer and the page read it, and
// the assistant reaches it through website_* tools, never through its instructions.

/**
 * Official domains, scam patterns and reporting channels used by the analyzer.
 */
export class ScamData {
  /**
   * Brands that scam messages often pretend to be, with the domains they really use.
   * "keys" are the words a lookalike domain borrows. Banks also get the RBI-reserved
   * ".bank.in" namespace and government bodies ".gov.in" / ".nic.in" (see RESERVED).
   */
  static BRANDS = [
    { name: "State Bank of India (SBI / YONO)", keys: ["sbi", "onlinesbi", "yono", "yonosbi"], domains: ["sbi.co.in", "onlinesbi.sbi", "sbi.bank.in", "sbicard.com"] },
    { name: "HDFC Bank", keys: ["hdfc", "hdfcbank"], domains: ["hdfcbank.com", "hdfc.bank.in"] },
    { name: "ICICI Bank", keys: ["icici", "icicibank"], domains: ["icicibank.com", "icici.bank.in"] },
    { name: "Axis Bank", keys: ["axisbank"], domains: ["axisbank.com", "axis.bank.in"] },
    { name: "Kotak Mahindra Bank", keys: ["kotak"], domains: ["kotak.com", "kotak.bank.in"] },
    { name: "Punjab National Bank", keys: ["pnb", "pnbindia", "netpnb"], domains: ["pnbindia.in", "netpnb.com", "pnb.bank.in"] },
    { name: "Bank of Baroda", keys: ["bankofbaroda", "bob", "bobibanking"], domains: ["bankofbaroda.in", "bankofbaroda.bank.in"] },
    { name: "Canara Bank", keys: ["canara", "canarabank"], domains: ["canarabank.com", "canarabank.bank.in"] },
    { name: "Union Bank of India", keys: ["unionbank", "unionbankofindia"], domains: ["unionbankofindia.co.in", "unionbankofindia.bank.in"] },
    { name: "Paytm", keys: ["paytm"], domains: ["paytm.com", "paytmbank.com"] },
    { name: "PhonePe", keys: ["phonepe"], domains: ["phonepe.com"] },
    { name: "Google Pay / Google", keys: ["google", "gpay", "googlepay"], domains: ["google.com", "google.co.in", "youtube.com", "g.co"] },
    { name: "NPCI / BHIM UPI", keys: ["npci", "bhim", "bhimupi"], domains: ["npci.org.in", "bhimupi.org.in"] },
    { name: "Amazon", keys: ["amazon", "amzn"], domains: ["amazon.in", "amazon.com", "amzn.in", "amzn.to"] },
    { name: "Flipkart", keys: ["flipkart"], domains: ["flipkart.com", "fkrt.it"] },
    { name: "IRCTC", keys: ["irctc"], domains: ["irctc.co.in"] },
    { name: "India Post", keys: ["indiapost", "speedpost"], domains: ["indiapost.gov.in"] },
    { name: "UIDAI / Aadhaar", keys: ["uidai", "aadhaar", "aadhar", "myaadhaar"], domains: ["uidai.gov.in"] },
    { name: "Income Tax Department", keys: ["incometax", "itrefund", "efiling"], domains: ["incometax.gov.in"] },
    { name: "EPFO", keys: ["epfo", "epfindia"], domains: ["epfindia.gov.in"] },
    { name: "Parivahan / e-Challan", keys: ["parivahan", "echallan", "challan"], domains: ["parivahan.gov.in"] },
    { name: "WhatsApp", keys: ["whatsapp"], domains: ["whatsapp.com", "wa.me"] },
    { name: "Airtel", keys: ["airtel"], domains: ["airtel.in", "airtel.com"] },
    { name: "Jio", keys: ["jio", "myjio"], domains: ["jio.com"] },
    { name: "BSNL", keys: ["bsnl"], domains: ["bsnl.co.in"] },
    { name: "Blue Dart", keys: ["bluedart"], domains: ["bluedart.com"] },
    { name: "Delhivery", keys: ["delhivery"], domains: ["delhivery.com"] },
    { name: "DTDC", keys: ["dtdc"], domains: ["dtdc.in", "dtdc.com"] },
    { name: "FedEx", keys: ["fedex"], domains: ["fedex.com"] },
    { name: "DHL", keys: ["dhl"], domains: ["dhl.com", "dhl.co.in"] },
    { name: "LIC", keys: ["lic", "licindia"], domains: ["licindia.in"] },
    { name: "Reserve Bank of India", keys: ["rbi"], domains: ["rbi.org.in"] },
    { name: "TRAI", keys: ["trai"], domains: ["trai.gov.in"] },
    { name: "Cyber Crime Portal", keys: ["cybercrime"], domains: ["cybercrime.gov.in"] },
  ];

  /**
   * Second-level suffixes, so that "sbi.co.in" is read as one registrable domain.
   */
  static SECOND_LEVEL = ["co.in", "gov.in", "nic.in", "org.in", "net.in", "ac.in", "edu.in", "res.in", "bank.in", "firm.in", "gen.in", "ind.in", "co.uk", "org.uk", "com.au", "co.za", "com.br"];

  /**
   * Namespaces only vetted organisations can register in India.
   */
  static RESERVED = [
    { suffix: "gov.in", who: "Indian government bodies" },
    { suffix: "nic.in", who: "Indian government bodies (NIC)" },
    { suffix: "bank.in", who: "RBI-regulated banks" },
  ];

  /**
   * Link shorteners hide where a link really goes.
   */
  static SHORTENERS = ["bit.ly", "tinyurl.com", "cutt.ly", "is.gd", "rb.gy", "shorturl.at", "t.ly", "ow.ly", "tiny.cc", "goo.su", "s.id", "rebrand.ly", "bitly.ws", "shorte.st", "v.gd", "t.co"];

  /**
   * Hosts where anyone can publish a page for free in minutes.
   */
  static FREE_HOSTS = ["blogspot.com", "weebly.com", "wixsite.com", "000webhostapp.com", "netlify.app", "vercel.app", "pages.dev", "web.app", "firebaseapp.com", "github.io", "glitch.me", "ngrok.io", "ngrok-free.app", "sites.google.com", "forms.gle", "framer.app", "webflow.io", "carrd.co", "godaddysites.com", "square.site"];

  /**
   * Top-level domains that are cheap and common in reported scam links.
   */
  static RISKY_TLDS = ["top", "xyz", "icu", "click", "live", "shop", "buzz", "rest", "cfd", "sbs", "cyou", "online", "site", "vip", "lol", "monster", "support", "quest", "bond", "zip", "mov", "win", "work", "loan", "fit", "gq", "tk", "ml", "cf", "ga"];

  /**
   * Top-level domains recognised when a domain is written without http:// or www.
   */
  static BARE_TLDS = ["com", "in", "net", "org", "co", "info", "io", "app", "me", "ly", "gl", "to", "id", "cc", "at", "gd", "it", "uk", "us", "dev", "sbi"].concat(ScamData.RISKY_TLDS);

  /**
   * Country calling codes, for naming where an international number is from.
   */
  static COUNTRY_CODES = {
    "1": "USA/Canada", "7": "Russia/Kazakhstan", "44": "UK", "60": "Malaysia", "62": "Indonesia", "63": "Philippines",
    "66": "Thailand", "84": "Vietnam", "86": "China", "92": "Pakistan", "94": "Sri Lanka", "95": "Myanmar",
    "212": "Morocco", "234": "Nigeria", "254": "Kenya", "855": "Cambodia", "856": "Laos", "880": "Bangladesh",
    "971": "UAE", "977": "Nepal",
  };

  /**
   * UPI handles that belong to well-known payment apps. A handle is the part after "@".
   */
  static UPI_HANDLES = ["ybl", "ibl", "axl", "okaxis", "okhdfcbank", "okicici", "oksbi", "paytm", "ptyes", "ptaxis", "pthdfc", "ptsbi", "apl", "upi", "sbi", "icici", "hdfcbank", "axisbank", "kotak", "barodampay", "pnb", "unionbank", "cnrb", "jio", "airtel", "fbl", "freecharge", "slice", "yapl", "naviaxis", "waicici", "wahdfcbank", "superyes", "abfspay", "idfcbank", "indus", "federal", "rbl", "yesbank", "aubank", "kmbl", "boi", "cbin", "ikwik", "mbk", "timecosmos", "axisb", "pingpay", "goaxb", "dbs", "hsbc", "sc", "citi", "idbi", "equitas", "jupiteraxis", "fam", "postbank"];

  /**
   * Common scam scripts in India. Each has the phrases that give it away, how strongly
   * it points to a scam, why, and what to do instead. Phrases are matched as lowercase
   * substrings or regular expressions on the message.
   */
  static PATTERNS = [
    {
      id: "digital_arrest",
      name: "Fake police / CBI / customs ('digital arrest')",
      weight: 45,
      phrases: ["digital arrest", "arrest warrant", "money laundering", "narcotics", "cbi officer", "ed officer", "enforcement directorate", "mumbai police", "cyber police", "customs officer", "drugs were found", "illegal items", "fir has been registered", "case has been registered", "supreme court", "video call verification", "stay on video call", "do not disconnect the call", "rbi verification account", "safe account"],
      why: "No police, CBI, ED, customs or court in India arrests anyone over a video call or asks for money to be moved to a 'safe' or 'verification' account.",
      advice: ["End the call. A real agency sends a written notice, not a video call.", "Do not move money to any 'verification' or 'safe' account.", "Report the number on Sanchar Saathi (Chakshu), and call 1930 if you have paid."],
    },
    {
      id: "kyc_block",
      name: "KYC / account-block threat",
      weight: 35,
      phrases: ["kyc", "pan update", "pan card update", "pan not linked", "account will be blocked", "account will be suspended", "account has been blocked", "account is blocked", "account suspended", "yono", "reward points expire", "update your details", "re-kyc", "netbanking blocked", "khata band"],
      why: "Banks do not send links or numbers over SMS or WhatsApp asking you to update KYC or PAN to avoid a block.",
      advice: ["Do not open the link. Update KYC only in your bank's own app or at a branch.", "Call the number printed on your card or passbook if you are unsure."],
    },
    {
      id: "electricity_cutoff",
      name: "Electricity disconnection threat",
      weight: 35,
      phrases: ["electricity", "power will be disconnected", "power supply will be", "bijli", "electricity officer", "bill was not updated", "last month bill", "light will be cut", "disconnected tonight", "connection will be cut"],
      why: "Power companies do not threaten same-night disconnection by SMS with a personal mobile number to call.",
      advice: ["Do not call the number in the message.", "Check your bill status on your power company's official website or app."],
    },
    {
      id: "courier_parcel",
      name: "Parcel / courier problem",
      weight: 25,
      phrases: ["parcel", "courier", "shipment", "package is held", "delivery failed", "delivery attempt", "address is incomplete", "incomplete address", "redelivery", "customs duty", "warehouse", "your package"],
      why: "Fake delivery messages ask for a small 'redelivery' or 'customs' fee to steal card or UPI details.",
      advice: ["Track the parcel only in the courier's or shop's own app.", "Never pay a 'redelivery' fee through a link in a message."],
    },
    {
      id: "job_task",
      name: "Part-time job / online task",
      weight: 35,
      phrases: ["part time", "part-time", "work from home", "daily income", "daily salary", "earn rs", "earn ₹", "per day", "like videos", "like youtube", "rate hotels", "google reviews", "prepaid task", "simple task", "telegram", "hr manager", "commission", "recharge your account", "vip task"],
      why: "'Task' jobs pay small amounts first, then ask you to deposit money for bigger tasks that never pay out.",
      advice: ["A real employer never asks you to pay to work.", "Stop paying 'deposits', 'taxes' or 'withdrawal fees'. More money will not unlock what you paid."],
    },
    {
      id: "investment",
      name: "Investment / trading tips",
      weight: 35,
      phrases: ["guaranteed return", "guaranteed profit", "double your money", "stock tips", "trading group", "ipo allotment", "vip group", "crypto", "usdt", "forex", "returns daily", "high returns", "institutional account", "block trade"],
      why: "Nobody can guarantee market returns. Fake trading apps show profits you can never withdraw.",
      advice: ["Check that an adviser is registered with SEBI before you invest.", "Do not install trading apps sent through WhatsApp or Telegram groups."],
    },
    {
      id: "prize_lottery",
      name: "Prize, lottery or lucky draw",
      weight: 30,
      phrases: ["lottery", "lucky draw", "you have won", "you won", "winner", "kbc", "prize money", "gift voucher", "claim your reward", "claim now", "jackpot", "inaam"],
      why: "You cannot win a draw you did not enter, and real prizes never need a 'processing fee'.",
      advice: ["Ignore it. Do not pay any fee or tax to 'release' a prize."],
    },
    {
      id: "upi_collect",
      name: "UPI 'receive money' trick",
      weight: 40,
      phrases: ["receive money", "to receive", "approve the request", "collect request", "enter your upi pin", "enter upi pin", "scan to receive", "refund will be credited", "cashback credited", "sent you a request", "accept the payment"],
      why: "You never need to scan a QR code or enter your UPI PIN to receive money. A PIN only ever sends money out.",
      advice: ["Decline any collect request you did not expect.", "Never enter your UPI PIN to 'receive' a payment or refund."],
    },
    {
      id: "otp_request",
      name: "Asks for an OTP or code",
      weight: 40,
      phrases: ["share the otp", "share otp", "tell me the otp", "send the otp", "otp received", "verification code", "6 digit code", "6-digit code", "code you received", "share the code"],
      why: "An OTP is your signature for one payment or login. Anyone who asks for it is trying to use it.",
      advice: ["Never share an OTP, even with someone who says they are from your bank."],
    },
    {
      id: "remote_access",
      name: "Install an app / share your screen",
      weight: 40,
      phrases: ["anydesk", "teamviewer", "quicksupport", "rustdesk", "airdroid", "screen share", "share your screen", "install this app", "download this app", ".apk", "apk file", "customer support app"],
      why: "Screen-sharing apps and APK files let a stranger watch your OTPs and control your phone.",
      advice: ["Do not install apps from links or APK files. Use the Play Store or App Store only.", "If you installed one, turn on airplane mode, uninstall it and change your banking passwords from another device."],
    },
    {
      id: "telecom_threat",
      name: "SIM / mobile number block threat",
      weight: 35,
      phrases: ["sim will be blocked", "sim card will be blocked", "number will be blocked", "number will be deactivated", "mobile number will be disconnected", "press 9", "press 1", "illegal activity from your number", "trai"],
      why: "TRAI does not call people to disconnect their numbers, and recorded 'press 9' calls about a block are a known scam.",
      advice: ["Hang up. Check with your operator's official app or store.", "Report the call on Sanchar Saathi (Chakshu)."],
    },
    {
      id: "loan_app",
      name: "Instant loan offer",
      weight: 25,
      phrases: ["instant loan", "pre-approved loan", "preapproved loan", "loan approved", "no cibil", "without documents", "loan in 5 minutes", "processing fee"],
      why: "Illegal loan apps take an upfront fee or your contacts and photos, then harass you.",
      advice: ["Borrow only from lenders listed with the RBI or their bank partners.", "Never pay a 'processing fee' before a loan is paid out."],
    },
    {
      id: "family_emergency",
      name: "Family emergency from a new number",
      weight: 30,
      phrases: ["new number", "my phone is broken", "this is my new", "hi mum", "hi mom", "hi papa", "accident", "in hospital", "urgent help", "send money urgently", "don't call", "cannot talk right now"],
      why: "Scammers pose as a relative with a 'new number' and an emergency so you pay before checking.",
      advice: ["Call the person on the number you already have for them before paying anything."],
    },
    {
      id: "traffic_challan",
      name: "Traffic fine / e-challan",
      weight: 30,
      phrases: ["challan", "traffic fine", "traffic violation", "pay your fine", "vehicle number", "rto"],
      why: "Fake e-challan links copy the government payment page to steal card details.",
      advice: ["Check challans only on the official Parivahan e-Challan site, by typing the address yourself."],
    },
    {
      id: "tax_refund",
      name: "Tax refund",
      weight: 30,
      phrases: ["income tax refund", "it refund", "tax refund", "itr refund"],
      why: "The Income Tax Department pays refunds straight to your bank account and never asks you to open a link to claim one.",
      advice: ["Check refund status only on incometax.gov.in after logging in yourself."],
    },
  ];

  /**
   * Tone that pushes people to act before they think. Matched like PATTERNS.
   */
  static PRESSURE = [
    { id: "urgency", name: "Urgency", weight: 10, phrases: ["immediately", "urgent", "within 24 hours", "within 2 hours", "today itself", "tonight", "last chance", "last warning", "final notice", "act now", "expires today", "turant", "jaldi"] },
    { id: "threat", name: "Threat or penalty", weight: 10, phrases: ["blocked", "suspended", "legal action", "penalty", "arrest", "will be cut", "disconnected", "deactivated", "court"] },
    { id: "secrecy", name: "Asks you to keep it secret", weight: 15, phrases: ["do not tell", "don't tell", "keep this confidential", "do not inform", "don't inform", "secret", "do not share this with"] },
    { id: "sensitive", name: "Asks for secret details", weight: 20, phrases: ["upi pin", "atm pin", "cvv", "password", "card number", "aadhaar number", "pan number", "net banking id", "mpin", "login id"] },
    { id: "payment", name: "Asks you to pay", weight: 10, phrases: ["pay rs", "pay ₹", "pay now", "transfer", "deposit", "fee of", "registration fee", "processing fee", "send money", "make payment"] },
  ];

  /**
   * Where to report, and when. Each channel is an official Indian service.
   */
  static CHANNELS = [
    { id: "helpline_1930", name: "National Cyber Crime Helpline 1930", contact: "Call 1930", link: "https://cybercrime.gov.in", when: "You lost money or shared bank details. Call at once: the sooner it is reported, the better the chance the money can be held." },
    { id: "cybercrime_portal", name: "National Cyber Crime Reporting Portal", contact: "cybercrime.gov.in", link: "https://cybercrime.gov.in", when: "File a written complaint for any cyber fraud, harassment or account misuse. Note the acknowledgement number." },
    { id: "chakshu", name: "Sanchar Saathi - Chakshu", contact: "sancharsaathi.gov.in", link: "https://sancharsaathi.gov.in", when: "You got a suspected fraud call, SMS or WhatsApp message but lost nothing. Reporting helps get the number blocked." },
    { id: "bank", name: "Your bank's official helpline", contact: "Number on your card, passbook or official app", link: "", when: "Money left your account, or you shared a card number, PIN or OTP. Ask the bank to block the card or freeze the account and note the complaint number." },
    { id: "ceir", name: "Sanchar Saathi - block a lost or stolen phone (CEIR)", contact: "sancharsaathi.gov.in", link: "https://sancharsaathi.gov.in", when: "Your phone was lost or stolen. Block it with a copy of the police complaint." },
    { id: "uidai", name: "UIDAI (Aadhaar) helpline 1947 and myAadhaar", contact: "Call 1947", link: "https://myaadhaar.uidai.gov.in", when: "Your Aadhaar number or biometrics may be misused. Lock biometrics in myAadhaar or the mAadhaar app." },
    { id: "dnd_1909", name: "TRAI Do Not Disturb (1909)", contact: "SMS or call 1909, or the TRAI DND app", link: "https://trai.gov.in", when: "You keep getting unwanted promotional calls or SMS." },
    { id: "rbi_cms", name: "RBI Complaint Management System", contact: "cms.rbi.org.in", link: "https://cms.rbi.org.in", when: "You complained to your bank and it did not reply within 30 days, or you are not satisfied with its reply." },
    { id: "cert_in", name: "CERT-In (organisations)", contact: "incident@cert-in.org.in", link: "https://www.cert-in.org.in", when: "A company or institution faced a cyber security incident. Organisations must report certain incidents within 6 hours." },
  ];

  /**
   * What to keep before reporting. Police and banks ask for these.
   */
  static EVIDENCE = [
    "Screenshots of the message or chat, showing the sender's number or name and the time.",
    "The sender's phone number, UPI ID, link or email, copied as text.",
    "For money sent: the transaction ID (UTR / reference number), date, time, amount and the bank SMS.",
    "Any app you were asked to install, and the screen it showed (do not open it again).",
    "Your complaint numbers: from 1930, the cyber crime portal and your bank.",
  ];

  /**
   * Example messages for trying the page. All of them are invented for this demo: the
   * numbers, links and handles are not real.
   */
  static SAMPLES = [
    { id: "kyc", label: "Bank KYC block", text: "Dear Customer, your SBI YONO account will be blocked today due to pending PAN update. Update KYC immediately: http://sbi-yono-kyc.top/update to avoid suspension." },
    { id: "power", label: "Electricity cut-off", text: "Dear consumer your electricity power will be disconnected tonight at 9.30pm because your last month bill was not updated. Please immediately contact our electricity officer 9876501234. Thank you" },
    { id: "job", label: "Part-time job", text: "Hello! We are hiring for part time work from home. Just like YouTube videos and earn Rs 3000 per day. Contact our HR manager on Telegram or WhatsApp +84 912 345 678. Limited seats, join today!" },
    { id: "parcel", label: "Courier with drugs", text: "This is FedEx. A parcel in your name with illegal items was seized by customs. Press 9 to speak to the Mumbai Police CBI officer. Stay on video call verification or an arrest warrant will be issued. Do not tell anyone." },
    { id: "refund", label: "UPI refund", text: "Your refund of Rs 4,999 is ready. To receive money approve the request from refund.desk01@ybl and enter your UPI PIN. Visit bit.ly/refund-claim-now" },
  ];
}
