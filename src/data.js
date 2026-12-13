export const FOOD_STRUCTURE = {
  Meat: {
    proteins: ["Chicken","Ribs","Brisket","Pork","Sausage / Hot Links","Fish","Shrimp","Turkey","Lamb","Oxtail","Crab","Burgers"],
    cookMethods: ["Grilled","Fried","Smoked","Baked","Boiled","Stewed","Jerk","Blackened","Roasted","Steamed"],
  },
  Sides: {
    items: ["Mac & Cheese","Potato Salad","Baked Beans","Collard Greens","Coleslaw","Corn on the Cob","Candied Yams","Rice","Black-Eyed Peas","Pasta Salad","Cabbage","Fried Okra"],
    styles: ["Baked","Fried","Boiled","Sauteed","Raw / Fresh","Slow Cooked","Creamy","Spicy","Classic","Vegan"],
  },
  Desserts: {
    items: ["Banana Pudding","Peach Cobbler","Pound Cake","Red Velvet Cake","Sweet Potato Pie","Chess Pie","Bread Pudding","Brownies","Fruit Salad","Funnel Cake"],
  },
  Bread: {
    items: ["Cornbread","Dinner Rolls","Biscuits","Garlic Bread","Hamburger Buns","Hot Dog Buns"],
  },
  Condiments: {
    items: ["Ketchup","Mustard","Mayo","Pickles","Onions","Lettuce","BBQ Sauce","Salad Dressing","Hot Sauce","Relish","Sour Cream","Butter"],
  },
  Drinks: {
    items: ["Sweet Tea","Lemonade","Red Kool-Aid","Fruit Punch","Watermelon Water","Iced Coffee","Soda (Assorted)","Water / Ice","Sparkling Water"],
    styles: ["Sweetened","Unsweetened","With Alcohol","Virgin","Frozen / Slushie"],
  },
  Supplies: {
    items: ["Paper Plates","Plastic Cups","Napkins","Aluminum Foil","Charcoal","Lighter Fluid","Ice Bags","Trash Bags","Serving Utensils","Zip-Lock Bags","Paper Towels","Toothpicks"],
  },
};

export const NON_FOOD = {
  Games: {
    color: "#2E9E6B",
    items: ["Spades","Dominoes","Bid Whist","Cornhole","Volleyball","Black Card Revoked","#CultureTags","Water Balloons","Horseshoes","UNO","Taboo","Jenga"],
  },
  Music: {
    color: "#A47BFF",
    items: ["Old School R&B Playlist","90s Hip Hop Mix","Gospel Brunch Set","Line Dance Songs","Neo-Soul Vibes","Trap BBQ Mix","Afrobeats Mix","Smooth Jazz","Go-Go Mix"],
  },
  Activities: {
    color: "#C9A23A",
    items: ["Line Dancing","Karaoke","Slideshow / Photo Wall","Best Dish Contest","Family Trivia","Kids Relay Races","Step Show","DJ Set","Spoken Word"],
  },
  Setup: {
    color: "#5A8A9F",
    items: ["Tables","Chairs","Canopy / Tent","Tablecloths","Extension Cord","Fans","Coolers","Folding Tables","Pop-Up Tent","String Lights","Generator","Tarp"],
  },
  Cleanup: {
    color: "#C2AC5A",
    items: ["Trash Bags","Paper Towels","Dish Soap","Sponges","Broom & Dustpan","Recycling Bags","Spray Cleaner","Wet Wipes","Gloves","Compost Bags"],
  },
  Ice: {
    color: "#3A8AB0",
    items: ["Bag Ice (10lb)","Bag Ice (20lb)","Block Ice","Dry Ice","Ice for Drinks","Ice for Cooler","Ice for Raw Meat","Crushed Ice"],
  },
};

export const VIBES = [
  "Backyard Chill","Juneteenth Celebration","Family Reunion","Family Gathering",
  "Block Party","Sunday Cookout","Summer Sendoff","Birthday Cookout","Birthday Party","Homecoming"
];

export const LOCATIONS = [
  "Backyard","Front Yard","Driveway","Park","Park Pavilion","Community Center",
  "Church","Rec Center","Clubhouse","Lake or Campground","Someone's Home"
];

export const HOLIDAYS = [
  { group: "January", items: ["New Year's Day","Martin Luther King Jr. Day"] },
  { group: "February", items: ["Super Bowl Sunday","Lunar New Year","Valentine's Day","Presidents' Day","Mardi Gras"] },
  { group: "March", items: ["St. Patrick's Day","Holi","Nowruz","Ramadan Iftar","Eid al-Fitr","Passover"] },
  { group: "April", items: ["Easter Sunday","Earth Day"] },
  { group: "May", items: ["Cinco de Mayo","Mother's Day","Memorial Day","Eid al-Adha"] },
  { group: "June", items: ["Juneteenth","Father's Day"] },
  { group: "July", items: ["Canada Day","Independence Day (Fourth of July)","Bastille Day"] },
  { group: "September", items: ["Labor Day","Grandparents' Day","Rosh Hashanah","Yom Kippur","Chuseok"] },
  { group: "October", items: ["Indigenous Peoples' Day","Oktoberfest","Halloween","Diwali"] },
  { group: "November", items: ["Veterans Day","D\u00eda de los Muertos","Thanksgiving","Friendsgiving"] },
  { group: "December", items: ["Hanukkah","Winter Solstice","Christmas Eve","Christmas Day","Boxing Day","Kwanzaa","New Year's Eve"] },
  { group: "Other", items: ["Other holiday"] },
];

// ---- Holiday dates ----
// Fixed dates are [month, day]. Floating US holidays use [month, weekday, nth]
// (weekday 0 = Sunday, nth -1 = last). Lunar/religious dates come from a table.
const FIXED = {
  "New Year's Day": [1, 1], "Valentine's Day": [2, 14], "St. Patrick's Day": [3, 17],
  "Earth Day": [4, 22], "Cinco de Mayo": [5, 5], "Juneteenth": [6, 19],
  "Canada Day": [7, 1], "Independence Day (Fourth of July)": [7, 4], "Bastille Day": [7, 14],
  "Halloween": [10, 31], "Veterans Day": [11, 11], "Día de los Muertos": [11, 2],
  "Winter Solstice": [12, 21], "Christmas Eve": [12, 24], "Christmas Day": [12, 25],
  "Boxing Day": [12, 26], "Kwanzaa": [12, 26], "New Year's Eve": [12, 31],
};
const FLOATING = {
  "Martin Luther King Jr. Day": [1, 1, 3], "Super Bowl Sunday": [2, 0, 2],
  "Presidents' Day": [2, 1, 3], "Mother's Day": [5, 0, 2], "Memorial Day": [5, 1, -1],
  "Father's Day": [6, 0, 3], "Labor Day": [9, 1, 1], "Indigenous Peoples' Day": [10, 1, 2],
  "Thanksgiving": [11, 4, 4],
};
const TABLE = {
  "Lunar New Year": ["2026-02-17", "2027-02-06", "2028-01-26"],
  "Holi": ["2026-03-04", "2027-03-22", "2028-03-11"],
  "Nowruz": ["2026-03-20", "2027-03-21", "2028-03-20"],
  "Eid al-Fitr": ["2026-03-20", "2027-03-10", "2028-02-27"],
  "Passover": ["2026-04-01", "2027-04-21", "2028-04-10"],
  "Eid al-Adha": ["2026-05-27", "2027-05-17", "2028-05-05"],
  "Rosh Hashanah": ["2026-09-12", "2027-10-02", "2028-09-21"],
  "Yom Kippur": ["2026-09-21", "2027-10-11", "2028-09-30"],
  "Chuseok": ["2026-09-25", "2027-09-15", "2028-10-03"],
  "Diwali": ["2026-11-08", "2027-10-29", "2028-10-17"],
  "Hanukkah": ["2026-12-04", "2027-12-24", "2028-12-12"],
};

const pad = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const easter = (y) => {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return new Date(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
};

const nthWeekday = (y, month, weekday, nth) => {
  if (nth === -1) {
    const d = new Date(y, month, 0);
    d.setDate(d.getDate() - ((d.getDay() - weekday + 7) % 7));
    return d;
  }
  const d = new Date(y, month - 1, 1);
  d.setDate(1 + ((weekday - d.getDay() + 7) % 7) + 7 * (nth - 1));
  return d;
};

const dateInYear = (name, y) => {
  if (FIXED[name]) return new Date(y, FIXED[name][0] - 1, FIXED[name][1]);
  if (FLOATING[name]) return nthWeekday(y, ...FLOATING[name]);
  if (name === "Easter Sunday") return easter(y);
  if (name === "Mardi Gras") { const d = easter(y); d.setDate(d.getDate() - 47); return d; }
  if (name === "Grandparents' Day") { const d = nthWeekday(y, 9, 1, 1); d.setDate(d.getDate() + 6); return d; }
  return null;
};

// Next date (today or later) a holiday falls on, as YYYY-MM-DD, or "" if it has no set date.
export const holidayDate = (name, today = new Date()) => {
  const todayIso = iso(today);
  if (TABLE[name]) return TABLE[name].find(d => d >= todayIso) || "";
  const y = today.getFullYear();
  const d = dateInYear(name, y);
  if (!d) return "";
  return iso(d) >= todayIso ? iso(d) : iso(dateInYear(name, y + 1));
};

// ---- Event time ----
export const DURATIONS = [
  { id: "2", label: "2 hrs" }, { id: "3", label: "3 hrs" }, { id: "4", label: "4 hrs" },
  { id: "6", label: "6 hrs" }, { id: "allday", label: "All day" },
];

const clock = (mins) => {
  const m = ((mins % 1440) + 1440) % 1440, h = Math.floor(m / 60), mm = m % 60;
  return `${h % 12 || 12}:${String(mm).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

// "2:00 PM - 8:00 PM", "Starts 2:00 PM", "All day", "4 hrs", or "" when nothing is set.
export const formatTime = (event = {}) => {
  const { startTime, duration } = event;
  if (duration === "allday") return "All day";
  if (!startTime) return duration ? `${duration} hrs` : "";
  const [h, m] = startTime.split(":").map(Number), start = h * 60 + m;
  return duration ? `${clock(start)} - ${clock(start + Number(duration) * 60)}` : `Starts ${clock(start)}`;
};

export const CAT_COLORS = {
  Meat: "#C84B31", Sides: "#D4813A", Desserts: "#C25B9E",
  Bread: "#B8860B", Condiments: "#7A9E3A", Drinks: "#3A7DC9",
  Supplies: "#5A7A6A", Games: "#2E9E6B", Music: "#A47BFF",
  Activities: "#C9A23A", Setup: "#5A8A9F", Cleanup: "#C2AC5A", Ice: "#3A8AB0",
};

export const uid = () => Math.random().toString(36).slice(2, 9);

// Generate a shareable RSVP link for a guest
export const buildRSVPLink = (eventData, guestId) => {
  const payload = {
    guestId,
    event: eventData.event,
    guests: eventData.guests,
    items: eventData.items || [],
    hosts: eventData.hosts || [],
  };
  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
  return `${window.location.origin}?rsvp=${encoded}`;
};

export const CAT_COLORS_LIGHT = {
  Meat: "#C84B31", Sides: "#F5A623", Desserts: "#5FA8BF",
  Bread: "#C98B52", Condiments: "#8DB653", Drinks: "#2A9D8F",
  Supplies: "#9B8AD1", Games: "#2A9D8F", Music: "#A47BFF",
  Activities: "#C9A23A", Setup: "#6BA6CC", Cleanup: "#C2AC5A", Ice: "#3A8AB0",
};

export const CAT_SYMBOLS = {
  Meat: "M", Sides: "S", Desserts: "D", Bread: "B", Condiments: "C",
  Drinks: "Dr", Supplies: "Su", Games: "G", Music: "Mu", Activities: "A",
  Setup: "Se", Cleanup: "Cl", Ice: "I",
};
