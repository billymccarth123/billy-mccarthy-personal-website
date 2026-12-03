/* ============================================================================
   ALL SITE CONTENT LIVES HERE. Edit this file, save, refresh. No code needed.

   Placeholders: write or anywhere in a text field
   and it shows up highlighted on the site so you can spot it. Search this file
   for "TBC" to find everything that still needs filling in.

   Dates: "YYYY", "YYYY-MM" or "YYYY-MM-DD".
   approx: true  -> shows "c." (circa) next to the date (estimated, not confirmed).
   source: "linkedin" -> date/role came from LinkedIn (just a note for you).

   Photos: drop an image in /photos and set  photo: "photos/your-file.jpg"
   on any entry. Leave it as null for no photo.

   Tags must be one of: Life, Education, Sport, Business, Societies
============================================================================ */

window.SITE = {
  person: {
    name: "Billy McCarthy",
    firstName: "Billy",
    born: "2006-04-06",
    city: "Dublin",
    // Lines the hero typewriter cycles through
    typewriter: [
      "Economics student",
      "Founder",
      "Builder",
      "Former coffee shop manager",
      "Ex rugby player",
      "Head of VCIC at TES",
      "Building Otto",
    ],
    intro:
      "Born and raised in Dublin. Got knocked down a few times, locked in, and now I build things. Scroll down, this is the whole story.",
    // The "product spec sheet" in the hero: [label, value]
    spec: [
      ["Origin", "Dublin, Ireland"],
      ["Edition", "6 April 2006"],
      ["Status", "In production: Otto"],
    ],
  },

  links: {
    linkedin: "https://www.linkedin.com/in/billy-mccarthy-a7ab07295/",
    email: "mccartwi@tcd.ie",
    instagram: "", // e.g. "https://instagram.com/yourhandle"
    otto: "", // Otto's website, if there is one
  },

  // The strip under the hero. value: null shows the placeholder text instead.
  stats: [
    { value: 613, label: "Leaving Cert points", sub: "99th percentile" },
    { value: 100000, prefix: "€", suffix: "+", label: "revenue generated, 2026 to date" },
    { value: 3, label: "ventures started", sub: "PrestigeHair.Co · e-com store · Otto" },
    { value: 2, label: "societies joined", sub: "TES · Trinity SMF" },
  ],

  // Order here = order on the page. mood colours drive the whole page's tint.
  chapters: [
    { id: "early", title: "Early Years", kicker: "2006 →", mood: { accent: "#ffb347", accent2: "#ff7a59" } },
    { id: "willow", title: "Willow Park", kicker: "The transfer", mood: { accent: "#5ee6a0", accent2: "#2bb673" } },
    { id: "blackrock", title: "Blackrock", kicker: "Rugby, injuries, too many jobs", mood: { accent: "#6aa8ff", accent2: "#3a5bd9" } },
    { id: "lockin", title: "The Lock In", kicker: "The comeback", mood: { accent: "#ff3b3b", accent2: "#ff8a00" } },
    { id: "trinity", title: "Trinity", kicker: "Choosing hard", mood: { accent: "#b48cff", accent2: "#6c4bff" } },
    { id: "building", title: "Building", kicker: "Making things", mood: { accent: "#c6ff3d", accent2: "#20d38b" } },
    { id: "now", title: "Now", kicker: "December 2026", mood: { accent: "#ffd23d", accent2: "#ff6a3d" } },
  ],

  entries: [
    // ---------------------------------------------------------------- EARLY YEARS
    {
      id: "born",
      chapter: "early",
      date: "2006-04-06",
      title: "Born in Dublin",
      emoji: "👶",
      tag: "Life",
      summary: "6 April 2006. Dublin born, Dublin raised, never left.",
      story:
        "Billy (William) McCarthy. I've lived in Dublin my whole life. Everything on this page happened within a few miles of where it started.",
      photo: null,
    },
    {
      id: "harold",
      chapter: "early",
      date: "2011-09",
      approx: true,
      title: "The Harold School, Glasthule",
      emoji: "🎒",
      tag: "Education",
      summary: "Primary school, round one. Where it all kicked off.",
      story:
        "Started primary school at the Harold School in Glasthule.",
      photo: null,
    },

    // ---------------------------------------------------------------- WILLOW PARK
    {
      id: "willow",
      chapter: "willow",
      date: "2016-09",
      approx: true,
      title: "Transfer window: Willow Park",
      emoji: "🔁",
      tag: "Education",
      summary: "Moved to Willow Park in 4th class. New school, new crew, same me.",
      story:
        "In 4th class I moved from the Harold School to Willow Park.",
      photo: null,
    },

    // ---------------------------------------------------------------- BLACKROCK
    {
      id: "blackrock",
      chapter: "blackrock",
      date: "2019-09",
      approx: true,
      title: "Blackrock College",
      emoji: "🏫",
      tag: "Education",
      summary: "Up to Blackrock for secondary school.",
      story: "Secondary school at Blackrock College. Big school, big expectations, and a lot of rugby.",
      photo: null,
    },
    {
      id: "rugby",
      chapter: "blackrock",
      date: "2019-09",
      approx: true,
      title: "Rugby at Blackrock",
      emoji: "🏉",
      tag: "Sport",
      summary: "At Blackrock, rugby isn't a hobby. It's the weather.",
      story:
        "Played rugby at Blackrock, right up until injuries took it away.",
      photo: null,
    },
    {
      id: "injury-1",
      chapter: "blackrock",
      date: "2022-09",
      approx: true,
      title: "Injury #1",
      emoji: "🩼",
      tag: "Sport",
      summary: "4th year. First big injury. Sidelined.",
      story: "In 4th year I picked up my first big injury.",
      photo: null,
    },
    {
      id: "warehouse",
      chapter: "blackrock",
      date: "2022-10",
      source: "linkedin",
      title: "Warehouse shifts at Gablestone Partners",
      emoji: "📦",
      tag: "Business",
      summary: "First proper job. Part time, on site in Sandyford, Oct 2022 to Apr 2024.",
      story:
        "Warehouse Labourer at Gablestone Partners in Sandyford, part time, from October 2022 to April 2024. Not glamorous, but it's where the work ethic started showing up.",
      photo: null,
    },
    {
      id: "roots-server",
      chapter: "blackrock",
      date: "2023-05",
      source: "linkedin",
      title: "Food Server at Roots Healthfood",
      emoji: "🥗",
      tag: "Business",
      summary: "Started on the floor in Monkstown. May 2023.",
      story:
        "Joined Roots Healthfood in Monkstown as a Food Server in May 2023, part time. A year later I was running the place.",
      photo: null,
    },
    {
      id: "injury-2",
      chapter: "blackrock",
      date: "2023-09",
      approx: true,
      title: "Injury #2. Final whistle.",
      emoji: "🛑",
      tag: "Sport",
      summary: "5th year. Second big injury. That was rugby done.",
      story:
        "A year after the first one, another big injury. Two serious injuries in two years forced me to stop playing rugby for good.",
      photo: null,
    },
    {
      id: "prestigehair",
      chapter: "blackrock",
      date: "2024-02",
      source: "linkedin",
      title: "Founded PrestigeHair.Co",
      emoji: "💈",
      tag: "Business",
      summary: "Venture #1. Premium hair styling products, started in 5th year.",
      story:
        "Founded PrestigeHair.Co, a Dublin based business selling premium hair styling products. Ran it from February 2024 to October 2025, alongside school, a warehouse job and a shop.",
      photo: null,
    },
    {
      id: "coffee",
      chapter: "blackrock",
      date: "2024-04",
      source: "linkedin",
      title: "Running a coffee shop at 18",
      emoji: "☕",
      tag: "Business",
      summary: "Operations Manager at Roots Healthfood. Basically a full time job.",
      story:
        "Went from Food Server to Operations Manager at Roots Healthfood, a role I held from April 2024 to September 2026. In 5th year it was basically a full time job on top of school. Great for learning how a business actually runs. Less great for school.",
      photo: null,
    },
    {
      id: "fifth-year-exams",
      chapter: "blackrock",
      date: "2024-06",
      approx: true,
      title: "5th year exams: a disaster",
      emoji: "📉",
      tag: "Education",
      summary: "Failed almost every exam. Turns out two jobs, a brand and 5th year don't mix.",
      story:
        "Warehouse shifts, a hair brand, managing a shop, and 5th year on top. It went exactly how you'd expect: I failed almost every exam that year. One year out from the Leaving Cert, things did not look good.",
      photo: null,
    },

    // ---------------------------------------------------------------- THE LOCK IN
    // type: "twist" is the full screen plot twist transition. Keep it first in this chapter.
    {
      id: "twist",
      chapter: "lockin",
      type: "twist",
      before: { kicker: "5th year report", lines: ["F", "F", "F", "F", "…you get the idea"] },
      after: { kicker: "Plot twist", headline: "I locked in." },
    },
    {
      id: "lock-in",
      chapter: "lockin",
      date: "2024-09",
      approx: true,
      title: "6th year: the lock in",
      emoji: "🔒",
      tag: "Education",
      summary: "Decided to lock in. Phone down, head down.",
      story:
        "After 5th year I made a call: this year I'm locking in.",
      photo: null,
    },
    {
      id: "leaving-cert",
      chapter: "lockin",
      date: "2025-08",
      approx: true,
      title: "613 points",
      emoji: "🎯",
      tag: "Education",
      summary: "99th percentile. From failing almost everything to the top 1% in one year.",
      story:
        "Leaving Cert results day. 613 points, 99th percentile. A year earlier I'd failed almost every exam. Turns out the comeback is always better than the setup.",
      special: { type: "counter", value: 613, label: "Leaving Cert points", confetti: true },
      photo: null,
    },

    // ---------------------------------------------------------------- TRINITY
    {
      id: "trinity",
      chapter: "trinity",
      date: "2025-09",
      approx: true,
      title: "Trinity: Maths & Economics",
      emoji: "🎓",
      tag: "Education",
      summary: "Could've done BESS or Commerce. Picked Maths and Economics because I wanted a challenge.",
      story:
        "With 613 points the obvious moves were BESS or Commerce. I skipped both and chose Maths and Economics at Trinity College Dublin, because I wanted a challenge. I got one.",
      photo: null,
    },
    {
      id: "tes-participant",
      chapter: "trinity",
      date: "2025-09",
      source: "linkedin",
      title: "Joined TES",
      emoji: "💡",
      tag: "Societies",
      summary: "Trinity Entrepreneurial Society. Participant, Sep 2025 to Apr 2026.",
      story:
        "Joined TES, the Trinity Entrepreneurial Society, as a participant in my first semester. Stuck around: by April I was running its Venture Capital Investment Competition.",
      photo: null,
    },
    {
      id: "tutor",
      chapter: "trinity",
      date: "2025-10",
      source: "linkedin",
      title: "Maths & Economics Tutor",
      emoji: "📐",
      tag: "Business",
      summary: "Self-employed tutoring, Oct 2025 to Jul 2026.",
      story:
        "Tutored Maths and Economics on a self-employed basis from October 2025 to July 2026. Teaching it is the fastest way to find out if you actually understand it.",
      photo: null,
    },

    // ---------------------------------------------------------------- BUILDING
    {
      id: "ecom",
      chapter: "building",
      date: "2025-09",
      source: "linkedin",
      title: "Co-founded an e-commerce store",
      emoji: "🛒",
      tag: "Business",
      summary: "First year of college. Fell in love with building. Scaled it past €20k.",
      story:
        "In first year I fell in love with building things. Co-founded an e-commerce store from scratch: product, store, ads, all of it. Ran it from September 2025 to April 2026 and generated over €20,000 in revenue.",
      special: { type: "counter", value: 20000, prefix: "€", suffix: "+", label: "revenue" },
      photo: null,
    },
    {
      id: "smf",
      chapter: "building",
      date: "2026-01",
      source: "linkedin",
      title: "Quant Trading Analyst, Trinity SMF",
      emoji: "📈",
      tag: "Societies",
      summary: "Trinity Student Managed Fund. Jan 2026 to Oct 2026.",
      story:
        "Quant Trading Analyst at the Trinity Student Managed Fund from January to October 2026. The Maths part of Maths and Econ, put to work.",
      photo: null,
    },
    {
      id: "elphinstone",
      chapter: "building",
      date: "2026-02",
      source: "linkedin",
      title: "M&A Research, Elphinstone",
      emoji: "🔎",
      tag: "Business",
      summary: "Consumer & Retail + Energy & Natural Resources. Feb 2026 to now.",
      story:
        "M&A research at Elphinstone Research Group, covering Consumer & Retail and Energy & Natural Resources, since February 2026.",
      photo: null,
    },
    {
      id: "vcic",
      chapter: "building",
      date: "2026-04",
      source: "linkedin",
      title: "Head of VCIC at TES",
      emoji: "🏆",
      tag: "Societies",
      summary: "Running the Venture Capital Investment Competition. Apr 2026 to now.",
      story:
        "From participant to running the show: Head of VCIC (Venture Capital Investment Competition) at TES since April 2026.",
      photo: null,
    },
    {
      id: "ecom-stop",
      chapter: "building",
      date: "2026-04",
      source: "linkedin",
      title: "Hit pause on the store",
      emoji: "⏸️",
      tag: "Business",
      summary: "Maths and Econ ate my time. No time to make ads means no brand.",
      story:
        "The course was so demanding I didn't have time to keep producing ads, and without ads an e-commerce brand stalls. So in April 2026 I stopped it. Remember this bit, it comes back.",
      photo: null,
    },
    {
      id: "promoter",
      chapter: "building",
      date: "2026-05",
      source: "linkedin",
      title: "Event Promoter: Finalè & Langers Wednesdays",
      emoji: "🎟️",
      tag: "Business",
      summary: "Filling rooms on a Wednesday. May 2026 to now.",
      story: "Event promoter for Finalè and Langers Wednesdays since May 2026. Turns out selling a night out is just marketing with better music.",
      photo: null,
    },
    {
      id: "single-honours",
      chapter: "building",
      date: "2026-09",
      approx: true,
      title: "Dropped Maths. Single Honours Economics.",
      emoji: "↔️",
      tag: "Education",
      summary: "Traded some maths for the time to build something real.",
      story:
        "I dropped Maths and moved to Single Honours Economics. Not to make life easier: to make room to build something real while still in college.",
      photo: null,
    },

    // ---------------------------------------------------------------- NOW
    {
      id: "otto",
      chapter: "now",
      date: "2026-11",
      source: "linkedin",
      title: "Building Otto",
      emoji: "🤖",
      tag: "Business",
      summary: "An AI ad agency, in the TES Incubator. Making ads is what stopped my last brand. Now I'm fixing that.",
      story:
        "Otto is an AI ad agency, and since November 2026 it's in Phase 2 of the TES Incubator Program. The thing that stopped my e-commerce store was not having the time to keep producing ads. Otto is built to fix exactly that.",
      photo: null,
    },
  ],

  // The final "Now" section at the bottom of the page
  now: {
    headline: "Right now: building Otto.",
    body:
      "Otto is an AI ad agency, currently in Phase 2 of the TES Incubator. I'm studying Economics at Trinity and building Otto alongside it. If you run a brand and making ads is eating your time, I've been there. Let's talk.",
  },

  // "Why you should hire me": the pitch deck at the end of the page.
  // Slide types: cover, statement, numbers, columns, story, ask. Every claim here is on the CV or the timeline.
  pitch: [
    {
      type: "cover",
      kicker: "The pitch",
      title: "Billy <em>McCarthy.</em>",
      sub: "Economics at Trinity. Founder, operator, promoter. The case for hiring me, in seven slides.",
    },
    {
      type: "statement",
      kicker: "The short version",
      title: "I start things, I run things, and I <em>turn things around.</em>",
      points: [
        "Founded a hair product brand in 5th year and got it into 3 local barbershops.",
        "Ran a coffee shop's operations at 18, while still in school.",
        "Went from failing almost every exam to the top 1% in the Leaving Cert in one year.",
      ],
    },
    {
      type: "numbers",
      kicker: "Traction",
      title: "The numbers so far",
      items: [
        { value: "€100k+", label: "revenue generated, 2026 to date" },
        { value: "€20k+", label: "e-commerce revenue in a single month" },
        { value: "4 / 6", label: "events sold out over the summer" },
        { value: "613", label: "Leaving Cert points, 99th percentile" },
      ],
    },
    {
      type: "columns",
      kicker: "Range",
      title: "Finance, operations and sales, <em>already.</em>",
      columns: [
        { head: "Finance", items: ["Quant Trading Analyst, Trinity Student Managed Fund", "M&A research at Elphinstone: reports on the L'Oréal and Mitsubishi mergers", "Head of the Venture Capital Investment Competition at TES"] },
        { head: "Operations", items: ["Operations Manager at Roots Healthfood: staff, suppliers, health and safety", "Balanced running the café with school", "Warehouse shifts at Gablestone Partners"] },
        { head: "Commercial", items: ["Event promoter for Finalè and Langers Wednesdays", "Landed sponsors: X-Lite, Jack Daniel's, Skiddle, Velo", "Negotiate DJ fees directly with booking managers"] },
      ],
    },
    {
      type: "story",
      kicker: "Proof I can turn it around",
      before: { label: "5th year", value: "Failed almost every exam", note: "Two jobs, a brand and school didn't mix." },
      after: { label: "6th year", value: "613 points", note: "Phone down, head down. Top 1% in one year." },
    },
    {
      type: "statement",
      kicker: "Proof I learn from what breaks",
      title: "My store stalled because I couldn't make ads fast enough. <em>So I'm building the fix.</em>",
      points: [
        "Co-founded an e-commerce store and scaled it past €20k using Meta ads, email and SMS flows.",
        "Paused it when Maths and Economics left no time to make ads.",
        "Now building Otto, an AI ad agency, in Phase 2 of the TES Incubator.",
      ],
    },
    {
      type: "ask",
      kicker: "The ask",
      title: "Let's <em>talk.</em>",
      sub: "If you want someone who takes ownership, moves fast and learns on the job, I'd love to hear from you.",
    },
  ],
};
