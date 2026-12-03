/* ============================================================================
   FLAPPY BILLY: MILESTONES
   The pillars are built straight from the main site's timeline (../data.js),
   in the same order, so the game always matches the website. Add, remove or
   reorder entries in data.js and the game follows. After the last one comes
   the door to the contact details.

   Below are game-only tweaks, keyed by the entry's id in data.js:
   SIGN  : shorter text for the pillar sign (the card still shows the full title)
   THEME : pillar style, one of "school", "uni", "events", "business", "finance"
           (anything not listed gets a sensible default from its tag/chapter)
============================================================================ */
(() => {
  const SIGN = {
    born: "Born in Dublin",
    harold: "Harold School",
    willow: "Willow Park",
    blackrock: "Blackrock College",
    rugby: "Rugby",
    "injury-1": "Injury #1",
    warehouse: "Warehouse Shifts",
    "roots-server": "Roots Healthfood",
    "injury-2": "Injury #2",
    prestigehair: "PrestigeHair.Co",
    coffee: "Running the Shop",
    "fifth-year-exams": "5th Year Exams",
    "lock-in": "The Lock In",
    "leaving-cert": "613 Points",
    trinity: "Trinity College",
    "tes-participant": "Joined TES",
    tutor: "Tutoring",
    ecom: "E-com Store",
    smf: "Trinity SMF",
    elphinstone: "M&A Research",
    vcic: "Head of VCIC",
    "ecom-stop": "Store Paused",
    promoter: "Event Promoter",
    "single-honours": "Single Honours Econ",
    otto: "Building Otto",
  };

  const THEME = {
    trinity: "uni",
    "tes-participant": "uni",
    "single-honours": "uni",
    smf: "finance",
    elphinstone: "finance",
    vcic: "finance",
    promoter: "events",
  };

  const SCHOOL_CHAPTERS = ["early", "willow", "blackrock", "lockin"];
  const defaultTheme = (e) =>
    e.tag === "Business" ? "business" : SCHOOL_CHAPTERS.includes(e.chapter) ? "school" : "uni";

  const site = window.SITE;
  const entries = site && Array.isArray(site.entries) ? site.entries : [];

  // Age at each milestone, from the birth date in data.js
  const parse = (d) => { const [y, m = 1, day = 1] = String(d).split("-").map(Number); return new Date(y, m - 1, day); };
  const born = parse((site && site.person && site.person.born) || "2006-04-06");
  const ageAt = (d) => {
    const t = parse(d);
    let a = t.getFullYear() - born.getFullYear();
    if (t.getMonth() < born.getMonth() || (t.getMonth() === born.getMonth() && t.getDate() < born.getDate())) a--;
    return Math.max(0, a);
  };
  window.BORN = born;

  window.MILESTONES = entries
    .filter((e) => e && e.type !== "twist" && e.title)
    .map((e) => ({
      id: e.id,
      age: ageAt(e.date),
      year: String(e.date || "").slice(0, 4),
      sign: SIGN[e.id] || e.title,
      title: e.title,
      description: e.summary || "",
      theme: e.theme || THEME[e.id] || defaultTheme(e),
    }));

  // Contact details for the door at the end
  window.CONTACT = (site && site.links) || {};
})();
