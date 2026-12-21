// Small database (saved in the browser)
// A real website keeps this on a server. Here it lives in localStorage so everything works without a backend.
let DB = {
    get: function(key, fallback) {
        try {
            let v = JSON.parse(localStorage.getItem("sn_" + key));
            return v === null ? fallback : v;
        } catch (e) {
            return fallback;
        }
    },
    set: function(key, value) {
        localStorage.setItem("sn_" + key, JSON.stringify(value));
    },
};

function hashPassword(text) {
    // Demo hash so passwords are never stored as plain text. A real site hashes on the server (bcrypt/argon2).
    let h1 = 0xdeadbeef,
        h2 = 0x41c6ce57,
        str = "staynest:" + text;
    for (let i = 0; i < str.length; i++) {
        let ch = str.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 2654435761);
        h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}
function esc(text) {
    return String(text).replace(/[&<>"']/g, function(c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
}
function money(n) {
    return "$" + Math.round(n).toLocaleString();
}
function uid(prefix) {
    return prefix + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 90 + 10);
}

// Wrap every word of a heading in two spans, so the words can slide up one by one (italic words stay italic)
function splitWords(element) {
    let html = "";
    element.childNodes.forEach(function(node) {
        if (node.nodeType === 3) {
            node.textContent
                .trim()
                .split(/\s+/)
                .forEach(function(word) {
                    if (word !== "") {
                        html += '<span class="w"><span>' + word + "</span></span> ";
                    }
                });
        } else {
            html += '<span class="w"><span>' + node.outerHTML + "</span></span> ";
        }
    });
    element.innerHTML = html;
}

// First visit: create the admin account and the starter listings (the admin can edit or delete them)
if (!DB.get("seeded", false)) {
    DB.set("users", [
        {
            id: "U-ADMIN",
            name: "Admin",
            username: "admin",
            email: "admin@staynest.com",
            pw: hashPassword("Admin@123"),
            role: "admin",
            created: Date.now(),
            suspended: false,
        },
    ]);
    DB.set("bookings", []);
    DB.set("properties", [
        {
            id: "P1",
            name: "Pine Ridge Cabin",
            city: "Aspen",
            country: "USA",
            price: 180,
            beds: 2,
            baths: 1,
            guests: 4,
            scene: "dusk",
            house: "cabin",
            desc: "A warm timber cabin between the pines with a wood stove and a lake view from the deck.",
        },
        {
            id: "P2",
            name: "Lakeside Loft",
            city: "Como",
            country: "Italy",
            price: 240,
            beds: 3,
            baths: 2,
            guests: 6,
            scene: "gold",
            house: "villa",
            desc: "Bright loft steps from the water, with a long terrace for slow breakfasts.",
        },
        {
            id: "P3",
            name: "The Glass House",
            city: "Banff",
            country: "Canada",
            price: 310,
            beds: 2,
            baths: 2,
            guests: 4,
            scene: "night",
            house: "glass",
            desc: "Floor-to-ceiling glass facing the mountains. Perfect for stargazing.",
        },
        {
            id: "P4",
            name: "Mirror Pond Villa",
            city: "Lucerne",
            country: "Switzerland",
            price: 280,
            beds: 4,
            baths: 3,
            guests: 8,
            scene: "day",
            house: "villa",
            desc: "A spacious villa beside a still pond with room for the whole family.",
        },
        {
            id: "P5",
            name: "Timber Hall",
            city: "Chamonix",
            country: "France",
            price: 220,
            beds: 3,
            baths: 2,
            guests: 6,
            scene: "snow",
            house: "cabin",
            desc: "A snowy alpine lodge close to the lifts, with a big fireplace.",
        },
        {
            id: "P6",
            name: "Linen Suite",
            city: "Lisbon",
            country: "Portugal",
            price: 130,
            beds: 1,
            baths: 1,
            guests: 2,
            scene: "dawn",
            house: "villa",
            desc: "A calm city suite with soft linen, tall windows and a quiet courtyard.",
        },
        {
            id: "P7",
            name: "Black Pine Studio",
            city: "Hokkaido",
            country: "Japan",
            price: 160,
            beds: 1,
            baths: 1,
            guests: 2,
            scene: "mist",
            house: "glass",
            desc: "A minimal studio in a pine forest, with a deep soaking tub.",
        },
        {
            id: "P8",
            name: "Stone Cottage",
            city: "Cotswolds",
            country: "UK",
            price: 150,
            beds: 2,
            baths: 1,
            guests: 4,
            scene: "forest",
            house: "cabin",
            desc: "A honey-stone cottage with a garden, open fire and village pub nearby.",
        },
        {
            id: "P9",
            name: "Firepit Terrace",
            city: "Ubud",
            country: "Indonesia",
            price: 110,
            beds: 2,
            baths: 1,
            guests: 3,
            scene: "dusk",
            house: "villa",
            desc: "Open-air living above the rice fields with an evening firepit.",
        },
    ]);
    DB.set("favs", []);
    DB.set("seeded", true);
}

// Upgrade older saved data (adds photo names and the reviews list)
if (DB.get("v", 1) < 2) {
    let list = DB.get("properties", []);
    list.forEach(function(p) {
        let m = /^P(\d)$/.exec(p.id);
        if (!p.photos) {
            p.photos = m ? ["p" + m[1] + ".jpg", "p" + m[1] + "b.jpg", "p" + m[1] + "c.jpg"] : [];
        }
    });
    DB.set("properties", list);
    DB.set("reviews", DB.get("reviews", []));
    DB.set("v", 2);
}


// Real countries and regions
let regions = [
    { name: "Europe", icon: "fa-landmark" },
    { name: "Asia", icon: "fa-mountain-sun" },
    { name: "Middle East", icon: "fa-sun" },
    { name: "North America", icon: "fa-city" },
    { name: "South America", icon: "fa-tree" },
    { name: "Africa", icon: "fa-paw" },
    { name: "Oceania", icon: "fa-umbrella-beach" },
];
// code | name | region | popular places | other names people type
let countries = [
    "fr|France|Europe|Paris,Chamonix,Nice,Lyon|",
    "it|Italy|Europe|Rome,Como,Florence,Venice,Amalfi|",
    "es|Spain|Europe|Barcelona,Madrid,Seville,Ibiza|",
    "pt|Portugal|Europe|Lisbon,Porto,Algarve|",
    "gb|United Kingdom|Europe|London,Cotswolds,Edinburgh|UK,England,Britain",
    "de|Germany|Europe|Berlin,Munich,Hamburg|",
    "ch|Switzerland|Europe|Lucerne,Zermatt,Zurich|",
    "gr|Greece|Europe|Santorini,Athens,Crete,Mykonos|",
    "nl|Netherlands|Europe|Amsterdam,Rotterdam|Holland",
    "at|Austria|Europe|Vienna,Salzburg,Innsbruck|",
    "no|Norway|Europe|Lofoten,Bergen,Oslo|",
    "se|Sweden|Europe|Stockholm,Gothenburg|",
    "dk|Denmark|Europe|Copenhagen|",
    "is|Iceland|Europe|Reykjavik,Vik|",
    "ie|Ireland|Europe|Dublin,Galway|",
    "hr|Croatia|Europe|Dubrovnik,Split|",
    "cz|Czechia|Europe|Prague|Czech Republic",
    "tr|Turkey|Europe|Istanbul,Cappadocia,Antalya|",
    "fi|Finland|Europe|Lapland,Helsinki|",
    "be|Belgium|Europe|Brussels,Bruges|",
    "pl|Poland|Europe|Krakow,Warsaw|",
    "in|India|Asia|Goa,Manali,Udaipur,Jaipur,Munnar,Rishikesh|Bharat",
    "jp|Japan|Asia|Tokyo,Kyoto,Hokkaido,Osaka|",
    "th|Thailand|Asia|Bangkok,Phuket,Chiang Mai|",
    "id|Indonesia|Asia|Ubud,Bali,Lombok|",
    "vn|Vietnam|Asia|Hanoi,Hoi An,Da Nang|",
    "sg|Singapore|Asia|Singapore|",
    "my|Malaysia|Asia|Kuala Lumpur,Langkawi|",
    "kr|South Korea|Asia|Seoul,Jeju,Busan|Korea",
    "lk|Sri Lanka|Asia|Galle,Ella,Kandy|",
    "np|Nepal|Asia|Kathmandu,Pokhara|",
    "mv|Maldives|Asia|Male,Maafushi|",
    "ph|Philippines|Asia|Palawan,Cebu,Boracay|",
    "bt|Bhutan|Asia|Paro,Thimphu|",
    "cn|China|Asia|Shanghai,Beijing|",
    "ae|United Arab Emirates|Middle East|Dubai,Abu Dhabi|UAE,Emirates",
    "jo|Jordan|Middle East|Petra,Amman|",
    "om|Oman|Middle East|Muscat|",
    "qa|Qatar|Middle East|Doha|",
    "us|United States|North America|New York,Aspen,Los Angeles,Miami|USA,US,America",
    "ca|Canada|North America|Banff,Vancouver,Toronto|",
    "mx|Mexico|North America|Tulum,Mexico City,Oaxaca|",
    "cr|Costa Rica|North America|Tamarindo,Monteverde|",
    "cu|Cuba|North America|Havana|",
    "jm|Jamaica|North America|Montego Bay|",
    "br|Brazil|South America|Rio de Janeiro,Florianopolis,Sao Paulo|",
    "ar|Argentina|South America|Buenos Aires,Patagonia|",
    "cl|Chile|South America|Santiago,Atacama|",
    "pe|Peru|South America|Cusco,Lima|",
    "co|Colombia|South America|Medellin,Cartagena|",
    "za|South Africa|Africa|Cape Town,Kruger|",
    "ma|Morocco|Africa|Marrakech,Chefchaouen|",
    "eg|Egypt|Africa|Cairo,Luxor|",
    "ke|Kenya|Africa|Nairobi,Maasai Mara|",
    "tz|Tanzania|Africa|Zanzibar,Serengeti|",
    "mu|Mauritius|Africa|Grand Baie|",
    "na|Namibia|Africa|Windhoek|",
    "au|Australia|Oceania|Sydney,Melbourne,Byron Bay|",
    "nz|New Zealand|Oceania|Queenstown,Auckland|",
    "fj|Fiji|Oceania|Nadi|",
].map(function(s) {
    let a = s.split("|");
    return {
        code: a[0],
        name: a[1],
        region: a[2],
        places: a[3].split(","),
        alias: (a[4] || "").split(",").filter(Boolean),
    };
});
function regionOf(countryName) {
    let c = countries.find(function(x) {
        return x.name === countryName;
    });
    return c ? c.region : "";
}
function aliasesOf(countryName) {
    let c = countries.find(function(x) {
        return x.name === countryName;
    });
    return c ? c.alias.join(" ") : "";
}
// Real flag pictures (they need internet; the country code shows if they cannot load)
function flagImg(code) {
    return (
        '<img class="flag" src="https://flagcdn.com/w160/' +
        code +
        '.png" alt="" loading="lazy" onerror="this.style.display=\'none\'">'
    );
}

// Version 3: more countries, categories for filtering, full country names
if (DB.get("v", 1) < 3) {
    let list = DB.get("properties", []);
    let have = list.map(function(p) {
        return p.id;
    });
    let oldTags = {
        P1: ["cabins", "mountains"],
        P2: ["lakeside", "views"],
        P3: ["views", "mountains"],
        P4: ["lakeside", "countryside"],
        P5: ["mountains", "cabins"],
        P6: ["city"],
        P7: ["cabins", "countryside"],
        P8: ["countryside"],
        P9: ["views", "countryside"],
    };
    list.forEach(function(p) {
        if (!p.tags) {
            p.tags = oldTags[p.id] || [];
        }
        if (p.country === "USA") {
            p.country = "United States";
        }
        if (p.country === "UK") {
            p.country = "United Kingdom";
        }
    });
    [
        {
            id: "P10",
            name: "Santorini Cliff House",
            city: "Santorini",
            country: "Greece",
            price: 290,
            beds: 2,
            baths: 2,
            guests: 4,
            scene: "gold",
            house: "villa",
            tags: ["beach", "views"],
            photos: ["p10.jpg", "p10b.jpg", "p10c.jpg"],
            desc: "A comfortable stay in Santorini, Greece, with everything you need for a relaxed trip. (Sample listing: the admin can edit it.)",
        },
        {
            id: "P11",
            name: "Goa Palm Villa",
            city: "Goa",
            country: "India",
            price: 95,
            beds: 3,
            baths: 2,
            guests: 6,
            scene: "day",
            house: "villa",
            tags: ["beach"],
            photos: ["p11.jpg", "p11b.jpg", "p11c.jpg"],
            desc: "A comfortable stay in Goa, India, with everything you need for a relaxed trip. (Sample listing: the admin can edit it.)",
        },
        {
            id: "P12",
            name: "Manali Pine Cabin",
            city: "Manali",
            country: "India",
            price: 70,
            beds: 2,
            baths: 1,
            guests: 4,
            scene: "snow",
            house: "cabin",
            tags: ["mountains", "cabins"],
            photos: ["p12.jpg", "p12b.jpg", "p12c.jpg"],
            desc: "A comfortable stay in Manali, India, with everything you need for a relaxed trip. (Sample listing: the admin can edit it.)",
        },
        {
            id: "P13",
            name: "Udaipur Lake Haveli",
            city: "Udaipur",
            country: "India",
            price: 120,
            beds: 3,
            baths: 2,
            guests: 6,
            scene: "dawn",
            house: "villa",
            tags: ["lakeside", "views"],
            photos: ["p13.jpg", "p13b.jpg", "p13c.jpg"],
            desc: "A comfortable stay in Udaipur, India, with everything you need for a relaxed trip. (Sample listing: the admin can edit it.)",
        },
        {
            id: "P14",
            name: "Munnar Tea Estate Cottage",
            city: "Munnar",
            country: "India",
            price: 85,
            beds: 2,
            baths: 1,
            guests: 4,
            scene: "forest",
            house: "cabin",
            tags: ["countryside", "cabins"],
            photos: ["p14.jpg", "p14b.jpg", "p14c.jpg"],
            desc: "A comfortable stay in Munnar, India, with everything you need for a relaxed trip. (Sample listing: the admin can edit it.)",
        },
        {
            id: "P15",
            name: "Phuket Pool Villa",
            city: "Phuket",
            country: "Thailand",
            price: 140,
            beds: 3,
            baths: 3,
            guests: 6,
            scene: "day",
            house: "villa",
            tags: ["beach"],
            photos: ["p15.jpg", "p15b.jpg", "p15c.jpg"],
            desc: "A comfortable stay in Phuket, Thailand, with everything you need for a relaxed trip. (Sample listing: the admin can edit it.)",
        },
        {
            id: "P16",
            name: "Bondi Beach House",
            city: "Sydney",
            country: "Australia",
            price: 260,
            beds: 3,
            baths: 2,
            guests: 6,
            scene: "day",
            house: "villa",
            tags: ["beach", "city"],
            photos: ["p16.jpg", "p16b.jpg", "p16c.jpg"],
            desc: "A comfortable stay in Sydney, Australia, with everything you need for a relaxed trip. (Sample listing: the admin can edit it.)",
        },
        {
            id: "P17",
            name: "Queenstown Lake Lodge",
            city: "Queenstown",
            country: "New Zealand",
            price: 230,
            beds: 3,
            baths: 2,
            guests: 6,
            scene: "mist",
            house: "cabin",
            tags: ["lakeside", "mountains"],
            photos: ["p17.jpg", "p17b.jpg", "p17c.jpg"],
            desc: "A comfortable stay in Queenstown, New Zealand, with everything you need for a relaxed trip. (Sample listing: the admin can edit it.)",
        },
        {
            id: "P18",
            name: "Marrakech Riad",
            city: "Marrakech",
            country: "Morocco",
            price: 100,
            beds: 3,
            baths: 2,
            guests: 6,
            scene: "gold",
            house: "villa",
            tags: ["city"],
            photos: ["p18.jpg", "p18b.jpg", "p18c.jpg"],
            desc: "A comfortable stay in Marrakech, Morocco, with everything you need for a relaxed trip. (Sample listing: the admin can edit it.)",
        },
        {
            id: "P19",
            name: "Tulum Jungle Loft",
            city: "Tulum",
            country: "Mexico",
            price: 150,
            beds: 1,
            baths: 1,
            guests: 2,
            scene: "forest",
            house: "glass",
            tags: ["beach", "countryside"],
            photos: ["p19.jpg", "p19b.jpg", "p19c.jpg"],
            desc: "A comfortable stay in Tulum, Mexico, with everything you need for a relaxed trip. (Sample listing: the admin can edit it.)",
        },
        {
            id: "P20",
            name: "Lofoten Fisherman's Cabin",
            city: "Lofoten",
            country: "Norway",
            price: 200,
            beds: 2,
            baths: 1,
            guests: 4,
            scene: "mist",
            house: "cabin",
            tags: ["cabins", "views"],
            photos: ["p20.jpg", "p20b.jpg", "p20c.jpg"],
            desc: "A comfortable stay in Lofoten, Norway, with everything you need for a relaxed trip. (Sample listing: the admin can edit it.)",
        },
        {
            id: "P21",
            name: "Cape Town Mountain Loft",
            city: "Cape Town",
            country: "South Africa",
            price: 120,
            beds: 2,
            baths: 1,
            guests: 3,
            scene: "dusk",
            house: "glass",
            tags: ["views", "city"],
            photos: ["p21.jpg", "p21b.jpg", "p21c.jpg"],
            desc: "A comfortable stay in Cape Town, South Africa, with everything you need for a relaxed trip. (Sample listing: the admin can edit it.)",
        },
        {
            id: "P22",
            name: "Kyoto Machiya Townhouse",
            city: "Kyoto",
            country: "Japan",
            price: 170,
            beds: 2,
            baths: 1,
            guests: 4,
            scene: "dawn",
            house: "villa",
            tags: ["city"],
            photos: ["p22.jpg", "p22b.jpg", "p22c.jpg"],
            desc: "A comfortable stay in Kyoto, Japan, with everything you need for a relaxed trip. (Sample listing: the admin can edit it.)",
        },
        {
            id: "P23",
            name: "Paris Left Bank Apartment",
            city: "Paris",
            country: "France",
            price: 210,
            beds: 1,
            baths: 1,
            guests: 2,
            scene: "dusk",
            house: "villa",
            tags: ["city"],
            photos: ["p23.jpg", "p23b.jpg", "p23c.jpg"],
            desc: "A comfortable stay in Paris, France, with everything you need for a relaxed trip. (Sample listing: the admin can edit it.)",
        },
        {
            id: "P24",
            name: "Dubai Marina Sky Apartment",
            city: "Dubai",
            country: "United Arab Emirates",
            price: 180,
            beds: 2,
            baths: 2,
            guests: 4,
            scene: "night",
            house: "glass",
            tags: ["city", "views"],
            photos: ["p24.jpg", "p24b.jpg", "p24c.jpg"],
            desc: "A comfortable stay in Dubai, United Arab Emirates, with everything you need for a relaxed trip. (Sample listing: the admin can edit it.)",
        },
        {
            id: "P25",
            name: "Reykjavik Northern Cabin",
            city: "Reykjavik",
            country: "Iceland",
            price: 190,
            beds: 2,
            baths: 1,
            guests: 4,
            scene: "night",
            house: "cabin",
            tags: ["cabins", "views"],
            photos: ["p25.jpg", "p25b.jpg", "p25c.jpg"],
            desc: "A comfortable stay in Reykjavik, Iceland, with everything you need for a relaxed trip. (Sample listing: the admin can edit it.)",
        },
        {
            id: "P26",
            name: "Rio Hillside Casa",
            city: "Rio de Janeiro",
            country: "Brazil",
            price: 110,
            beds: 2,
            baths: 1,
            guests: 4,
            scene: "gold",
            house: "villa",
            tags: ["beach", "views"],
            photos: ["p26.jpg", "p26b.jpg", "p26c.jpg"],
            desc: "A comfortable stay in Rio de Janeiro, Brazil, with everything you need for a relaxed trip. (Sample listing: the admin can edit it.)",
        },
    ].forEach(function(n) {
        if (!have.includes(n.id)) {
            list.push(n);
        }
    });
    DB.set("properties", list);
    DB.set("v", 3);
}
// Famous places of every country: name | city | picture kind. The slideshow on each country page uses these.
let placesText = {
    fr: "Eiffel Tower|Paris|tower; Notre-Dame Cathedral|Paris|cathedral; Mont Blanc|Chamonix|alp; Arc de Triomphe|Paris|arch",
    it: "Colosseum|Rome|colosseum; Leaning Tower of Pisa|Pisa|pisa; Grand Canal|Venice|canal; Florence Cathedral|Florence|cathedral",
    es: "Sagrada Familia|Barcelona|cathedral; Alhambra|Granada|castle; Royal Palace|Madrid|castle",
    pt: "Belem Tower|Lisbon|castle; Pena Palace|Sintra|castle; Dom Luis I Bridge|Porto|bridge",
    gb: "Big Ben|London|clock; Tower Bridge|London|bridge; Stonehenge|Wiltshire|stones; Edinburgh Castle|Edinburgh|castle",
    de: "Brandenburg Gate|Berlin|temple; Neuschwanstein Castle|Bavaria|castle; Cologne Cathedral|Cologne|cathedral",
    ch: "Matterhorn|Zermatt|alp; Chapel Bridge|Lucerne|bridge; Jungfrau|Interlaken|alp",
    gr: "Parthenon|Athens|temple; Santorini Domes|Santorini|dome; Meteora|Kalambaka|alp",
    nl: "Kinderdijk Windmills|Kinderdijk|windmill; Amsterdam Canals|Amsterdam|canal",
    at: "Schonbrunn Palace|Vienna|castle; Hohensalzburg Fortress|Salzburg|castle; Hallstatt|Hallstatt|alp",
    no: "Geirangerfjord|Geiranger|alp; Lofoten Islands|Lofoten|alp; Pulpit Rock|Stavanger|alp",
    se: "Gamla Stan|Stockholm|canal; Drottningholm Palace|Stockholm|castle; Abisko|Kiruna|alp",
    dk: "Nyhavn|Copenhagen|canal; Little Mermaid|Copenhagen|statue; Tivoli Gardens|Copenhagen|castle",
    is: "Gullfoss|Golden Circle|alp; Hallgrimskirkja|Reykjavik|cathedral; Blue Lagoon|Grindavik|alp",
    ie: "Cliffs of Moher|Clare|alp; Blarney Castle|Cork|castle; Ring of Kerry|Kerry|alp",
    hr: "Dubrovnik Walls|Dubrovnik|wall; Diocletian's Palace|Split|arch; Plitvice Lakes|Plitvice|alp",
    cz: "Charles Bridge|Prague|bridge; Prague Castle|Prague|castle; Cesky Krumlov|Cesky Krumlov|castle",
    tr: "Hagia Sophia|Istanbul|mosque; Cappadocia|Goreme|alp; Pamukkale|Denizli|alp",
    fi: "Helsinki Cathedral|Helsinki|dome; Lapland|Rovaniemi|alp; Suomenlinna|Helsinki|wall",
    be: "Grand Place|Brussels|castle; Bruges Canals|Bruges|canal; Belfry of Bruges|Bruges|clock",
    pl: "Wawel Castle|Krakow|castle; Main Market Square|Krakow|clock; Malbork Castle|Malbork|castle",
    in: "Taj Mahal|Agra|taj; Amber Fort|Jaipur|castle; Gateway of India|Mumbai|arch; Golden Temple|Amritsar|gdome",
    jp: "Mount Fuji|Fujiyoshida|fuji; Fushimi Inari|Kyoto|torii; Himeji Castle|Himeji|castle; Senso-ji|Tokyo|pagoda",
    th: "Grand Palace|Bangkok|pagoda; Wat Arun|Bangkok|pagoda; Phi Phi Islands|Krabi|palm",
    id: "Borobudur|Magelang|pyramid; Tanah Lot|Bali|pagoda; Mount Bromo|Java|fuji",
    vn: "Ha Long Bay|Quang Ninh|alp; Hoi An Old Town|Hoi An|canal; Temple of Literature|Hanoi|pagoda",
    sg: "Marina Bay Sands|Singapore|skyline; Gardens by the Bay|Singapore|palm; Merlion|Singapore|statue",
    my: "Petronas Towers|Kuala Lumpur|skyline; Batu Caves|Selangor|pagoda; Langkawi Sky Bridge|Langkawi|bridge",
    kr: "Gyeongbokgung Palace|Seoul|pagoda; N Seoul Tower|Seoul|tower; Jeju Island|Jeju|fuji",
    lk: "Sigiriya Rock|Dambulla|alp; Temple of the Tooth|Kandy|gdome; Nine Arch Bridge|Ella|bridge",
    np: "Mount Everest|Khumbu|alp; Boudhanath Stupa|Kathmandu|gdome; Pashupatinath|Kathmandu|pagoda",
    mv: "Overwater Villas|Maldives|palm; Old Friday Mosque|Male|mosque; Maafushi Beach|Maafushi|palm",
    ph: "El Nido|Palawan|alp; Chocolate Hills|Bohol|alp; Intramuros|Manila|wall",
    bt: "Tiger's Nest Monastery|Paro|pagoda; Punakha Dzong|Punakha|castle; Dochula Pass|Thimphu|alp",
    cn: "Great Wall|Beijing|wall; Forbidden City|Beijing|pagoda; Oriental Pearl Tower|Shanghai|tower",
    ae: "Burj Khalifa|Dubai|skyline; Sheikh Zayed Mosque|Abu Dhabi|mosque; Burj Al Arab|Dubai|opera",
    jo: "Petra Treasury|Petra|arch; Wadi Rum|Wadi Rum|alp; Roman Theatre|Amman|colosseum",
    om: "Grand Mosque|Muscat|mosque; Wahiba Sands|Bidiyah|alp; Nizwa Fort|Nizwa|castle",
    qa: "Museum of Islamic Art|Doha|dome; Souq Waqif|Doha|mosque; Doha Skyline|Doha|skyline",
    us: "Statue of Liberty|New York|statue; Golden Gate Bridge|San Francisco|bridge; Grand Canyon|Arizona|alp",
    ca: "CN Tower|Toronto|tower; Banff National Park|Banff|alp; Niagara Falls|Ontario|alp; Chateau Frontenac|Quebec City|castle",
    mx: "Chichen Itza|Yucatan|pyramid; Tulum Ruins|Tulum|pyramid; Angel of Independence|Mexico City|statue",
    cr: "Arenal Volcano|La Fortuna|fuji; Manuel Antonio|Quepos|palm; Monteverde|Monteverde|alp",
    cu: "El Capitolio|Havana|dome; Malecon|Havana|lighthouse; Vinales Valley|Vinales|alp",
    jm: "Dunn's River Falls|Ocho Rios|alp; Seven Mile Beach|Negril|palm; Blue Mountains|Kingston|alp",
    br: "Christ the Redeemer|Rio de Janeiro|christ; Sugarloaf Mountain|Rio de Janeiro|alp; Iguazu Falls|Foz do Iguacu|alp",
    ar: "Perito Moreno Glacier|El Calafate|alp; Obelisco|Buenos Aires|tower; Iguazu Falls|Misiones|alp",
    cl: "Easter Island Moai|Rapa Nui|moai; Torres del Paine|Patagonia|alp; Atacama Desert|San Pedro|alp",
    pe: "Machu Picchu|Cusco|alp; Plaza de Armas|Cusco|cathedral; Rainbow Mountain|Cusco|alp",
    co: "Cartagena Old City|Cartagena|wall; Guatape Rock|Antioquia|alp; Cocora Valley|Salento|palm",
    za: "Table Mountain|Cape Town|alp; Cape of Good Hope|Cape Town|lighthouse; Kruger National Park|Kruger|palm",
    ma: "Hassan II Mosque|Casablanca|mosque; Koutoubia Mosque|Marrakech|mosque; Chefchaouen|Chefchaouen|canal",
    eg: "Pyramids of Giza|Giza|pyramid; Karnak Temple|Luxor|temple; Abu Simbel|Aswan|temple",
    ke: "Maasai Mara|Narok|palm; Mount Kenya|Nyeri|alp; Fort Jesus|Mombasa|castle",
    tz: "Mount Kilimanjaro|Moshi|fuji; Serengeti|Serengeti|palm; Stone Town|Zanzibar|dome",
    mu: "Le Morne Brabant|Le Morne|alp; Chamarel Falls|Chamarel|alp; Grand Baie|Grand Baie|palm",
    na: "Sossusvlei Dunes|Sossusvlei|alp; Etosha|Etosha|palm; Fish River Canyon|Ai-Ais|alp",
    au: "Sydney Opera House|Sydney|opera; Uluru|Northern Territory|alp; Great Barrier Reef|Queensland|palm; Harbour Bridge|Sydney|bridge",
    nz: "Milford Sound|Fiordland|alp; Sky Tower|Auckland|tower; Mount Cook|Canterbury|alp",
    fj: "Mamanuca Islands|Nadi|palm; Sri Siva Subramaniya Temple|Nadi|pagoda; Coral Coast|Sigatoka|palm",
};

// Turn the text above into a list of places for one country
function placesOf(country) {
    let text = placesText[country.code];
    let list = [];
    if (text) {
        text.split(";").forEach(function(item) {
            let part = item.split("|");
            list.push({ name: part[0].trim(), city: part[1].trim(), kind: part[2].trim() });
        });
    } else {
        country.places.forEach(function(name) {
            list.push({ name: name, city: country.name, kind: "alp" });
        });
    }
    return list;
}

let session = DB.get("session", null);

function ratingOf(propId) {
    let list = DB.get("reviews", []).filter(function(r) {
        return r.propId === propId;
    });
    if (!list.length) {
        return null;
    }
    return {
        avg:
            list.reduce(function(s, r) {
                return s + r.rating;
            }, 0) / list.length,
        n: list.length,
    };
}
function ratingText(propId) {
    let r = ratingOf(propId);
    return r ? r.avg.toFixed(1) + " (" + r.n + ")" : "New";
}

// Real photos: file names live in the Images folder, or paste a full web link
function photoUrl(name) {
    return /^https?:\/\//.test(name) ? name : "Images/" + name;
}
function loadPhotos(names, done) {
    let found = [],
        left = names.length;
    if (!left) {
        return done([]);
    }
    names.forEach(function(name, i) {
        let options = [name];
        if (!/^https?:\/\//.test(name)) {
            // Also try .jpg .jpeg .png .webp so any saved picture works
            let base = name.replace(/\.[a-z]+$/i, "");
            [".jpg", ".jpeg", ".png", ".webp"].forEach(function(e) {
                if (base + e !== name) {
                    options.push(base + e);
                }
            });
        }
        (function tryNext(k) {
            if (k >= options.length) {
                if (--left === 0) {
                    done(found.filter(Boolean));
                }
                return;
            }
            let img = new Image();
            img.onload = function() {
                found[i] = photoUrl(options[k]);
                if (--left === 0) {
                    done(found.filter(Boolean));
                }
            };
            img.onerror = function() {
                tryNext(k + 1);
            };
            img.src = photoUrl(options[k]);
        })(0);
    });
}
// Crossfading photos that pan and zoom by themselves (the animated picture stays underneath as a backup)
function startSlideshow(box, urls, dotHost) {
    if (!urls.length) {
        return;
    }
    let wrap = document.createElement("div");
    wrap.className = "photos";
    urls.forEach(function(u) {
        let d = document.createElement("div");
        d.className = "photo";
        d.style.backgroundImage = "url('" + u + "')";
        wrap.appendChild(d);
    });
    box.appendChild(wrap);
    let slides = Array.from(wrap.children),
        current = -1,
        timer = null,
        dots = [];
    let still = !window.gsap || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (dotHost && urls.length > 1) {
        let bar = document.createElement("div");
        bar.className = "dots";
        urls.forEach(function(u, i) {
            let b = document.createElement("button");
            b.setAttribute("aria-label", "Photo " + (i + 1));
            b.addEventListener("click", function() {
                show(i);
                restart();
            });
            bar.appendChild(b);
            dots.push(b);
        });
        dotHost.appendChild(bar);
    }
    function show(i) {
        let old = slides[current];
        dots.forEach(function(d, k) {
            d.classList.toggle("on", k === i);
        });
        if (still) {
            slides.forEach(function(s, k) {
                s.style.opacity = k === i ? 1 : 0;
            });
            current = i;
            return;
        }
        if (old && old !== slides[i]) {
            gsap.killTweensOf(old);
            gsap.to(old, { autoAlpha: 0, duration: 1.4 });
        }
        gsap.killTweensOf(slides[i]);
        gsap.set(slides[i], { autoAlpha: 0 });
        gsap.to(slides[i], { autoAlpha: 1, duration: 1.4 });
        gsap.fromTo(
            slides[i],
            { scale: 1.02, xPercent: i % 2 ? 2.5 : -2.5, yPercent: i % 3 ? 1.5 : -1.5 },
            { scale: 1.16, xPercent: i % 2 ? -2.5 : 2.5, yPercent: i % 3 ? -1.5 : 1.5, duration: 12, ease: "none" },
        );
        current = i;
    }
    function restart() {
        clearInterval(timer);
        if (!still && urls.length > 1) {
            timer = setInterval(function() {
                show((current + 1) % urls.length);
            }, 6000);
        }
    }
    show(0);
    restart();
}

let amenities = ["Pool", "Wi-Fi", "Kitchen", "Parking", "Beach access", "Air conditioning"];


// Animated landscape pictures
let presets = {
    dusk: {
        sky: ["#1a2650", "#e0825a"],
        sun: ["#ffd9a0", 560, 250],
        stars: true,
        m: ["#4a578a", "#34426f", "#222f55"],
        water: ["#4a5f96", "#16233f"],
        land: "#0b1325",
        cloud: "#ffd2b8",
        glow: "#ffc766",
    },
    night: {
        sky: ["#070d22", "#25346b"],
        sun: ["#e8eefc", 600, 110],
        stars: true,
        m: ["#25335f", "#1a264b", "#111a36"],
        water: ["#1d2c58", "#080e22"],
        land: "#060a18",
        cloud: "#6f82c0",
        glow: "#ffcf6e",
    },
    dawn: {
        sky: ["#6e7fb8", "#ffc9a3"],
        sun: ["#fff1d6", 300, 270],
        stars: false,
        m: ["#8b8fb9", "#6c7099", "#4d5379"],
        water: ["#9aa6cf", "#3d4a78"],
        land: "#2a2f4f",
        cloud: "#ffffff",
        glow: "#ffd58a",
    },
    day: {
        sky: ["#4b9fe0", "#cfeaf7"],
        sun: ["#fffbe0", 640, 90],
        stars: false,
        m: ["#7aa4bd", "#58869f", "#3d6a80"],
        water: ["#69b5d8", "#2a6f95"],
        land: "#1f4a3a",
        cloud: "#ffffff",
        glow: "#ffe19a",
    },
    snow: {
        sky: ["#9db4cf", "#eef3f8"],
        sun: ["#ffffff", 200, 120],
        stars: false,
        m: ["#dfe8f1", "#bccbdb", "#93a8bf"],
        water: ["#b6c8da", "#6d88a5"],
        land: "#35475a",
        cloud: "#ffffff",
        glow: "#ffd98a",
    },
    forest: {
        sky: ["#87b9a0", "#e9f2d2"],
        sun: ["#fffbe0", 250, 160],
        stars: false,
        m: ["#5f9079", "#477a65", "#2f5e4d"],
        water: ["#78b39d", "#2c6652"],
        land: "#173d30",
        cloud: "#ffffff",
        glow: "#ffd98a",
    },
    gold: {
        sky: ["#3a2f66", "#ffb36b"],
        sun: ["#fff0b8", 400, 265],
        stars: false,
        m: ["#7b5f90", "#5e4a7b", "#43355f"],
        water: ["#e0a074", "#4a3560"],
        land: "#20193a",
        cloud: "#ffd2a8",
        glow: "#ffd27a",
    },
    mist: {
        sky: ["#a9b9c4", "#e4ebee"],
        sun: null,
        stars: false,
        m: ["#b4c3cd", "#8fa3b0", "#6a8190"],
        water: ["#a0b5c1", "#587386"],
        land: "#26363f",
        cloud: "#ffffff",
        glow: "#ffd98a",
    },
};
let sceneCount = 0;

function seeded(seed) {
    let s = seed;
    return function() {
        s = (s * 9301 + 49297) % 233280;
        return s / 233280;
    };
}
function ridge(rand, baseY, amp, color, depth) {
    let pts = ["-60,380"];
    for (let x = -60; x <= 860; x += 46) {
        pts.push(x + "," + Math.round(baseY - rand() * amp));
    }
    pts.push("860,380");
    return (
        '<g class="layer" data-depth="' + depth + '"><polygon points="' + pts.join(" ") + '" fill="' + color + '"/></g>'
    );
}
function pine(x, y, h, color) {
    return (
        '<polygon points="' +
        (x - h * 0.3) +
        "," +
        y +
        " " +
        x +
        "," +
        (y - h) +
        " " +
        (x + h * 0.3) +
        "," +
        y +
        '" fill="' +
        color +
        '"/>' +
        '<polygon points="' +
        (x - h * 0.22) +
        "," +
        (y - h * 0.5) +
        " " +
        x +
        "," +
        (y - h * 1.18) +
        " " +
        (x + h * 0.22) +
        "," +
        (y - h * 0.5) +
        '" fill="' +
        color +
        '"/>'
    );
}
// Famous places drawn as simple pictures. Each one is a small drawing that stands on the ground line (y = 0).
let stone = "#efe6d4";
let shade = "#cdbfa6";
let ink = "#2b2a3a";
let goldColor = "#e9b94c";

function drawDome(color) {
    return (
        '<rect x="-130" y="-46" width="60" height="46" fill="#fff"/><rect x="70" y="-56" width="64" height="56" fill="#f4f1ea"/>' +
        '<rect x="-60" y="-70" width="120" height="70" fill="#f4f1ea"/>' +
        '<path d="M-50 -70 Q-50 -128 0 -128 Q50 -128 50 -70 Z" fill="' + color + '"/>' +
        '<rect x="-1.5" y="-150" width="3" height="22" fill="' + goldColor + '"/><rect x="-7" y="-144" width="14" height="3" fill="' + goldColor + '"/>' +
        '<path d="M-12 0 V-34 Q0 -48 12 -34 V0 Z" fill="' + ink + '"/>' +
        '<rect class="win" x="-110" y="-30" width="12" height="16" fill="' + color + '" opacity=".7"/><rect class="win" x="90" y="-36" width="12" height="18" fill="' + color + '" opacity=".7"/>'
    );
}

function drawPalms() {
    let s = '<ellipse cx="0" cy="0" rx="170" ry="14" fill="#e8d6a0"/>';
    [[-80, -22, 150], [8, 26, 190], [86, -12, 130]].forEach(function(p) {
        let x = p[0], lean = p[1], h = p[2];
        s += '<path d="M' + x + " 0 Q" + (x + lean * 0.4) + " " + -h * 0.6 + " " + (x + lean) + " " + -h + '" stroke="#6b4a2e" stroke-width="7" fill="none" stroke-linecap="round"/>';
        [[-52, 16], [-38, -14], [0, -26], [38, -14], [52, 16]].forEach(function(f) {
            s += '<path d="M' + (x + lean) + " " + -h + " q" + f[0] * 0.5 + " " + (f[1] - 16) + " " + f[0] + " " + f[1] + '" stroke="#2f7d4f" stroke-width="6" fill="none" stroke-linecap="round"/>';
        });
    });
    return s;
}

let monuments = {
    taj: function(g) {
        let s =
            '<rect x="-150" y="-10" width="300" height="10" fill="' + shade + '"/>' +
            '<rect x="-58" y="-78" width="116" height="68" fill="' + stone + '"/>' +
            '<path d="M-16 -10 V-52 Q0 -72 16 -52 V-10 Z" fill="' + ink + '"/>' +
            '<path class="win" d="M-9 -10 V-46 Q0 -60 9 -46 V-10 Z" fill="' + g + '" opacity=".6"/>' +
            '<path d="M-40 -78 Q-40 -140 0 -140 Q40 -140 40 -78 Z" fill="' + stone + '"/>' +
            '<rect x="-2.5" y="-172" width="5" height="34" fill="' + goldColor + '"/>' +
            '<path d="M-58 -78 Q-58 -100 -46 -100 Q-34 -100 -34 -78 Z" fill="' + stone + '"/><path d="M34 -78 Q34 -100 46 -100 Q58 -100 58 -78 Z" fill="' + stone + '"/>';
        [-112, 104].forEach(function(x) {
            s += '<rect x="' + x + '" y="-112" width="8" height="102" fill="' + stone + '"/><rect x="' + (x - 2) + '" y="-118" width="12" height="8" fill="' + shade + '"/><path d="M' + (x - 1) + " -118 Q" + (x + 4) + " -136 " + (x + 9) + ' -118 Z" fill="' + stone + '"/>';
        });
        return s;
    },
    tower: function(g) {
        return (
            '<path d="M-62 0 L-20 -150 L-7 -150 L-12 -196 L0 -252 L12 -196 L7 -150 L20 -150 L62 0 L44 0 L0 -96 L-44 0 Z" fill="' + ink + '"/>' +
            '<rect x="-26" y="-156" width="52" height="7" fill="' + ink + '"/><rect x="-18" y="-112" width="36" height="5" fill="' + ink + '"/>' +
            '<circle class="win" cx="0" cy="-256" r="4" fill="' + g + '"/>'
        );
    },
    colosseum: function(g) {
        let s =
            '<path d="M-150 0 V-70 Q0 -100 150 -70 V0 Z" fill="' + shade + '"/>' +
            '<path d="M-150 -70 Q0 -100 150 -70 V-98 Q0 -128 -150 -98 Z" fill="' + stone + '"/>';
        for (let i = -6; i <= 6; i++) {
            s += '<path d="M' + (i * 22 - 6) + ' -8 v-22 a6 6 0 0 1 12 0 v22 z" fill="' + ink + '"/>';
            s += '<path d="M' + (i * 22 - 6) + ' -42 v-18 a6 6 0 0 1 12 0 v18 z" fill="' + ink + '" opacity=".85"/>';
            if (i % 2 === 0) {
                s += '<rect class="win" x="' + (i * 22 - 4) + '" y="-90" width="8" height="12" fill="' + g + '" opacity=".6"/>';
            }
        }
        return s;
    },
    fuji: function() {
        return (
            '<path d="M-170 0 L-34 -148 L-12 -156 L12 -156 L34 -148 L170 0 Z" fill="#4c5b86"/>' +
            '<path d="M-36 -146 L-12 -156 L12 -156 L36 -146 L24 -136 L10 -146 L0 -132 L-12 -146 L-24 -134 Z" fill="#f1f4fa"/>'
        );
    },
    statue: function() {
        let s =
            '<rect x="-32" y="-52" width="64" height="52" fill="#b9b2a2"/><rect x="-24" y="-64" width="48" height="12" fill="#c9c1b0"/>' +
            '<path d="M-15 -64 L-10 -118 L10 -118 L15 -64 Z" fill="#6aa89a"/><circle cx="0" cy="-128" r="9" fill="#6aa89a"/>' +
            '<path d="M8 -118 L24 -156 L32 -153 L14 -112 Z" fill="#6aa89a"/><path class="win" d="M25 -158 L29 -182 L36 -158 Z" fill="#ffd27a"/>';
        [-50, -25, 0, 25, 50].forEach(function(a) {
            s += '<path d="M0 -134 L' + a * 0.5 + " " + (-152 + Math.abs(a) * 0.15) + '" stroke="#6aa89a" stroke-width="3"/>';
        });
        return s;
    },
    clock: function(g) {
        return (
            '<rect x="-150" y="-44" width="150" height="44" fill="' + shade + '"/><rect x="-140" y="-60" width="26" height="16" fill="' + stone + '"/><rect x="-100" y="-56" width="30" height="12" fill="' + stone + '"/>' +
            '<rect x="-16" y="-172" width="32" height="172" fill="#cbb98f"/><rect x="-21" y="-180" width="42" height="10" fill="#b8a578"/>' +
            '<path d="M-16 -180 L0 -238 L16 -180 Z" fill="#6c7a8a"/>' +
            '<circle class="win" cx="0" cy="-146" r="11" fill="' + g + '"/><circle cx="0" cy="-146" r="11" fill="none" stroke="' + ink + '" stroke-width="2"/>'
        );
    },
    pyramid: function() {
        return (
            '<path d="M-170 0 L-70 -118 L30 0 Z" fill="#d9b66d"/><path d="M-70 -118 L30 0 L-14 0 Z" fill="#b9934e"/>' +
            '<path d="M-40 0 L58 -172 L156 0 Z" fill="#e2c07a"/><path d="M58 -172 L156 0 L100 0 Z" fill="#bf9a52"/>' +
            '<path d="M100 0 L140 -70 L180 0 Z" fill="#d6b269"/>'
        );
    },
    opera: function(g) {
        return (
            '<rect x="-136" y="-14" width="272" height="14" fill="' + shade + '"/>' +
            '<path d="M-124 -14 Q-116 -90 -44 -120 Q-56 -70 -52 -14 Z" fill="#f6f1e7"/>' +
            '<path d="M-64 -14 Q-56 -122 30 -154 Q10 -82 18 -14 Z" fill="#fff"/>' +
            '<path d="M-2 -14 Q8 -98 80 -126 Q64 -72 68 -14 Z" fill="#f6f1e7"/>' +
            '<path d="M60 -14 Q70 -72 122 -90 Q110 -50 112 -14 Z" fill="#efe9dc"/>' +
            '<rect class="win" x="-112" y="-12" width="224" height="3" fill="' + g + '" opacity=".7"/>'
        );
    },
    christ: function() {
        return (
            '<path d="M-130 0 Q-70 -84 0 -96 Q70 -84 130 0 Z" fill="#3c5b4a"/>' +
            '<rect x="-22" y="-124" width="44" height="30" fill="#d8d2c6"/>' +
            '<path d="M-9 -124 L-8 -194 L8 -194 L9 -124 Z" fill="#ece6d8"/><rect x="-64" y="-190" width="128" height="9" rx="4" fill="#ece6d8"/><circle cx="0" cy="-202" r="8" fill="#ece6d8"/>'
        );
    },
    pagoda: function(g) {
        let s = '<rect x="-96" y="-8" width="192" height="8" fill="' + shade + '"/>';
        for (let t = 0; t < 5; t++) {
            let y = -8 - t * 36, w = 76 - t * 11;
            s += '<rect x="' + -(w - 8) + '" y="' + (y - 26) + '" width="' + 2 * (w - 8) + '" height="26" fill="#e0cfa8"/>';
            s += '<rect class="win" x="-6" y="' + (y - 20) + '" width="12" height="14" fill="' + g + '"/>';
            s += '<path d="M' + -(w + 14) + " " + (y - 26) + " Q" + -w / 2 + " " + (y - 30) + " 0 " + (y - 52) + " Q" + w / 2 + " " + (y - 30) + " " + (w + 14) + " " + (y - 26) + ' Z" fill="#8c3b2f"/>';
        }
        return s + '<rect x="-2" y="-232" width="4" height="30" fill="' + goldColor + '"/>';
    },
    wall: function() {
        return (
            '<path d="M-180 0 L-180 -40 L-110 -70 L-40 -62 L30 -100 L110 -118 L180 -150 L180 0 Z" fill="#6b7a62"/>' +
            '<path d="M-180 -44 L-110 -74 L-40 -66 L30 -104 L110 -122 L180 -154" fill="none" stroke="#a89878" stroke-width="10"/>' +
            '<path d="M-180 -50 L-110 -80 L-40 -72 L30 -110 L110 -128 L180 -160" fill="none" stroke="#cdbb92" stroke-width="3" stroke-dasharray="6 6"/>' +
            '<rect x="-52" y="-96" width="22" height="34" fill="#a89878"/><path d="M-56 -96 L-41 -112 L-26 -96 Z" fill="#7c4a4a"/>' +
            '<rect x="20" y="-134" width="22" height="34" fill="#a89878"/><path d="M16 -134 L31 -150 L46 -134 Z" fill="#7c4a4a"/>'
        );
    },
    castle: function(g) {
        return (
            '<rect x="-72" y="-72" width="144" height="72" fill="' + stone + '"/>' +
            '<rect x="-98" y="-120" width="30" height="120" fill="' + shade + '"/><path d="M-102 -120 L-83 -164 L-64 -120 Z" fill="#6f7f9c"/>' +
            '<rect x="68" y="-120" width="30" height="120" fill="' + shade + '"/><path d="M64 -120 L83 -164 L102 -120 Z" fill="#6f7f9c"/>' +
            '<rect x="-18" y="-150" width="36" height="150" fill="' + stone + '"/><path d="M-24 -150 L0 -206 L24 -150 Z" fill="#7c4a4a"/>' +
            '<rect class="win" x="-6" y="-120" width="12" height="18" fill="' + g + '"/><rect class="win" x="-44" y="-50" width="12" height="18" fill="' + g + '"/><rect class="win" x="32" y="-50" width="12" height="18" fill="' + g + '"/>' +
            '<rect class="win" x="-89" y="-100" width="12" height="16" fill="' + g + '"/><rect class="win" x="77" y="-100" width="12" height="16" fill="' + g + '"/>'
        );
    },
    cathedral: function(g) {
        return (
            '<rect x="-24" y="-82" width="48" height="82" fill="' + shade + '"/>' +
            '<rect x="-72" y="-116" width="48" height="116" fill="' + stone + '"/><rect x="24" y="-116" width="48" height="116" fill="' + stone + '"/>' +
            '<rect x="-72" y="-128" width="48" height="12" fill="' + shade + '"/><rect x="24" y="-128" width="48" height="12" fill="' + shade + '"/>' +
            '<path d="M-6 -82 L0 -156 L6 -82 Z" fill="' + ink + '"/><circle class="win" cx="0" cy="-48" r="14" fill="' + g + '"/>' +
            '<path d="M-58 0 V-62 a8 8 0 0 1 16 0 V0 Z" fill="' + ink + '"/><path d="M42 0 V-62 a8 8 0 0 1 16 0 V0 Z" fill="' + ink + '"/>'
        );
    },
    mosque: function(g) {
        let s =
            '<rect x="-96" y="-60" width="192" height="60" fill="' + stone + '"/>' +
            '<path d="M-60 -60 Q-60 -132 0 -132 Q60 -132 60 -60 Z" fill="#dcd5c5"/>' +
            '<path d="M-96 -60 Q-96 -90 -78 -90 Q-60 -90 -60 -60 Z" fill="#dcd5c5"/><path d="M60 -60 Q60 -90 78 -90 Q96 -90 96 -60 Z" fill="#dcd5c5"/>';
        [-128, 120].forEach(function(x) {
            s += '<rect x="' + x + '" y="-176" width="9" height="176" fill="' + stone + '"/><path d="M' + (x - 2) + " -176 L" + (x + 4.5) + " -202 L" + (x + 11) + ' -176 Z" fill="' + goldColor + '"/>';
        });
        for (let i = -3; i <= 3; i++) {
            s += '<path class="win" d="M' + (i * 22 - 5) + ' -4 v-30 a5 5 0 0 1 10 0 v30 z" fill="' + g + '" opacity=".75"/>';
        }
        return s + '<rect x="-1.5" y="-152" width="3" height="20" fill="' + goldColor + '"/>';
    },
    bridge: function() {
        let s =
            '<rect x="-200" y="-30" width="400" height="8" fill="#c0392b"/>' +
            '<rect x="-98" y="-170" width="10" height="170" fill="#c0392b"/><rect x="88" y="-170" width="10" height="170" fill="#c0392b"/>' +
            '<rect x="-102" y="-110" width="18" height="5" fill="#c0392b"/><rect x="84" y="-110" width="18" height="5" fill="#c0392b"/>' +
            '<path d="M-200 -34 Q-150 -34 -94 -166 Q0 -40 94 -166 Q150 -34 200 -34" fill="none" stroke="#c0392b" stroke-width="3"/>';
        for (let x = -80; x <= 80; x += 16) {
            s += '<path d="M' + x + " -30 V" + (-34 - Math.abs(x) * 0.25) + '" stroke="#c0392b" stroke-width="1"/>';
        }
        return s;
    },
    temple: function() {
        let s =
            '<rect x="-128" y="-12" width="256" height="12" fill="' + shade + '"/><rect x="-118" y="-20" width="236" height="8" fill="' + stone + '"/>' +
            '<rect x="-112" y="-108" width="224" height="88" fill="' + ink + '" opacity=".4"/>';
        for (let i = 0; i < 8; i++) {
            s += '<rect x="' + (-104 + i * 29) + '" y="-108" width="12" height="88" fill="' + stone + '"/>';
        }
        return s + '<rect x="-120" y="-122" width="240" height="14" fill="' + stone + '"/><path d="M-126 -122 L0 -164 L126 -122 Z" fill="' + stone + '"/>';
    },
    palm: drawPalms,
    torii: function() {
        return (
            '<rect x="-72" y="-124" width="14" height="124" fill="#d2402f"/><rect x="58" y="-124" width="14" height="124" fill="#d2402f"/>' +
            '<path d="M-110 -132 Q0 -114 110 -132 L116 -146 Q0 -128 -116 -146 Z" fill="#d2402f"/>' +
            '<rect x="-84" y="-100" width="168" height="9" fill="#d2402f"/><rect x="-7" y="-124" width="14" height="24" fill="' + ink + '"/>'
        );
    },
    skyline: function(g) {
        let s = "";
        [[-130, 40, 90], [-88, 30, 150], [-50, 34, 112], [42, 38, 140], [86, 30, 100], [124, 40, 72]].forEach(function(b, i) {
            s += '<rect x="' + b[0] + '" y="' + -b[2] + '" width="' + b[1] + '" height="' + b[2] + '" fill="#39486a"/>';
            for (let k = 0; k < 4; k++) {
                s += '<rect class="win" x="' + (b[0] + 5 + (k % 2) * (b[1] / 2 - 2)) + '" y="' + (-b[2] + 12 + k * 18 + i * 3) + '" width="6" height="8" fill="' + g + '" opacity=".8"/>';
            }
        });
        return s + '<path d="M-15 0 L-10 -120 L-6 -190 L0 -270 L6 -190 L10 -120 L15 0 Z" fill="#4a5a7c"/>';
    },
    arch: function(g) {
        return (
            '<path d="M-104 0 V-124 H104 V0 H72 V-84 Q0 -134 -72 -84 V0 Z" fill="' + stone + '"/>' +
            '<rect x="-110" y="-146" width="220" height="24" fill="' + stone + '"/><rect x="-110" y="-152" width="220" height="6" fill="' + shade + '"/>' +
            '<path class="win" d="M-66 0 V-80 Q0 -124 66 -80 V0 Z" fill="' + g + '" opacity=".28"/>'
        );
    },
    canal: function(g) {
        let s = "";
        [["#b5654a", 100], ["#d9b37a", 124], ["#7a8fa6", 108], ["#c98d6b", 130], ["#8aa28c", 98]].forEach(function(h, i) {
            let x = -100 + i * 40;
            s += '<rect x="' + x + '" y="' + -h[1] + '" width="38" height="' + h[1] + '" fill="' + h[0] + '"/><path d="M' + (x - 2) + " " + -h[1] + " L" + (x + 19) + " " + (-h[1] - 22) + " L" + (x + 40) + " " + -h[1] + ' Z" fill="#6b4a3a"/>';
            s += '<rect class="win" x="' + (x + 7) + '" y="' + (-h[1] + 18) + '" width="9" height="14" fill="' + g + '"/><rect class="win" x="' + (x + 22) + '" y="' + (-h[1] + 18) + '" width="9" height="14" fill="' + g + '"/><rect class="win" x="' + (x + 14) + '" y="' + (-h[1] + 52) + '" width="9" height="14" fill="' + g + '"/>';
        });
        return s;
    },
    alp: function() {
        return (
            '<path d="M-210 0 L-90 -122 L-60 -102 L-10 -196 L30 -144 L60 -164 L124 -82 L210 0 Z" fill="#5a6b95"/>' +
            '<path d="M-10 -196 L-30 -156 L-14 -164 L0 -150 L16 -164 L30 -144 Z" fill="#f2f6fc"/><path d="M60 -164 L48 -142 L60 -148 L72 -140 Z" fill="#f2f6fc"/><path d="M-90 -122 L-100 -106 L-88 -110 L-76 -104 Z" fill="#f2f6fc"/>'
        );
    },
    lighthouse: function(g) {
        return (
            '<path d="M-60 0 Q-30 -22 0 -12 Q30 -24 60 0 Z" fill="' + ink + '"/>' +
            '<path d="M-20 -8 L-13 -142 L13 -142 L20 -8 Z" fill="#f1ece0"/>' +
            '<path d="M-17 -38 L17 -38 L16 -58 L-16 -58 Z" fill="#c0392b"/><path d="M-15 -98 L15 -98 L14 -118 L-14 -118 Z" fill="#c0392b"/>' +
            '<rect x="-18" y="-150" width="36" height="8" fill="' + ink + '"/><rect class="win" x="-10" y="-178" width="20" height="28" fill="' + g + '"/><path d="M-14 -178 L0 -198 L14 -178 Z" fill="#c0392b"/>'
        );
    },
    dome: function() {
        return drawDome("#3b6fc4");
    },
    gdome: function() {
        return drawDome("#e0a93c");
    },
    pisa: function() {
        let s = '<g transform="rotate(-6)"><rect x="-22" y="-150" width="44" height="150" fill="#f3efe4"/>';
        for (let y = -20; y > -150; y -= 20) {
            s += '<rect x="-22" y="' + y + '" width="44" height="3" fill="#cfc6b0"/>';
            for (let c = -16; c <= 12; c += 8) {
                s += '<rect x="' + c + '" y="' + (y + 5) + '" width="4" height="12" fill="#b9ae96"/>';
            }
        }
        return s + '<rect x="-14" y="-172" width="28" height="22" fill="#e9e2d0"/><rect x="-17" y="-178" width="34" height="6" fill="#8a5a44"/></g>';
    },
    stones: function() {
        let s = "";
        [-90, -52, 14, 52].forEach(function(x) {
            s += '<rect x="' + x + '" y="-74" width="18" height="74" fill="#8d8a86"/>';
        });
        return s + '<rect x="-96" y="-88" width="74" height="14" fill="#9a9792"/><rect x="8" y="-88" width="74" height="14" fill="#9a9792"/><rect x="-24" y="-52" width="16" height="52" fill="#7f7c78"/><rect x="26" y="-44" width="14" height="44" fill="#7f7c78"/>';
    },
    windmill: function(g) {
        let s = "";
        [[0, 1], [-96, 0.7]].forEach(function(m) {
            s += '<g transform="translate(' + m[0] + ',0) scale(' + m[1] + ')">' +
                '<path d="M-26 0 L-16 -112 L16 -112 L26 0 Z" fill="#cdbf9f"/><path d="M-20 -112 Q0 -140 20 -112 Z" fill="#7a3f2c"/><path class="win" d="M-6 0 V-24 a6 6 0 0 1 12 0 V0 Z" fill="' + g + '"/>' +
                '<g transform="translate(0,-122)"><rect x="-3" y="-82" width="6" height="82" fill="#5d4a36"/><rect x="-3" y="0" width="6" height="82" fill="#5d4a36"/><rect x="-82" y="-3" width="82" height="6" fill="#5d4a36"/><rect x="0" y="-3" width="82" height="6" fill="#5d4a36"/>' +
                '<rect x="6" y="-80" width="22" height="50" fill="none" stroke="#5d4a36" stroke-width="2"/><rect x="-28" y="30" width="22" height="50" fill="none" stroke="#5d4a36" stroke-width="2"/><rect x="30" y="6" width="50" height="22" fill="none" stroke="#5d4a36" stroke-width="2"/><rect x="-80" y="-28" width="50" height="22" fill="none" stroke="#5d4a36" stroke-width="2"/></g></g>';
        });
        return s;
    },
    moai: function() {
        let s = "";
        [[-70, 0.85], [0, 1.1], [72, 0.9]].forEach(function(m) {
            s += '<g transform="translate(' + m[0] + ',0) scale(' + m[1] + ')"><path d="M-15 0 L-19 -92 Q-19 -116 0 -116 Q19 -116 19 -92 L15 0 Z" fill="#7a7068"/><rect x="-15" y="-98" width="30" height="8" fill="#5a524a"/><path d="M-3 -90 L3 -90 L2 -62 L-2 -62 Z" fill="#6b625a"/></g>';
        });
        return s;
    },
};

function houseShape(type, x, y, glow) {
    // a famous place instead of a house
    if (monuments[type]) {
        // very tall places are drawn a little smaller so they fit in the wide picture
        let size = { tower: 0.85, skyline: 0.85, clock: 0.9, pagoda: 0.9 }[type] || 1;
        return '<g class="house" transform="translate(' + x + "," + y + ") scale(" + size + ')">' + monuments[type](glow) + "</g>";
    }
    let s = '<g class="house" transform="translate(' + x + "," + y + ')">';
    if (type === "glass") {
        s +=
            '<rect x="-92" y="-70" width="184" height="10" fill="#0d151b"/><rect x="-86" y="-60" width="172" height="60" fill="#1b2a33"/>' +
            '<rect class="win" x="-78" y="-54" width="104" height="48" fill="' +
            glow +
            '"/><rect class="win" x="34" y="-54" width="44" height="48" fill="' +
            glow +
            '" opacity=".75"/>';
    } else if (type === "villa") {
        s +=
            '<rect x="-96" y="-56" width="192" height="56" fill="#d9d2c4"/><polygon points="-104,-56 -70,-86 70,-86 104,-56" fill="#8a4f3d"/>' +
            '<rect class="win" x="-80" y="-42" width="30" height="34" fill="' +
            glow +
            '"/><rect class="win" x="-30" y="-42" width="30" height="34" fill="' +
            glow +
            '"/><rect class="win" x="20" y="-42" width="30" height="34" fill="' +
            glow +
            '"/><rect x="66" y="-38" width="22" height="38" fill="#5b3a2c"/>';
    } else {
        s +=
            '<rect x="48" y="-118" width="16" height="40" fill="#4b3a33"/><circle class="smoke" cx="56" cy="-126" r="7" fill="#ffffff" opacity=".35"/><circle class="smoke" cx="56" cy="-126" r="9" fill="#ffffff" opacity=".25"/>' +
            '<polygon points="-98,-50 0,-112 98,-50" fill="#3b2a24"/><rect x="-74" y="-50" width="148" height="50" fill="#6a4a38"/>' +
            '<rect class="win" x="-58" y="-38" width="34" height="30" fill="' +
            glow +
            '"/><rect class="win" x="24" y="-38" width="34" height="30" fill="' +
            glow +
            '"/><rect x="-12" y="-36" width="24" height="36" fill="#3b2a24"/>';
    }
    return s + "</g>";
}

function makeScene(preset, houseType, seed, houseX, view) {
    let p = presets[preset] || presets.dusk;
    let rand = seeded(seed || 7);
    let id = "sc" + sceneCount++;
    let hx = houseX || 420;
    let svg =
        '<svg class="scene" viewBox="' + (view || "0 0 800 500") + '" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>' +
        '<linearGradient id="' +
        id +
        's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' +
        p.sky[0] +
        '"/><stop offset="1" stop-color="' +
        p.sky[1] +
        '"/></linearGradient>' +
        '<linearGradient id="' +
        id +
        'w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' +
        p.water[0] +
        '"/><stop offset="1" stop-color="' +
        p.water[1] +
        '"/></linearGradient>' +
        '<radialGradient id="' +
        id +
        'g"><stop offset="0" stop-color="' +
        (p.sun ? p.sun[0] : "#fff") +
        '" stop-opacity=".85"/><stop offset="1" stop-color="' +
        (p.sun ? p.sun[0] : "#fff") +
        '" stop-opacity="0"/></radialGradient></defs>' +
        '<rect width="800" height="500" fill="url(#' +
        id +
        's)"/>';
    if (p.stars) {
        for (let i = 0; i < 70; i++) {
            svg +=
                '<circle class="star" cx="' +
                Math.round(rand() * 800) +
                '" cy="' +
                Math.round(rand() * 230) +
                '" r="' +
                (rand() * 1.4 + 0.4).toFixed(1) +
                '" fill="#fff" opacity=".85"/>';
        }
    }
    if (p.sun) {
        svg +=
            '<g class="layer" data-depth="3"><circle cx="' +
            p.sun[1] +
            '" cy="' +
            p.sun[2] +
            '" r="110" fill="url(#' +
            id +
            'g)"/><circle cx="' +
            p.sun[1] +
            '" cy="' +
            p.sun[2] +
            '" r="28" fill="' +
            p.sun[0] +
            '"/></g>';
    }
    for (let i = 0; i < 3; i++) {
        let cx = 100 + i * 280 + rand() * 80,
            cy = 70 + rand() * 90;
        svg +=
            '<g class="cloud" opacity=".55" fill="' +
            p.cloud +
            '"><ellipse cx="' +
            cx +
            '" cy="' +
            cy +
            '" rx="60" ry="14"/><ellipse cx="' +
            (cx + 30) +
            '" cy="' +
            (cy - 10) +
            '" rx="40" ry="14"/><ellipse cx="' +
            (cx - 34) +
            '" cy="' +
            (cy - 6) +
            '" rx="30" ry="10"/></g>';
    }
    if (preset === "night") {
        // Northern lights above the mountains
        svg +=
            '<defs><linearGradient id="' + id + 'a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5dffb0" stop-opacity="0"/><stop offset=".45" stop-color="#4de3c1" stop-opacity=".5"/><stop offset="1" stop-color="#9b6bff" stop-opacity="0"/></linearGradient></defs>' +
            '<path class="aurora" d="M-40 150 Q160 70 360 130 T800 100 L840 230 Q620 190 420 240 T-40 250 Z" fill="url(#' + id + 'a)" opacity=".75"/>';
    }
    svg += ridge(rand, 250, 110, p.m[0], 4) + ridge(rand, 290, 90, p.m[1], 8) + ridge(rand, 325, 60, p.m[2], 14);
    svg += '<rect y="345" width="800" height="155" fill="url(#' + id + 'w)"/>';
    if (p.sun) {
        svg +=
            '<ellipse class="ripple" cx="' +
            p.sun[1] +
            '" cy="385" rx="70" ry="7" fill="' +
            p.sun[0] +
            '" opacity=".4"/>';
    }
    for (let i = 0; i < 9; i++) {
        svg +=
            '<rect class="ripple" x="' +
            Math.round(rand() * 700) +
            '" y="' +
            Math.round(365 + rand() * 90) +
            '" width="' +
            Math.round(40 + rand() * 90) +
            '" height="2" fill="#fff" opacity=".16"/>';
    }
    // Richer water: the house mirrored in the lake, a glow around the windows, light on the water and a soft mist
    let warm = ["dusk", "night", "gold", "dawn"].includes(preset);
    svg +=
        "<defs>" +
        '<linearGradient id="' + id + 'f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
        '<mask id="' + id + 'm"><rect x="0" y="352" width="800" height="110" fill="url(#' + id + 'f)"/></mask>' +
        '<radialGradient id="' + id + 'h"><stop offset="0" stop-color="' + p.glow + '" stop-opacity="' + (warm ? ".55" : ".25") + '"/><stop offset="1" stop-color="' + p.glow + '" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="' + id + 'k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p.glow + '" stop-opacity=".45"/><stop offset="1" stop-color="' + p.glow + '" stop-opacity="0"/></linearGradient>' +
        '<linearGradient id="' + id + 'x" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p.cloud + '" stop-opacity="0"/><stop offset=".5" stop-color="' + p.cloud + '" stop-opacity=".38"/><stop offset="1" stop-color="' + p.cloud + '" stop-opacity="0"/></linearGradient>' +
        "</defs>" +
        '<rect class="mist" x="-100" y="292" width="1000" height="70" fill="url(#' + id + 'x)"/>' +
        '<rect class="streak" x="' + (hx - 70) + '" y="356" width="140" height="80" fill="url(#' + id + 'k)" opacity="' + (warm ? ".65" : ".28") + '"/>' +
        '<g mask="url(#' + id + 'm)" opacity=".5"><g transform="translate(0,704) scale(1,-1)">' +
        houseShape(houseType, hx, 352, p.glow).replace(/ class="(?:win|smoke)"/g, "") +
        "</g></g>" +
        '<ellipse class="halo" cx="' + hx + '" cy="322" rx="150" ry="70" fill="url(#' + id + 'h)"/>';
    svg +=
        '<g class="layer" data-depth="18"><ellipse cx="' +
        hx +
        '" cy="354" rx="' +
        (monuments[houseType] ? 230 : 150) +
        '" ry="16" fill="' +
        p.land +
        '"/>' +
        houseShape(houseType, hx, 352, p.glow);
    for (let i = 0; i < 5 && !monuments[houseType]; i++) {
        svg += pine(hx - 170 + i * 26 + rand() * 12, 354, 40 + rand() * 30, p.land);
    }
    svg += "</g>";
    svg +=
        '<g class="layer" data-depth="30"><polygon points="-20,500 -20,452 120,432 300,458 520,446 820,428 820,500" fill="' +
        p.land +
        '"/>';
    for (let i = 0; i < 9; i++) {
        svg += pine(Math.round(rand() * 800), 470 + rand() * 20, 70 + rand() * 60, p.land);
    }
    svg += "</g>";
    if (["day", "dawn", "gold", "forest", "mist"].includes(preset)) {
        for (let i = 0; i < 3; i++) {
            svg +=
                '<g class="bird"><path d="M0 0 q6 -7 12 0 q6 -7 12 0" fill="none" stroke="' +
                p.land +
                '" stroke-width="1.6" transform="translate(' +
                (40 + i * 60) +
                "," +
                Math.round(70 + rand() * 80) +
                ')"/></g>';
        }
    }
    if (["dusk", "night", "forest", "gold"].includes(preset)) {
        for (let i = 0; i < 14; i++) {
            svg +=
                '<circle class="fly" cx="' +
                Math.round(rand() * 800) +
                '" cy="' +
                Math.round(300 + rand() * 150) +
                '" r="2.2" fill="' +
                p.glow +
                '" opacity=".8"/>';
        }
    }
    if (preset === "snow") {
        for (let i = 0; i < 50; i++) {
            svg +=
                '<circle class="flake" cx="' +
                Math.round(rand() * 800) +
                '" cy="' +
                Math.round(rand() * 380) +
                '" r="' +
                (1 + rand() * 1.8).toFixed(1) +
                '" fill="#fff" opacity=".85"/>';
        }
    }
    return svg + "</svg>";
}

// Fill every .scene-box (hero, banners, property header, sign in panel)
document.querySelectorAll(".scene-box").forEach(function(box) {
    box.innerHTML = makeScene(
        box.dataset.scene,
        box.dataset.house,
        Number(box.dataset.seed) || 5,
        Number(box.dataset.x) || 420,
    );
});

document.querySelectorAll("[data-photos]").forEach(function(box) {
    loadPhotos(box.dataset.photos.split(","), function(urls) {
        startSlideshow(box, urls);
    });
});


// Safety net for pages saved from an older version: load the two fonts and give the logo its italic Nest
if (!document.querySelector('link[href*="Playfair"]')) {
    let fontLink = document.createElement("link");
    fontLink.rel = "stylesheet";
    fontLink.href =
        "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400..600;1,400..600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";
    document.head.appendChild(fontLink);
}
document.querySelectorAll(".logo").forEach(function(logo) {
    if (!logo.querySelector("em")) {
        let icon = logo.querySelector("i");
        logo.innerHTML = (icon ? icon.outerHTML + " " : "") + "<span>Stay<em>Nest</em></span>";
    }
});

// Navbar
let navbar = document.getElementById("navbar");
let navLinks = document.getElementById("navLinks");
let navButtons = document.getElementById("navButtons");

if (navLinks && session && session.role === "admin") {
    navLinks.insertAdjacentHTML(
        "beforeend",
        '<li><a href="admin.html"' +
            (location.pathname.endsWith("admin.html") ? ' class="active"' : "") +
            ">Admin</a></li>",
    );
}
if (navLinks && session && session.role !== "admin") {
    let here = location.pathname.split("/").pop();
    [
        ["trips.html", "My Trips"],
        ["favourites.html", "Saved"],
    ].forEach(function(l) {
        navLinks.insertAdjacentHTML(
            "beforeend",
            '<li><a href="' + l[0] + '"' + (here === l[0] ? ' class="active"' : "") + ">" + l[1] + "</a></li>",
        );
    });
}
if (navLinks && !session) {
    navLinks.insertAdjacentHTML("beforeend", '<li class="only-mobile"><a href="auth.html#login">Log In</a></li>');
}
if (navLinks) {
    let current = location.pathname.split("/").pop() || "index.html";
    // a country page belongs to the Destinations link
    if (current === "country.html") {
        current = "destinations.html";
    }
    navLinks.querySelectorAll("a").forEach(function(a) {
        a.classList.toggle("active", a.getAttribute("href") === current);
    });
}
// Dark mode button
let themeBtn = document.getElementById("themeBtn");
// The switch holds a sliding knob and two small icons (sun and moon)
let themeIcons =
    '<span class="knob"></span>' +
    '<svg class="ic sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' +
    '<svg class="ic moon" viewBox="0 0 24 24" fill="currentColor"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';

function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    if (themeBtn) {
        if (themeBtn.children.length === 0) {
            themeBtn.innerHTML = themeIcons;
        }
        themeBtn.setAttribute("aria-pressed", t === "dark");
        themeBtn.setAttribute("aria-label", t === "dark" ? "Switch to light mode" : "Switch to dark mode");
        themeBtn.setAttribute("title", t === "dark" ? "Switch to light mode" : "Switch to dark mode");
    }
}
applyTheme(DB.get("theme", "light"));
if (themeBtn) {
    themeBtn.addEventListener("click", function() {
        let t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        DB.set("theme", t);
        // Colours fade smoothly for a moment while the theme changes
        document.documentElement.classList.add("theme-fade");
        applyTheme(t);
        setTimeout(function() {
            document.documentElement.classList.remove("theme-fade");
        }, 700);
    });
}
// Phone menu button
let menuBtn = document.getElementById("menuBtn");
if (menuBtn) {
    menuBtn.addEventListener("click", function() {
        menuBtn.setAttribute("aria-expanded", navbar.classList.toggle("open"));
    });
}
if (session && navButtons) {
    navButtons.innerHTML =
        "<span>Hi, " + esc(session.name.split(" ")[0]) + '</span><button id="logoutBtn">Log out</button>';
    document.getElementById("logoutBtn").addEventListener("click", function() {
        DB.set("session", null);
        location.href = "index.html";
    });
}
function updateNavbar() {
    if (navbar) {
        navbar.classList.toggle("solid", window.scrollY > 40);
    }
}
window.addEventListener("scroll", updateNavbar);
updateNavbar();


// Where to? search with countries (like Airbnb)
function attachAutocomplete(input, onPick, options) {
    options = options || {};
    let wrap = document.createElement("div");
    wrap.className = "ac-wrap";
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    input.setAttribute("autocomplete", "off");
    let box = document.createElement("div");
    box.className = "ac" + (options.up ? " up" : "");
    box.hidden = true;
    wrap.appendChild(box);
    let items = [],
        index = -1;

    function pick(item) {
        box.hidden = true;
        onPick(item);
    }
    function option(item) {
        items.push(item);
        let icon = item.type === "place" ? '<i class="fa-solid fa-location-dot"></i>' : flagImg(item.code);
        return (
            '<button type="button" class="opt" data-i="' +
            (items.length - 1) +
            '"><span class="ico">' +
            icon +
            "</span><span><b>" +
            esc(item.value) +
            "</b><small>" +
            esc(item.sub) +
            "</small></span></button>"
        );
    }
    function render() {
        let q = input.value.trim().toLowerCase(),
            html = "";
        items = [];
        index = -1;
        if (!q) {
            html =
                '<h4>Search by region</h4><div class="regions">' +
                regions
                    .map(function(r) {
                        items.push({ type: "region", value: r.name });
                        return (
                            '<button type="button" class="region-btn" data-i="' +
                            (items.length - 1) +
                            '"><i class="fa-solid ' +
                            r.icon +
                            '"></i> ' +
                            r.name +
                            "</button>"
                        );
                    })
                    .join("") +
                "</div><h4>Popular countries</h4>" +
                ["India", "France", "Japan", "Italy", "United States", "Greece"]
                    .map(function(n) {
                        let c = countries.find(function(x) {
                            return x.name === n;
                        });
                        return option({ type: "country", value: c.name, sub: c.region, code: c.code });
                    })
                    .join("");
        } else {
            let found = [];
            countries.forEach(function(c) {
                if ((c.name + " " + c.alias.join(" ")).toLowerCase().includes(q) || c.code === q) {
                    found.push({ type: "country", value: c.name, sub: c.region, code: c.code });
                }
                c.places.forEach(function(pl) {
                    if (pl.toLowerCase().includes(q)) {
                        found.push({ type: "place", value: pl, sub: c.name, code: c.code });
                    }
                });
            });
            found = found.slice(0, 8);
            html = found.length
                ? "<h4>Suggestions</h4>" + found.map(option).join("")
                : '<p class="sub none">No match yet. Press Enter to search anyway.</p>';
        }
        box.innerHTML = html;
        box.hidden = false;

        // Keep the list inside the screen: below the navbar when it opens upward, above the bottom edge when it opens downward
        let rect = input.getBoundingClientRect();
        if (options.up) {
            // Open upward when there is room above the box, otherwise open downward
            let above = rect.top - 100;
            let below = window.innerHeight - rect.bottom - 20;
            let openUp = above >= Math.min(260, below);
            box.classList.toggle("up", openUp);
            box.style.maxHeight = Math.max(160, openUp ? above : below) + "px";
        } else {
            box.style.maxHeight = Math.max(220, Math.min(420, window.innerHeight - rect.bottom - 20)) + "px";
        }
        if (window.gsap) {
            gsap.from(box.querySelectorAll(".opt, .region-btn"), {
                y: 12,
                autoAlpha: 0,
                stagger: 0.03,
                duration: 0.3,
                clearProps: "all",
            });
        }
    }
    function mark(i) {
        let all = box.querySelectorAll("[data-i]");
        all.forEach(function(el) {
            el.classList.remove("on");
        });
        index = (i + all.length) % all.length;
        all[index].classList.add("on");
        all[index].scrollIntoView({ block: "nearest" });
    }
    box.addEventListener("mousedown", function(e) {
        let b = e.target.closest("[data-i]");
        if (b) {
            e.preventDefault();
            pick(items[b.dataset.i]);
        }
    });
    input.addEventListener("focus", render);
    input.addEventListener("input", render);
    input.addEventListener("blur", function() {
        setTimeout(function() {
            box.hidden = true;
        }, 150);
    });
    input.addEventListener("keydown", function(e) {
        if (box.hidden && e.key === "ArrowDown") {
            render();
        }
        if (e.key === "ArrowDown") {
            e.preventDefault();
            mark(index + 1);
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            mark(index - 1);
        } else if (e.key === "Escape") {
            box.hidden = true;
        } else if (e.key === "Enter") {
            if (index >= 0) {
                e.preventDefault();
                pick(items[Number(box.querySelectorAll("[data-i]")[index].dataset.i)]);
            } else {
                box.hidden = true;
                if (options.onEnter) {
                    options.onEnter();
                }
            }
        }
    });
}


// Home and Explore: property cards
function buildCards(boxId, list) {
    let box = document.getElementById(boxId);
    if (!box) {
        return;
    }
    box.innerHTML = "";
    if (list.length === 0) {
        box.innerHTML = '<p class="empty">No properties match your search.</p>';
        return;
    }
    list.forEach(function(p, i) {
        let card = document.createElement("a");
        card.className = "card";
        card.href = "property.html?id=" + p.id;
        card.innerHTML =
            '<div class="thumb"><div class="scene-box" data-i="' +
            i +
            '"></div>' +
            '<span class="tag rate"><i class="fa-solid fa-star"></i> ' +
            ratingText(p.id) +
            "</span>" +
            '<span class="tag cost">' +
            money(p.price) +
            " / night</span></div>" +
            '<div class="card-info"><h3>' +
            esc(p.name) +
            "</h3>" +
            '<p class="loc"><i class="fa-solid fa-location-dot"></i> ' +
            esc(p.city) +
            ", " +
            esc(p.country) +
            "</p>" +
            '<div class="card-stats"><div><span><i class="fa-solid fa-bed"></i> ' +
            p.beds +
            '</span><span><i class="fa-solid fa-bath"></i> ' +
            p.baths +
            '</span><span><i class="fa-solid fa-user"></i> ' +
            p.guests +
            "</span></div><b>View</b></div></div>";
        let sceneBox = card.querySelector(".scene-box");
        sceneBox.innerHTML = makeScene(p.scene, p.house, i * 7 + 3, 420);
        loadPhotos((p.photos || []).slice(0, 1), function(urls) {
            startSlideshow(sceneBox, urls);
        });
        if (window.gsap && window.matchMedia("(hover: hover)").matches) {
            card.addEventListener("mousemove", function(e) {
                let r = card.getBoundingClientRect();
                let x = (e.clientX - r.left) / r.width - 0.5,
                    y = (e.clientY - r.top) / r.height - 0.5;
                gsap.to(card, {
                    rotateY: x * 8,
                    rotateX: -y * 8,
                    y: -8,
                    transformPerspective: 900,
                    duration: 0.4,
                    ease: "power2.out",
                });
            });
            card.addEventListener("mouseleave", function() {
                gsap.to(card, { rotateX: 0, rotateY: 0, y: 0, duration: 0.5 });
            });
        }
        box.appendChild(card);
    });
}
// Home page: show exactly two full rows of cards, so there is never an empty space at the end of a row
function showFeatured() {
    let grid = document.getElementById("featuredGrid");
    if (!grid) {
        return;
    }
    // Ask the browser how many columns the grid has right now
    let columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
    if (grid.dataset.columns === String(columns)) {
        return;
    }
    grid.dataset.columns = columns;
    buildCards("featuredGrid", DB.get("properties", []).slice(0, columns * 2));
}
showFeatured();
window.addEventListener("resize", showFeatured);

let searchBox = document.getElementById("searchLocation");
let sortBox = document.getElementById("sortBy");

function showExplore() {
    let text = searchBox.value.toLowerCase();
    let region = document.getElementById("fRegion").value;
    let maxPrice = Number(document.getElementById("fPrice").value);
    let minBeds = Number(document.getElementById("fBeds").value);
    let guests = Number(document.getElementById("fGuests").value) || 1;
    let from = document.getElementById("fIn").value,
        to = document.getElementById("fOut").value;
    document.getElementById("fPriceOut").textContent = maxPrice >= 500 ? "Any price" : "up to " + money(maxPrice);
    let taken = DB.get("bookings", []).filter(function(b) {
        return b.status !== "cancelled";
    });
    let list = DB.get("properties", []).filter(function(p) {
        if (!(p.name + " " + p.city + " " + p.country + " " + aliasesOf(p.country)).toLowerCase().includes(text)) {
            return false;
        }
        if (region && regionOf(p.country) !== region) {
            return false;
        }
        if (activeCat && !(p.tags || []).includes(activeCat)) {
            return false;
        }
        if (maxPrice < 500 && p.price > maxPrice) {
            return false;
        }
        if (p.beds < minBeds || p.guests < guests) {
            return false;
        }
        if (
            from &&
            to &&
            taken.some(function(b) {
                return b.propId === p.id && b.checkIn < to && b.checkOut > from;
            })
        ) {
            return false;
        }
        return true;
    });
    if (sortBox.value === "low") {
        list.sort(function(a, b) {
            return a.price - b.price;
        });
    }
    if (sortBox.value === "high") {
        list.sort(function(a, b) {
            return b.price - a.price;
        });
    }
    if (sortBox.value === "rating") {
        list.sort(function(a, b) {
            return (ratingOf(b.id) ? ratingOf(b.id).avg : 0) - (ratingOf(a.id) ? ratingOf(a.id).avg : 0);
        });
    }
    document.getElementById("resultCount").textContent =
        list.length +
        (list.length === 1 ? " stay found" : " stays found") +
        (list.length === 0 ? ". Try another place, region or category." : "");
    buildCards("exploreGrid", list);
    if (window.gsap) {
        gsap.from("#exploreGrid .card", { y: 40, autoAlpha: 0, stagger: 0.06, duration: 0.5, clearProps: "all" });
    }
}
let activeCat = "";
function moveIndicator(row, btn) {
    let ind = row.querySelector(".tab-ind");
    if (!ind || !btn) {
        return;
    }
    if (window.gsap) {
        gsap.to(ind, { x: btn.offsetLeft, width: btn.offsetWidth, duration: 0.45, ease: "power3.out" });
    } else {
        ind.style.left = btn.offsetLeft + "px";
        ind.style.width = btn.offsetWidth + "px";
    }
}
if (searchBox) {
    searchBox.value = new URLSearchParams(location.search).get("q") || "";
    let regionBox = document.getElementById("fRegion");
    regionBox.innerHTML =
        '<option value="">All regions</option>' +
        regions
            .map(function(r) {
                return "<option>" + r.name + "</option>";
            })
            .join("");
    regionBox.value = new URLSearchParams(location.search).get("region") || "";
    let catRow = document.getElementById("cats");
    catRow.addEventListener("click", function(e) {
        let b = e.target.closest("button");
        if (!b) {
            return;
        }
        activeCat = b.dataset.cat;
        catRow.querySelectorAll("button").forEach(function(x) {
            x.classList.toggle("on", x === b);
        });
        moveIndicator(catRow, b);
        showExplore();
    });
    window.addEventListener("load", function() {
        moveIndicator(catRow, catRow.querySelector(".on"));
    });
    attachAutocomplete(searchBox, function(item) {
        if (item.type === "region") {
            regionBox.value = item.value;
            searchBox.value = "";
        } else {
            searchBox.value = item.value;
        }
        showExplore();
    });
    ["searchLocation", "sortBy", "fIn", "fOut", "fGuests", "fBeds", "fPrice", "fRegion"].forEach(function(id) {
        document.getElementById(id).addEventListener("input", showExplore);
    });
    document.getElementById("fReset").addEventListener("click", function() {
        ["searchLocation", "fIn", "fOut"].forEach(function(id) {
            document.getElementById(id).value = "";
        });
        document.getElementById("fGuests").value = 1;
        document.getElementById("fBeds").value = 0;
        document.getElementById("fPrice").value = 500;
        sortBox.value = "";
        regionBox.value = "";
        activeCat = "";
        catRow.querySelectorAll("button").forEach(function(x) {
            x.classList.toggle("on", x.dataset.cat === "");
        });
        moveIndicator(catRow, catRow.querySelector(".on"));
        showExplore();
    });
    showExplore();
}

let bandStats = document.querySelectorAll("[data-stat]");
if (bandStats.length) {
    let props = DB.get("properties", []);
    let numbers = {
        stays: props.length,
        countries: new Set(
            props.map(function(p) {
                return p.country;
            }),
        ).size,
        guests: DB.get("users", []).filter(function(u) {
            return u.role !== "admin" && !u.demo;
        }).length,
    };
    bandStats.forEach(function(el) {
        el.dataset.count = numbers[el.dataset.stat];
        el.textContent = numbers[el.dataset.stat];
    });
    document.querySelectorAll("[data-chip]").forEach(function(el) {
        el.textContent = numbers[el.dataset.chip];
    });
    let track = document.getElementById("marqueeTrack");
    if (track) {
        let names = props
            .map(function(p) {
                return "<span>" + esc(p.city) + "</span>";
            })
            .join("");
        track.innerHTML = names + names;
    }
}

let heroExplore = document.getElementById("heroExplore");
if (heroExplore) {
    heroExplore.addEventListener("click", function() {
        let place = document.getElementById("heroLocation").value.trim();
        location.href = "explore.html" + (place ? "?q=" + encodeURIComponent(place) : "");
    });
    attachAutocomplete(
        document.getElementById("heroLocation"),
        function(item) {
            location.href =
                "explore.html?" + (item.type === "region" ? "region=" : "q=") + encodeURIComponent(item.value);
        },
        {
            up: true,
            onEnter: function() {
                heroExplore.click();
            },
        },
    );
}

// Home page: a row of countries that scrolls sideways
let hTrack = document.getElementById("hTrack");
if (hTrack) {
    let counts = {},
        first = {};
    DB.get("properties", []).forEach(function(p) {
        counts[p.country] = (counts[p.country] || 0) + 1;
        first[p.country] = first[p.country] || p;
    });
    Object.keys(counts)
        .sort(function(a, b) {
            return counts[b] - counts[a];
        })
        .slice(0, 12)
        .forEach(function(name, i) {
            let c = countries.find(function(x) {
                    return x.name === name;
                }),
                p = first[name];
            let a = document.createElement("a");
            a.className = "hcard";
            a.href = c ? "country.html?c=" + c.code : "explore.html?q=" + encodeURIComponent(name);
            a.innerHTML =
                '<div class="scene-box"></div><div class="hinfo">' +
                (c ? flagImg(c.code) : "") +
                "<h3>" +
                esc(name) +
                "</h3><p>" +
                counts[name] +
                (counts[name] === 1 ? " stay" : " stays") +
                "</p></div>";
            let sb = a.querySelector(".scene-box");
            sb.innerHTML = makeScene(p.scene, p.house, i * 13 + 5, 420);
            loadPhotos((p.photos || []).slice(0, 1), function(urls) {
                startSlideshow(sb, urls);
            });
            hTrack.appendChild(a);
        });
}


// Sign in, Sign up, Forgot password
let forms = {
    login: document.getElementById("loginForm"),
    signup: document.getElementById("signupForm"),
    forgot: document.getElementById("forgotForm"),
};
let sideText = {
    login: ["Your next adventure awaits", "Log in and pick up where you left off."],
    signup: ["Start your journey", "Create an account and discover unique stays around the world."],
    forgot: ["Your journey continues", "Reset your password and get back to planning your next stay."],
};
function say(id, text, type) {
    let box = document.getElementById(id);
    box.textContent = text;
    box.className = "msg " + (type || "");
}

if (forms.login) {
    function showForm(name) {
        if (!forms[name]) {
            name = "login";
        }
        Object.keys(forms).forEach(function(key) {
            forms[key].hidden = key !== name;
        });
        document.getElementById("sideTitle").textContent = sideText[name][0];
        document.getElementById("sideText").textContent = sideText[name][1];
        if (window.gsap) {
            gsap.fromTo(
                forms[name],
                { y: 30, autoAlpha: 0 },
                { y: 0, autoAlpha: 1, duration: 0.6, ease: "power3.out" },
            );
        }
    }
    document.querySelectorAll("[data-show]").forEach(function(link) {
        link.addEventListener("click", function(event) {
            event.preventDefault();
            showForm(link.dataset.show);
        });
    });
    showForm(location.hash.replace("#", ""));
    window.addEventListener("hashchange", function() {
        showForm(location.hash.replace("#", ""));
    });

    // Log in (email or username)
    forms.login.addEventListener("submit", function(event) {
        event.preventDefault();
        let id = document.getElementById("loginId").value.trim().toLowerCase();
        let pw = hashPassword(document.getElementById("loginPw").value);
        let user = DB.get("users", []).find(function(u) {
            return u.email === id || u.username === id;
        });
        if (!user || user.pw !== pw) {
            return say("loginMsg", "Email or password is not correct.", "bad");
        }
        if (user.suspended) {
            return say("loginMsg", "This account is suspended. Please contact support.", "bad");
        }
        DB.set("session", { id: user.id, name: user.name, role: user.role });
        let next = sessionStorage.getItem("sn_next");
        sessionStorage.removeItem("sn_next");
        location.href = user.role === "admin" ? "admin.html" : next || "explore.html";
    });

    // Sign up with a verification code (demo: the code is shown on screen because no email is sent)
    let otpBoxes = document.querySelectorAll(".otp input");
    let sentCode = "";
    otpBoxes.forEach(function(box, index) {
        box.addEventListener("input", function() {
            if (box.value && otpBoxes[index + 1]) {
                otpBoxes[index + 1].focus();
            }
        });
    });
    document.getElementById("sendCode").addEventListener("click", function() {
        if (!document.getElementById("signupEmail").checkValidity() || !document.getElementById("signupEmail").value) {
            return say("signupMsg", "Enter a valid email first.", "bad");
        }
        sentCode = String(Math.floor(100000 + Math.random() * 900000));
        say("signupMsg", "Demo mode: your code is " + sentCode + ". A live site would email it.", "");
    });
    forms.signup.addEventListener("submit", function(event) {
        event.preventDefault();
        let users = DB.get("users", []);
        let email = document.getElementById("signupEmail").value.trim().toLowerCase();
        let username = document.getElementById("userName").value.trim().toLowerCase();
        let code = Array.from(otpBoxes)
            .map(function(box) {
                return box.value;
            })
            .join("");
        if (
            users.some(function(u) {
                return u.email === email;
            })
        ) {
            return say("signupMsg", "An account with this email already exists.", "bad");
        }
        if (
            users.some(function(u) {
                return u.username === username;
            })
        ) {
            return say("signupMsg", "That username is taken.", "bad");
        }
        if (!sentCode || code !== sentCode) {
            return say("signupMsg", "Tap Send code, then enter the 6-digit code.", "bad");
        }
        if (document.getElementById("pw1").value !== document.getElementById("pw2").value) {
            return say("signupMsg", "Passwords do not match.", "bad");
        }
        let user = {
            id: uid("U"),
            name: document.getElementById("fullName").value.trim(),
            username: username,
            email: email,
            pw: hashPassword(document.getElementById("pw1").value),
            role: "guest",
            created: Date.now(),
            suspended: false,
        };
        users.push(user);
        DB.set("users", users);
        DB.set("session", { id: user.id, name: user.name, role: "guest" });
        let next = sessionStorage.getItem("sn_next");
        sessionStorage.removeItem("sn_next");
        location.href = next || "explore.html";
    });

    // Forgot password: find the account, then set a new password
    forms.forgot.addEventListener("submit", function(event) {
        event.preventDefault();
        let users = DB.get("users", []);
        let user = users.find(function(u) {
            return u.email === document.getElementById("forgotEmail").value.trim().toLowerCase();
        });
        let newBox = document.getElementById("newPwBox");
        if (!user) {
            return say("forgotMsg", "No account uses this email.", "bad");
        }
        if (newBox.hidden) {
            newBox.hidden = false;
            say("forgotMsg", "Demo mode: no email is sent. Choose your new password below.", "");
            return;
        }
        user.pw = hashPassword(document.getElementById("newPw").value);
        DB.set("users", users);
        say("forgotMsg", "Password changed. You can log in now.", "good");
    });
}

function renderReviews(p) {
    let reviews = DB.get("reviews", []).filter(function(r) {
        return r.propId === p.id;
    });
    let users = DB.get("users", []),
        info = ratingOf(p.id);
    document.getElementById("propRating").textContent = info
        ? "★ " + info.avg.toFixed(1) + " · " + info.n + (info.n === 1 ? " review" : " reviews")
        : "★ New · no reviews yet";
    document.getElementById("reviewList").innerHTML = reviews.length
        ? reviews
              .slice()
              .reverse()
              .map(function(r) {
                  let u = users.find(function(x) {
                      return x.id === r.userId;
                  });
                  return (
                      '<div class="review"><b>' +
                      esc(u ? u.name : "Guest") +
                      '</b> <span class="stars">' +
                      "★".repeat(r.rating) +
                      "☆".repeat(5 - r.rating) +
                      "</span> <small>" +
                      new Date(r.created).toLocaleDateString() +
                      "</small><p>" +
                      esc(r.text) +
                      "</p></div>"
                  );
              })
              .join("")
        : '<p class="sub">No reviews yet.</p>';
    let booked =
        session &&
        DB.get("bookings", []).some(function(b) {
            return b.userId === session.id && b.propId === p.id && b.status !== "cancelled";
        });
    let done =
        session &&
        reviews.some(function(r) {
            return r.userId === session.id;
        });
    document.getElementById("reviewForm").hidden = !(booked && !done);
    document.getElementById("reviewNote").textContent = !session
        ? "Log in to write a review."
        : done
          ? "Thanks, you already reviewed this stay."
          : booked
            ? ""
            : "Only guests who booked this stay can review it.";
}


// Property page
let propBox = document.getElementById("propPage");

if (propBox) {
    let p = DB.get("properties", []).find(function(x) {
        return x.id === new URLSearchParams(location.search).get("id");
    });
    if (!p) {
        location.href = "explore.html";
    } else {
        document.title = "StayNest | " + p.name;
        document.getElementById("propName").textContent = p.name;
        document.getElementById("propPlace").textContent = p.city + ", " + p.country;
        document.getElementById("propPrice").innerHTML = money(p.price) + " <small>per night</small>";
        document.getElementById("propBeds").textContent = p.beds + " Beds";
        document.getElementById("propBaths").textContent = p.baths + " Baths";
        document.getElementById("propGuests").textContent = p.guests + " Guests";
        document.getElementById("propDesc").textContent = p.desc;
        document.getElementById("propScene").dataset.scene = p.scene;
        document.getElementById("propScene").innerHTML = makeScene(p.scene, p.house, 11, 560);
        loadPhotos(p.photos || [], function(urls) {
            startSlideshow(document.getElementById("propScene"), urls, document.querySelector(".prop-top"));
        });
        document.getElementById("amenList").innerHTML = amenities
            .map(function(a) {
                return '<span><i class="fa-solid fa-check"></i>' + a + "</span>";
            })
            .join("");

        let heart = document.getElementById("heart");
        let favs = DB.get("favs", []);
        let favKey = (session ? session.id : "guest") + ":" + p.id;
        heart.classList.toggle("on", favs.includes(favKey));
        heart.addEventListener("click", function() {
            if (!session) {
                sessionStorage.setItem("sn_next", location.pathname.split("/").pop() + location.search);
                location.href = "auth.html#login";
                return;
            }
            favs = DB.get("favs", []);
            favs = favs.includes(favKey)
                ? favs.filter(function(f) {
                      return f !== favKey;
                  })
                : favs.concat(favKey);
            DB.set("favs", favs);
            heart.classList.toggle("on");
        });

        let guestCount = 1,
            checkIn = document.getElementById("checkIn"),
            checkOut = document.getElementById("checkOut");
        let nights = 0;
        let today = new Date().toISOString().split("T")[0];
        checkIn.min = today;
        checkOut.min = today;
        function updateTotal() {
            document.getElementById("guestCount").textContent = guestCount;
            nights = Math.round((new Date(checkOut.value) - new Date(checkIn.value)) / 86400000);
            document.getElementById("totalPrice").textContent =
                nights > 0
                    ? money(nights * p.price) + " (" + nights + (nights === 1 ? " night)" : " nights)")
                    : "Select dates";
        }
        document.getElementById("minus").addEventListener("click", function() {
            guestCount = Math.max(1, guestCount - 1);
            updateTotal();
        });
        document.getElementById("plus").addEventListener("click", function() {
            guestCount = Math.min(p.guests, guestCount + 1);
            updateTotal();
        });
        checkIn.addEventListener("change", function() {
            checkOut.min = checkIn.value;
            updateTotal();
        });
        checkOut.addEventListener("change", updateTotal);

        renderReviews(p);
        document.getElementById("reviewForm").addEventListener("submit", function(e) {
            e.preventDefault();
            let reviews = DB.get("reviews", []);
            reviews.push({
                id: uid("R"),
                propId: p.id,
                userId: session.id,
                rating: Number(document.getElementById("rStars").value),
                text: document.getElementById("rText").value.trim(),
                created: Date.now(),
            });
            DB.set("reviews", reviews);
            e.target.reset();
            renderReviews(p);
        });

        let bookBtn = document.getElementById("bookBtn");
        bookBtn.textContent = session ? "Request to book" : "Log in to book";
        bookBtn.addEventListener("click", function() {
            if (!session) {
                sessionStorage.setItem("sn_next", location.pathname.split("/").pop() + location.search);
                location.href = "auth.html#login";
            } else if (session.role === "admin") {
                say("bookMsg", "Admins manage bookings from the dashboard. Use a guest account to book.", "bad");
            } else if (nights < 1) {
                say("bookMsg", "Choose a check-in and a later check-out date.", "bad");
            } else if (
                DB.get("bookings", []).some(function(b) {
                    return (
                        b.propId === p.id &&
                        b.status !== "cancelled" &&
                        b.checkIn < checkOut.value &&
                        b.checkOut > checkIn.value
                    );
                })
            ) {
                say("bookMsg", "Sorry, these dates are already booked. Please choose other dates.", "bad");
            } else {
                let bookings = DB.get("bookings", []);
                let booking = {
                    id: uid("SN"),
                    userId: session.id,
                    propId: p.id,
                    checkIn: checkIn.value,
                    checkOut: checkOut.value,
                    guests: guestCount,
                    total: nights * p.price,
                    status: "pending",
                    created: Date.now(),
                };
                bookings.push(booking);
                DB.set("bookings", bookings);
                say("bookMsg", "Request sent! Booking " + booking.id + " is pending host approval.", "good");
            }
        });
    }
}


// My Trips and Saved stays
let tripsBox = document.getElementById("tripsList");
let favBox = document.getElementById("favGrid");

if ((tripsBox || favBox) && !session) {
    sessionStorage.setItem("sn_next", location.pathname.split("/").pop());
    location.href = "auth.html#login";
}
function renderTrips() {
    let props = DB.get("properties", []);
    let mine = DB.get("bookings", [])
        .filter(function(b) {
            return b.userId === session.id;
        })
        .reverse();
    tripsBox.innerHTML = mine.length
        ? ""
        : '<p class="empty">No trips yet. <a href="explore.html" class="underline">Find your first stay</a>.</p>';
    mine.forEach(function(b, i) {
        let p = props.find(function(x) {
            return x.id === b.propId;
        });
        if (!p) {
            return;
        }
        let row = document.createElement("div");
        row.className = "trip";
        row.innerHTML =
            '<div class="thumb"><div class="scene-box"></div></div><div><h3>' +
            esc(p.name) +
            '</h3><p class="loc">' +
            esc(p.city) +
            ", " +
            esc(p.country) +
            "</p><p>" +
            b.checkIn +
            " to " +
            b.checkOut +
            " &middot; " +
            b.guests +
            (b.guests === 1 ? " guest" : " guests") +
            " &middot; <b>" +
            money(b.total) +
            '</b></p><p><span class="pill ' +
            b.status +
            '">' +
            b.status +
            "</span> <small>Booking " +
            b.id +
            '</small></p></div><div class="trip-actions"><a href="property.html?id=' +
            p.id +
            '#reviews">' +
            (b.status === "cancelled" ? "View stay" : "Review") +
            "</a>" +
            (b.status !== "cancelled" ? '<button class="warn" data-cancel="' + b.id + '">Cancel</button>' : "") +
            "</div>";
        let sb = row.querySelector(".scene-box");
        sb.innerHTML = makeScene(p.scene, p.house, i * 5 + 2, 420);
        loadPhotos((p.photos || []).slice(0, 1), function(urls) {
            startSlideshow(sb, urls);
        });
        tripsBox.appendChild(row);
    });
}
if (tripsBox && session) {
    renderTrips();
    tripsBox.addEventListener("click", function(e) {
        let btn = e.target.closest("[data-cancel]");
        if (!btn || !confirm("Cancel this booking?")) {
            return;
        }
        let all = DB.get("bookings", []);
        all.find(function(b) {
            return b.id === btn.dataset.cancel;
        }).status = "cancelled";
        DB.set("bookings", all);
        renderTrips();
    });
}
if (favBox && session) {
    let keys = DB.get("favs", [])
        .filter(function(k) {
            return k.indexOf(session.id + ":") === 0;
        })
        .map(function(k) {
            return k.split(":")[1];
        });
    let list = DB.get("properties", []).filter(function(p) {
        return keys.includes(p.id);
    });
    buildCards("favGrid", list);
    if (!list.length) {
        favBox.innerHTML = '<p class="empty">Nothing saved yet. Tap the heart on a stay to save it here.</p>';
    }
}


// Country page: a slideshow of the famous places, then every stay in that country
let countryHero = document.getElementById("countryHero");

if (countryHero) {
    let code = (new URLSearchParams(location.search).get("c") || "").toLowerCase();
    let country = countries.find(function(c) {
        return c.code === code;
    });
    if (!country) {
        location.href = "destinations.html";
    } else {
        document.title = "StayNest | " + country.name;
        document.getElementById("cFlag").innerHTML = flagImg(country.code);
        document.getElementById("cName").textContent = country.name;
        document.getElementById("cTitleName").textContent = country.name;

        // The slides: every famous place is a picture with its own sky
        let places = placesOf(country);
        let looks = ["gold", "day", "dusk", "dawn", "night", "mist"];
        let offset = country.code.charCodeAt(0) + country.code.charCodeAt(1);
        let stage = document.getElementById("mStage");
        let dotBox = document.getElementById("mDots");
        let slides = [];
        let dots = [];
        let current = 0;
        let timer = null;

        places.forEach(function(place, i) {
            let slide = document.createElement("div");
            slide.className = "mslide";
            slide.innerHTML = '<div class="scene-box"></div>';
            let box = slide.querySelector(".scene-box");
            let kind = monuments[place.kind] ? place.kind : "alp";
            // The picture is cropped to a wide strip; on a phone the place stands in the middle
            box.innerHTML = makeScene(looks[(i * 2 + offset) % looks.length], kind, offset + i * 17, window.innerWidth < 850 ? 400 : 560, "0 110 800 268");
            // Real photos are used when they exist: Images/places/in-1.jpg, in-2.jpg ...
            loadPhotos(["places/" + country.code + "-" + (i + 1) + ".jpg"], function(urls) {
                if (urls.length > 0) {
                    let photo = document.createElement("div");
                    photo.className = "mphoto";
                    photo.style.backgroundImage = "url('" + urls[0] + "')";
                    slide.appendChild(photo);
                }
            });
            stage.appendChild(slide);
            slides.push(slide);

            let dot = document.createElement("button");
            dot.type = "button";
            dot.setAttribute("aria-label", place.name);
            dot.addEventListener("click", function() {
                show(i);
                restart();
            });
            dotBox.appendChild(dot);
            dots.push(dot);
        });

        function show(i) {
            let old = slides[current];
            current = (i + slides.length) % slides.length;
            dots.forEach(function(d, k) {
                d.classList.toggle("on", k === current);
            });
            document.getElementById("mPlace").textContent = places[current].name;
            document.getElementById("mCity").textContent = places[current].city + ", " + country.name;
            document.getElementById("mCount").textContent = String(current + 1).padStart(2, "0") + " / " + String(slides.length).padStart(2, "0");
            if (!window.gsap) {
                slides.forEach(function(s, k) {
                    s.style.opacity = k === current ? 1 : 0;
                    s.style.visibility = k === current ? "visible" : "hidden";
                });
                return;
            }
            if (old !== slides[current]) {
                gsap.to(old, { autoAlpha: 0, duration: 1.2 });
            }
            gsap.fromTo(slides[current], { autoAlpha: 0, scale: 1.06 }, { autoAlpha: 1, scale: 1, duration: 1.4, ease: "power2.out" });
            gsap.fromTo("#mPlace, #mCity", { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.12, ease: "power3.out" });
        }

        function restart() {
            clearInterval(timer);
            if (slides.length > 1) {
                timer = setInterval(function() {
                    show(current + 1);
                }, 6500);
            }
        }

        document.getElementById("mPrev").addEventListener("click", function() {
            show(current - 1);
            restart();
        });
        document.getElementById("mNext").addEventListener("click", function() {
            show(current + 1);
            restart();
        });
        show(0);
        restart();

        // Below the slideshow: all the stays in this country
        let stays = DB.get("properties", []).filter(function(p) {
            return p.country === country.name;
        });
        document.getElementById("cCount").textContent = stays.length + (stays.length === 1 ? " stay" : " stays") + " in " + country.name;
        if (stays.length > 0) {
            buildCards("countryGrid", stays);
        } else {
            document.getElementById("countryGrid").innerHTML =
                '<p class="empty">No stays in ' + esc(country.name) + " yet. Here are some in " + esc(country.region) + ".</p>";
            let near = DB.get("properties", []).filter(function(p) {
                return regionOf(p.country) === country.region;
            });
            if (near.length > 0) {
                document.getElementById("nearby").hidden = false;
                document.getElementById("nearTitle").textContent = "Stays in " + country.region;
                buildCards("nearGrid", near.slice(0, 4));
            }
        }
    }
}


// Destinations and Contact pages
let destGrid = document.getElementById("destGrid");
if (destGrid) {
    let counts = {};
    DB.get("properties", []).forEach(function(p) {
        counts[p.country] = (counts[p.country] || 0) + 1;
    });
    destGrid.innerHTML = countries
        .slice()
        .sort(function(a, b) {
            return (counts[b.name] || 0) - (counts[a.name] || 0) || a.name.localeCompare(b.name);
        })
        .map(function(c) {
            let n = counts[c.name] || 0;
            return (
                '<a class="ctile" data-region="' +
                c.region +
                '" href="country.html?c=' +
                c.code +
                '">' +
                flagImg(c.code) +
                "<div><h3>" +
                c.name +
                "</h3><p>" +
                c.region +
                "</p><small>" +
                c.places.slice(0, 3).join(" &middot; ") +
                '</small></div><span class="count' +
                (n ? "" : " soon") +
                '">' +
                (n ? n + (n === 1 ? " stay" : " stays") : "Coming soon") +
                "</span></a>"
            );
        })
        .join("");
    let tabs = document.getElementById("regionTabs");
    tabs.insertAdjacentHTML(
        "beforeend",
        ["All"]
            .concat(
                regions.map(function(r) {
                    return r.name;
                }),
            )
            .map(function(n, i) {
                return (
                    '<button type="button" data-region="' +
                    (n === "All" ? "" : n) +
                    '"' +
                    (i === 0 ? ' class="on"' : "") +
                    ">" +
                    n +
                    "</button>"
                );
            })
            .join(""),
    );
    window.addEventListener("load", function() {
        moveIndicator(tabs, tabs.querySelector(".on"));
    });
    tabs.addEventListener("click", function(e) {
        let b = e.target.closest("button");
        if (!b) {
            return;
        }
        tabs.querySelectorAll("button").forEach(function(x) {
            x.classList.toggle("on", x === b);
        });
        moveIndicator(tabs, b);
        let tiles = destGrid.querySelectorAll(".ctile");
        let state = window.Flip && window.gsap ? (gsap.registerPlugin(Flip), Flip.getState(tiles)) : null;
        tiles.forEach(function(t) {
            t.classList.toggle("hide", b.dataset.region !== "" && t.dataset.region !== b.dataset.region);
        });
        if (state) {
            Flip.from(state, {
                duration: 0.7,
                ease: "power2.inOut",
                absolute: true,
                stagger: 0.015,
                onEnter: function(els) {
                    return gsap.fromTo(els, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.5 });
                },
                onLeave: function(els) {
                    return gsap.to(els, { opacity: 0, scale: 0.6, duration: 0.4 });
                },
            });
        }
        document.getElementById("destCount").textContent =
            destGrid.querySelectorAll(".ctile:not(.hide)").length + " countries";
    });
    document.getElementById("destCount").textContent = countries.length + " countries";
}
let contactForm = document.getElementById("contactForm");
if (contactForm) {
    if (session) {
        let me = DB.get("users", []).find(function(u) {
            return u.id === session.id;
        });
        if (me) {
            document.getElementById("cName").value = me.name;
            document.getElementById("cEmail").value = me.email;
        }
    }
    contactForm.addEventListener("submit", function(e) {
        e.preventDefault();
        let all = DB.get("messages", []);
        all.push({
            id: uid("M"),
            name: document.getElementById("cName").value.trim(),
            email: document.getElementById("cEmail").value.trim(),
            subject: document.getElementById("cSubject").value.trim(),
            text: document.getElementById("cText").value.trim(),
            created: Date.now(),
        });
        DB.set("messages", all);
        document.getElementById("cSubject").value = "";
        document.getElementById("cText").value = "";
        say("contactMsg", "Thank you! Your message was sent.", "good");
    });
}


// Photo checklist page: show which photos are in the Images folder
let checkList = document.getElementById("checkList");

if (checkList) {
    let names = ["hero1", "hero2", "hero3", "banner", "auth1", "auth2"];
    for (let i = 1; i <= 26; i++) {
        names.push("p" + i, "p" + i + "b", "p" + i + "c");
    }

    names.forEach(function(name) {
        let tile = document.createElement("div");
        tile.className = "tile";
        tile.innerHTML = "<div>missing</div><span>" + name + "</span>";
        checkList.appendChild(tile);

        loadPhotos([name + ".jpg"], function(urls) {
            if (urls.length > 0) {
                tile.className = "tile ok";
                tile.firstChild.textContent = "";
                tile.firstChild.style.backgroundImage = "url('" + urls[0] + "')";
            }
        });
    });
}


// Admin dashboard (admin accounts only)
let adminPage = document.getElementById("adminPage");

if (adminPage) {
    let statusColors = { confirmed: "#2f9e6b", pending: "#f4b04a", cancelled: "#d64545" };
    function nameOf(list, id, field) {
        let x = list.find(function(i) {
            return i.id === id;
        });
        return x ? x[field] : "Deleted";
    }
    function pill(text) {
        return '<span class="pill ' + text + '">' + text + "</span>";
    }
    function dayKey(ms) {
        return new Date(ms).toISOString().split("T")[0];
    }

    function renderOverview() {
        let users = DB.get("users", []),
            bookings = DB.get("bookings", []),
            props = DB.get("properties", []);
        let guests = users.filter(function(u) {
            return u.role !== "admin";
        });
        let todayKey = dayKey(Date.now());
        let week = Date.now() - 7 * 86400000;
        let st = document.querySelectorAll(".stat h2");
        st[0].dataset.end = bookings
            .filter(function(b) {
                return b.status === "confirmed";
            })
            .reduce(function(s, b) {
                return s + b.total;
            }, 0);
        st[1].dataset.end = bookings.filter(function(b) {
            return dayKey(b.created) === todayKey;
        }).length;
        st[2].dataset.end = guests.filter(function(u) {
            return !u.suspended;
        }).length;
        st[3].dataset.end = guests.filter(function(u) {
            return u.created > week;
        }).length;
        st.forEach(function(el) {
            el.textContent = (el === st[0] ? "$" : "") + Number(el.dataset.end).toLocaleString();
        });

        // Last 7 days line chart
        let days = [],
            labels = [];
        for (let i = 6; i >= 0; i--) {
            let d = new Date(Date.now() - i * 86400000);
            days.push(dayKey(d.getTime()));
            labels.push(d.toLocaleDateString("en", { weekday: "short" }));
        }
        let rev = days.map(function(d) {
            return bookings
                .filter(function(b) {
                    return b.status === "confirmed" && dayKey(b.created) === d;
                })
                .reduce(function(s, b) {
                    return s + b.total;
                }, 0);
        });
        let cnt = days.map(function(d) {
            return bookings.filter(function(b) {
                return dayKey(b.created) === d;
            }).length;
        });
        function line(vals, color) {
            let max = Math.max.apply(null, vals.concat(1));
            return (
                '<polyline class="line" fill="none" stroke="' +
                color +
                '" stroke-width="3" stroke-linejoin="round" points="' +
                vals
                    .map(function(v, i) {
                        return i * 50 + "," + (110 - (v / max) * 100);
                    })
                    .join(" ") +
                '"/>'
            );
        }
        document.getElementById("lineChart").innerHTML = line(rev, "#2f9e6b") + line(cnt, "#2d5aa8");
        document.getElementById("lineAxis").innerHTML = labels
            .map(function(l) {
                return "<span>" + l + "</span>";
            })
            .join("");

        // Bookings by city and country
        let byCity = {},
            byCountry = {};
        bookings.forEach(function(b) {
            let pr = props.find(function(x) {
                return x.id === b.propId;
            });
            if (!pr) {
                return;
            }
            byCity[pr.city] = byCity[pr.city] || { ok: 0, other: 0 };
            byCity[pr.city][b.status === "confirmed" ? "ok" : "other"]++;
            byCountry[pr.country] = (byCountry[pr.country] || 0) + 1;
        });
        let cities = Object.keys(byCity)
            .sort(function(a, b) {
                return byCity[b].ok + byCity[b].other - byCity[a].ok - byCity[a].other;
            })
            .slice(0, 5);
        let maxC = Math.max.apply(
            null,
            cities
                .map(function(c) {
                    return byCity[c].ok + byCity[c].other;
                })
                .concat(1),
        );
        document.getElementById("cityChart").innerHTML = cities.length
            ? cities
                  .map(function(c) {
                      return (
                          '<div class="col"><div class="pair"><i style="height:' +
                          (byCity[c].ok / maxC) * 100 +
                          '%;background:#2f9e6b"></i><i style="height:' +
                          (byCity[c].other / maxC) * 100 +
                          '%;background:#f4b04a"></i></div><small>' +
                          esc(c) +
                          "</small></div>"
                      );
                  })
                  .join("")
            : '<p class="empty wide">No bookings yet</p>';
        let countries = Object.keys(byCountry)
            .sort(function(a, b) {
                return byCountry[b] - byCountry[a];
            })
            .slice(0, 5);
        document.getElementById("countryList").innerHTML = countries.length
            ? countries
                  .map(function(c) {
                      return (
                          "<li><span>" +
                          esc(c) +
                          '</span><em style="width:' +
                          (byCountry[c] / byCountry[countries[0]]) * 100 +
                          '%"></em><b>' +
                          byCountry[c] +
                          "</b></li>"
                      );
                  })
                  .join("")
            : '<li class="empty">No bookings yet</li>';

        // Status pie
        let counts = { confirmed: 0, pending: 0, cancelled: 0 };
        bookings.forEach(function(b) {
            counts[b.status]++;
        });
        let total = bookings.length,
            at = 0,
            stops = [];
        Object.keys(counts).forEach(function(k) {
            if (counts[k]) {
                stops.push(statusColors[k] + " " + at + "% " + (at += (counts[k] / total) * 100) + "%");
            }
        });
        document.getElementById("pie").style.background = total ? "conic-gradient(" + stops.join(",") + ")" : "#dfe5e8";
        document.getElementById("legend").innerHTML = Object.keys(counts)
            .map(function(k) {
                return (
                    '<li style="--c:' +
                    statusColors[k] +
                    '">' +
                    k +
                    " " +
                    (total ? Math.round((counts[k] / total) * 100) : 0) +
                    "% (" +
                    counts[k] +
                    ")</li>"
                );
            })
            .join("");

        document.getElementById("recentBody").innerHTML = bookingRows(
            bookings.slice().reverse().slice(0, 6),
            users,
            props,
        );
    }

    function bookingRows(list, users, props) {
        if (!list.length) {
            return '<tr><td colspan="7" class="empty">No bookings yet. Guests will appear here when they book a stay.</td></tr>';
        }
        return list
            .map(function(b) {
                return (
                    "<tr><td>" +
                    b.id +
                    "</td><td>" +
                    esc(nameOf(users, b.userId, "name")) +
                    "</td><td>" +
                    esc(nameOf(props, b.propId, "name")) +
                    "</td><td>" +
                    b.checkIn +
                    " to " +
                    b.checkOut +
                    "</td><td>" +
                    money(b.total) +
                    "</td><td>" +
                    pill(b.status) +
                    "</td><td>" +
                    (b.status !== "confirmed"
                        ? '<button data-b="' + b.id + '" data-s="confirmed">Confirm</button>'
                        : "") +
                    (b.status !== "cancelled"
                        ? '<button class="warn" data-b="' + b.id + '" data-s="cancelled">Cancel</button>'
                        : "") +
                    "</td></tr>"
                );
            })
            .join("");
    }
    function renderBookings() {
        document.getElementById("bookingsBody").innerHTML = bookingRows(
            DB.get("bookings", []).slice().reverse(),
            DB.get("users", []),
            DB.get("properties", []),
        );
    }
    function renderUsers() {
        let rows = DB.get("users", [])
            .filter(function(u) {
                return u.role !== "admin";
            })
            .map(function(u) {
                return (
                    "<tr><td>" +
                    esc(u.name) +
                    "</td><td>" +
                    esc(u.email) +
                    "</td><td>" +
                    new Date(u.created).toLocaleDateString() +
                    "</td><td>" +
                    pill(u.suspended ? "suspended" : "active") +
                    '</td><td><button data-u="' +
                    u.id +
                    '">' +
                    (u.suspended ? "Restore" : "Suspend") +
                    "</button></td></tr>"
                );
            });
        document.getElementById("usersBody").innerHTML = rows.length
            ? rows.join("")
            : '<tr><td colspan="5" class="empty">No guests have signed up yet.</td></tr>';
    }
    function renderListings() {
        document.getElementById("listingsBody").innerHTML = DB.get("properties", [])
            .map(function(p) {
                return (
                    "<tr><td>" +
                    esc(p.name) +
                    "</td><td>" +
                    esc(p.city) +
                    ", " +
                    esc(p.country) +
                    "</td><td>" +
                    money(p.price) +
                    '</td><td><button class="warn" data-p="' +
                    p.id +
                    '">Delete</button></td></tr>'
                );
            })
            .join("");
    }
    function renderReviewsAdmin() {
        let reviews = DB.get("reviews", []),
            users = DB.get("users", []),
            props = DB.get("properties", []);
        document.getElementById("reviewsBody").innerHTML = reviews.length
            ? reviews
                  .slice()
                  .reverse()
                  .map(function(r) {
                      return (
                          "<tr><td>" +
                          esc(nameOf(users, r.userId, "name")) +
                          "</td><td>" +
                          esc(nameOf(props, r.propId, "name")) +
                          "</td><td>" +
                          "★".repeat(r.rating) +
                          "</td><td>" +
                          esc(r.text) +
                          '</td><td><button class="warn" data-r="' +
                          r.id +
                          '">Delete</button></td></tr>'
                      );
                  })
                  .join("")
            : '<tr><td colspan="5" class="empty">No reviews yet.</td></tr>';
    }
    function renderMessages() {
        let list = DB.get("messages", []);
        document.getElementById("messagesBody").innerHTML = list.length
            ? list
                  .slice()
                  .reverse()
                  .map(function(m) {
                      return (
                          "<tr><td>" +
                          esc(m.name) +
                          "<br><small>" +
                          esc(m.email) +
                          "</small></td><td>" +
                          esc(m.subject) +
                          "</td><td>" +
                          esc(m.text) +
                          "</td><td>" +
                          new Date(m.created).toLocaleDateString() +
                          '</td><td><button class="warn" data-m="' +
                          m.id +
                          '">Delete</button></td></tr>'
                      );
                  })
                  .join("")
            : '<tr><td colspan="5" class="empty">No messages yet.</td></tr>';
    }
    let renderers = {
        messages: renderMessages,
        overview: renderOverview,
        bookings: renderBookings,
        users: renderUsers,
        listings: renderListings,
        reviews: renderReviewsAdmin,
    };

    function openTab(name) {
        document.querySelectorAll(".tab").forEach(function(t) {
            t.classList.toggle("show", t.id === "tab-" + name);
        });
        document.querySelectorAll(".side a[data-tab]").forEach(function(a) {
            a.classList.toggle("on", a.dataset.tab === name);
        });
        renderers[name]();
        if (window.gsap) {
            gsap.from(
                "#tab-" +
                    name +
                    " .stat, #tab-" +
                    name +
                    " .chart, #tab-" +
                    name +
                    " .recent, #tab-" +
                    name +
                    " .panel",
                { y: 30, autoAlpha: 0, stagger: 0.07, duration: 0.6, clearProps: "transform,opacity,visibility" },
            );
            if (name === "overview") {
                animateCharts();
            }
        }
    }
    document.querySelectorAll(".side a[data-tab]").forEach(function(a) {
        a.addEventListener("click", function() {
            openTab(a.dataset.tab);
        });
    });
    document.getElementById("adminLogout").addEventListener("click", function() {
        DB.set("session", null);
        location.href = "auth.html#login";
    });

    // One click handler for every action button in the tables
    adminPage.addEventListener("click", function(event) {
        let btn = event.target.closest("button");
        if (!btn) {
            return;
        }
        let current = document.querySelector(".tab.show").id.replace("tab-", "");
        if (btn.dataset.b) {
            let bookings = DB.get("bookings", []);
            bookings.find(function(b) {
                return b.id === btn.dataset.b;
            }).status = btn.dataset.s;
            DB.set("bookings", bookings);
        } else if (btn.dataset.u) {
            let users = DB.get("users", []);
            let u = users.find(function(x) {
                return x.id === btn.dataset.u;
            });
            u.suspended = !u.suspended;
            DB.set("users", users);
        } else if (btn.dataset.p) {
            DB.set(
                "properties",
                DB.get("properties", []).filter(function(p) {
                    return p.id !== btn.dataset.p;
                }),
            );
        } else if (btn.dataset.m) {
            DB.set(
                "messages",
                DB.get("messages", []).filter(function(m) {
                    return m.id !== btn.dataset.m;
                }),
            );
        } else if (btn.dataset.r) {
            DB.set(
                "reviews",
                DB.get("reviews", []).filter(function(r) {
                    return r.id !== btn.dataset.r;
                }),
            );
        } else if (btn.id === "demoOn") {
            // Demo data for presentations. Every demo record is marked so it can be removed later.
            let names = ["Meera Roi", "Raj Kumar", "Saurya Raj", "Ananya Singh", "Leo Martin", "Sofia Rossi"];
            let users = DB.get("users", []),
                props = DB.get("properties", []),
                bookings = DB.get("bookings", []);
            names.forEach(function(n, i) {
                users.push({
                    id: "U-DEMO" + i,
                    name: n,
                    username: "demo" + i,
                    email: "demo" + i + "@example.com",
                    pw: "",
                    role: "guest",
                    created: Date.now() - i * 86400000,
                    suspended: false,
                    demo: true,
                });
            });
            for (let i = 0; i < 16; i++) {
                let pr = props[i % props.length],
                    nights = 2 + (i % 4);
                bookings.push({
                    id: "SN-DEMO" + i,
                    userId: "U-DEMO" + (i % 6),
                    propId: pr.id,
                    checkIn: "2027-01-1" + (i % 9),
                    checkOut: "2027-01-2" + (i % 9),
                    guests: 2,
                    total: nights * pr.price,
                    status: ["confirmed", "confirmed", "pending", "cancelled"][i % 4],
                    created: Date.now() - (i % 7) * 86400000,
                    demo: true,
                });
            }
            let reviews = DB.get("reviews", []);
            [
                "Beautiful place and a very kind host.",
                "Quiet, clean and exactly as described.",
                "Great views. We would stay again.",
            ].forEach(function(t, i) {
                reviews.push({
                    id: "R-DEMO" + i,
                    propId: props[i % props.length].id,
                    userId: "U-DEMO" + i,
                    rating: 5 - (i % 2),
                    text: t,
                    created: Date.now(),
                    demo: true,
                });
            });
            DB.set("reviews", reviews);
            DB.set("users", users);
            DB.set("bookings", bookings);
        } else if (btn.id === "demoOff") {
            DB.set(
                "users",
                DB.get("users", []).filter(function(u) {
                    return !u.demo;
                }),
            );
            DB.set(
                "bookings",
                DB.get("bookings", []).filter(function(b) {
                    return !b.demo;
                }),
            );
            DB.set(
                "reviews",
                DB.get("reviews", []).filter(function(r) {
                    return !r.demo;
                }),
            );
        } else {
            return;
        }
        renderers[current]();
        if (current === "overview" && window.gsap) {
            animateCharts();
        }
    });

    // Add a new listing
    document.getElementById("listingForm").addEventListener("submit", function(event) {
        event.preventDefault();
        let f = event.target.elements,
            props = DB.get("properties", []);
        props.push({
            id: uid("P"),
            name: f.name.value.trim(),
            city: f.city.value.trim(),
            country: f.country.value.trim(),
            price: Number(f.price.value),
            beds: Number(f.beds.value),
            baths: Number(f.baths.value),
            guests: Number(f.guests.value),
            tags: f.tags.value
                .toLowerCase()
                .split(",")
                .map(function(s) {
                    return s.trim();
                })
                .filter(Boolean),
            photos: f.photos.value
                .split(",")
                .map(function(s) {
                    return s.trim();
                })
                .filter(Boolean),
            scene: f.scene.value,
            house: f.house.value,
            desc: f.desc.value.trim(),
        });
        DB.set("properties", props);
        event.target.reset();
        renderListings();
    });
    document.getElementById("countryNames").innerHTML = countries
        .map(function(c) {
            return "<option>" + c.name + "</option>";
        })
        .join("");
    openTab("overview");
}


// GSAP animations
function animateCharts() {
    document.querySelectorAll(".stat h2").forEach(function(el, i) {
        let counter = { v: 0 },
            end = Number(el.dataset.end) || 0;
        gsap.to(counter, {
            v: end,
            duration: 1.6,
            ease: "power2.out",
            onUpdate: function() {
                el.textContent = (i === 0 ? "$" : "") + Math.round(counter.v).toLocaleString();
            },
        });
    });
    gsap.from(".pair i", { scaleY: 0, duration: 1, stagger: 0.08, ease: "back.out(1.4)" });
    gsap.from("#pie", { rotation: -180, scale: 0.4, autoAlpha: 0, duration: 1.2, ease: "power3.out" });
    gsap.from(".rows em", { scaleX: 0, duration: 1, stagger: 0.1 });
    document.querySelectorAll(".line").forEach(function(path) {
        let length = path.getTotalLength() || 400;
        gsap.fromTo(
            path,
            { strokeDasharray: length, strokeDashoffset: length },
            { strokeDashoffset: 0, duration: 1.8, ease: "power2.inOut" },
        );
    });
}

if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    let has = function(selector) {
        return document.querySelector(selector);
    };

    // Entrance animations (these always play)
    // Page fade and a thin scroll progress bar
    gsap.from("body", { opacity: 0, duration: 0.5, clearProps: "opacity" });
    window.addEventListener("pageshow", function() {
        gsap.set("body", { opacity: 1 });
    });
    document.addEventListener("click", function(e) {
        let a = e.target.closest("a");
        if (!a || !a.href || a.target || e.metaKey || e.ctrlKey || a.hasAttribute("data-show")) {
            return;
        }
        let u = new URL(a.href, location.href);
        if (u.protocol.indexOf("http") === 0 && u.origin !== location.origin) {
            return;
        }
        if (u.pathname === location.pathname && u.hash) {
            return;
        }
        e.preventDefault();
        gsap.to("body", {
            opacity: 0,
            duration: 0.25,
            onComplete: function() {
                location.href = a.href;
            },
        });
    });
    let bar = document.createElement("div");
    bar.id = "progress";
    document.body.appendChild(bar);
    gsap.to(bar, { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });

    // Headline appears word by word
    document.querySelectorAll(".hero h1").forEach(function(h) {
        splitWords(h);
    });
    document.querySelectorAll("[data-count]").forEach(function(el) {
        let counter = { v: 0 },
            end = Number(el.dataset.count);
        gsap.to(counter, {
            v: end,
            duration: 1.8,
            ease: "power2.out",
            scrollTrigger: { trigger: el, start: "top 90%", once: true },
            onUpdate: function() {
                el.textContent = Math.round(counter.v);
            },
        });
    });

    document.querySelectorAll(".title").forEach(function(h) {
        splitWords(h);
        gsap.from(h.querySelectorAll(".w span"), {
            yPercent: 115,
            stagger: 0.07,
            duration: 0.9,
            ease: "power3.out",
            scrollTrigger: { trigger: h, start: "top 92%", once: true },
        });
    });
    // The navbar slides away when scrolling down and returns when scrolling up
    let lastY = 0;
    window.addEventListener("scroll", function() {
        if (!navbar || navbar.classList.contains("open")) {
            return;
        }
        let y = window.scrollY;
        gsap.to(navbar, { yPercent: y > lastY && y > 400 ? -100 : 0, duration: 0.4, overwrite: "auto" });
        lastY = y;
    });
    // Buttons lean toward the mouse
    if (window.matchMedia("(hover: hover)").matches) {
        document.querySelectorAll(".btn").forEach(function(btn) {
            btn.addEventListener("mousemove", function(e) {
                let r = btn.getBoundingClientRect();
                gsap.to(btn, {
                    x: (e.clientX - r.left - r.width / 2) * 0.25,
                    y: (e.clientY - r.top - r.height / 2) * 0.35,
                    duration: 0.3,
                });
            });
            btn.addEventListener("mouseleave", function() {
                gsap.to(btn, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1,0.5)" });
            });
        });
    }
    if (has(".hero")) {
        // The camera slowly pushes in when the page opens
        gsap.from(".hero .scene-box", { scale: 1.3, duration: 2.8, ease: "power3.out" });
        gsap.to(".hero .scene-box", {
            yPercent: 12,
            ease: "none",
            scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
        });
        gsap.from(".chip", { x: 60, autoAlpha: 0, stagger: 0.2, duration: 0.9, delay: 1.6 });
    }
    if (has(".banner")) {
        gsap.to(".banner .scene-box", {
            yPercent: 10,
            ease: "none",
            scrollTrigger: { trigger: ".banner", start: "top bottom", end: "bottom top", scrub: true },
        });
    }
    if (has(".hero")) {
        gsap.timeline({ defaults: { duration: 1, ease: "power3.out" } })
            .from("#navbar", { y: -80, autoAlpha: 0 })
            .from(".hero h1 .w span", { yPercent: 115, stagger: 0.12, duration: 1.1 }, "-=0.5")
            .from(".hero p", { y: 40, autoAlpha: 0 }, "-=0.7")
            .from(".search-bar", { y: 40, autoAlpha: 0, scale: 0.94 }, "-=0.7");
        gsap.from(".features div", {
            y: 50,
            autoAlpha: 0,
            stagger: 0.15,
            duration: 0.8,
            scrollTrigger: { trigger: ".features", start: "top 92%", once: true },
        });
        gsap.from(".banner > *:not(.scene-box)", {
            x: -60,
            autoAlpha: 0,
            stagger: 0.15,
            duration: 0.9,
            scrollTrigger: { trigger: ".banner", start: "top 85%", once: true },
        });
    }
    if (has(".grid .card")) {
        ScrollTrigger.batch(".grid .card", {
            start: "top 92%",
            once: true,
            onEnter: function(cards) {
                gsap.from(cards, {
                    y: 70,
                    autoAlpha: 0,
                    stagger: 0.12,
                    duration: 0.8,
                    ease: "power3.out",
                    clearProps: "all",
                });
                gsap.from(
                    cards.map(function(c) {
                        return c.querySelector(".thumb");
                    }),
                    {
                        clipPath: "inset(100% 0 0 0)",
                        stagger: 0.12,
                        duration: 1.1,
                        ease: "power4.out",
                        clearProps: "clipPath",
                    },
                );
            },
        });
    }
    if (has(".reveal")) {
        ScrollTrigger.batch(".reveal", {
            start: "top 92%",
            once: true,
            onEnter: function(els) {
                gsap.from(els, {
                    y: 50,
                    autoAlpha: 0,
                    stagger: 0.12,
                    duration: 0.8,
                    ease: "power3.out",
                    clearProps: "transform,opacity,visibility",
                });
            },
        });
    }
    if (has(".page-hero")) {
        gsap.from(".page-hero h1, .page-hero p", { y: 50, autoAlpha: 0, stagger: 0.15, duration: 1 });
    }
    if (has(".notfound")) {
        gsap.from(".notfound h1, .notfound p, .notfound .btn", { y: 40, autoAlpha: 0, stagger: 0.15, duration: 0.9 });
    }
    if (has(".page-top")) {
        gsap.from(".top-row > *", { y: 30, autoAlpha: 0, stagger: 0.12, duration: 0.8 });
    }
    if (has(".auth")) {
        gsap.from(".auth-img h2, .auth-img p, .auth-side .logo", { y: 40, autoAlpha: 0, stagger: 0.15, duration: 1 });
    }
    if (has(".prop")) {
        gsap.from(".prop-top h1, .prop-top p", { y: 50, autoAlpha: 0, stagger: 0.15, duration: 1 });
        gsap.from(".prop .panel", { y: 50, autoAlpha: 0, stagger: 0.12, duration: 0.8, delay: 0.3, clearProps: "all" });
        gsap.from(".amen span", { scale: 0.8, autoAlpha: 0, stagger: 0.06, delay: 0.7 });
    }
    if (has(".admin")) {
        gsap.from(".side a", { x: -30, autoAlpha: 0, stagger: 0.06, duration: 0.6 });
    }

    // Footer columns rise in, and buttons make a ripple when clicked
    gsap.from("footer > div", {
        y: 40,
        autoAlpha: 0,
        stagger: 0.15,
        duration: 0.8,
        scrollTrigger: { trigger: "footer", start: "top 92%", once: true },
    });
    document.addEventListener("click", function(e) {
        let btn = e.target.closest(".btn");
        if (!btn) {
            return;
        }
        let r = btn.getBoundingClientRect(),
            dot = document.createElement("span");
        dot.className = "ripple";
        dot.style.left = e.clientX - r.left + "px";
        dot.style.top = e.clientY - r.top + "px";
        btn.appendChild(dot);
        gsap.fromTo(
            dot,
            { scale: 0, opacity: 0.6 },
            {
                scale: 8,
                opacity: 0,
                duration: 0.7,
                ease: "power2.out",
                onComplete: function() {
                    dot.remove();
                },
            },
        );
    });

    // Home: the country row slides sideways while you scroll past it
    gsap.matchMedia().add("(min-width: 851px) and (prefers-reduced-motion: no-preference)", function() {
        let track = document.getElementById("hTrack");
        if (!track) {
            return;
        }
        let distance = function() {
            // the last card stops with the same space on the right as the first card has on the left
            return Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
        };
        gsap.to(track, {
            x: function() {
                return -distance();
            },
            ease: "none",
            scrollTrigger: {
                trigger: "#hscroll",
                start: "top 85%",
                end: "bottom 15%",
                scrub: 1,
                invalidateOnRefresh: true,
            },
        });
        gsap.from(".hcard", {
            y: 80,
            autoAlpha: 0,
            stagger: 0.1,
            duration: 0.9,
            scrollTrigger: { trigger: "#hscroll", start: "top 75%", once: true },
        });
    });
    // Country tiles pop in from the middle of the grid
    if (has(".ctile")) {
        gsap.from(".ctile", {
            scale: 0.7,
            autoAlpha: 0,
            duration: 0.6,
            ease: "back.out(1.5)",
            stagger: { each: 0.025, from: "start" },
            delay: 0.3,
            clearProps: "transform,opacity,visibility",
        });
    }
    if (has(".cats")) {
        gsap.from(".cats button", { y: 20, autoAlpha: 0, stagger: 0.06, duration: 0.6, delay: 0.3 });
    }

    // Slow loops that always run (still skipped for "reduce motion")
    gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", function() {
        if (has("#marqueeTrack")) {
            gsap.to("#marqueeTrack", { xPercent: -50, duration: 40, ease: "none", repeat: -1 });
        }
        gsap.to(".chip", { y: -10, duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: 0.5 });

        // The last word of the headline changes by itself
        let word = document.querySelector(".hero h1 em");
        if (word) {
            let list = ["extraordinary", "peaceful", "unforgettable", "magical"],
                k = 0;
            let swap = function() {
                gsap.to(word, {
                    yPercent: -115,
                    duration: 0.5,
                    ease: "power2.in",
                    onComplete: function() {
                        k = (k + 1) % list.length;
                        word.textContent = list[k];
                        gsap.fromTo(word, { yPercent: 115 }, { yPercent: 0, duration: 0.7, ease: "power3.out" });
                        gsap.delayedCall(3, swap);
                    },
                });
            };
            gsap.delayedCall(4.5, swap);
        }
        if (window.matchMedia("(hover: hover)").matches) {
            // A soft light follows the mouse over the hero
            let hero = document.querySelector(".hero");
            if (hero) {
                let spot = document.createElement("div");
                spot.className = "spot";
                hero.appendChild(spot);
                hero.addEventListener("mousemove", function(e) {
                    let r = hero.getBoundingClientRect();
                    spot.style.setProperty("--x", e.clientX - r.left + "px");
                    spot.style.setProperty("--y", e.clientY - r.top + "px");
                });
            }
        }
    });

    // Moving pictures (skipped only for visitors who turned on "reduce motion")
    gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", function() {
        document.querySelectorAll(".scene").forEach(function(svg) {
            let big = svg.closest(".hero, .auth-img, .prop-top, .banner, .page-hero, .notfound");
            gsap.utils.toArray(svg.querySelectorAll(".cloud")).forEach(function(c, i) {
                gsap.fromTo(
                    c,
                    { x: -90 },
                    { x: 90 + i * 30, duration: 28 + i * 9, ease: "sine.inOut", yoyo: true, repeat: -1 },
                );
            });
            gsap.to(svg.querySelectorAll(".ripple"), {
                x: "+=30",
                duration: 3,
                ease: "sine.inOut",
                yoyo: true,
                repeat: -1,
                stagger: { each: 0.25, from: "random" },
            });
            gsap.to(svg.querySelectorAll(".win"), {
                opacity: 0.7,
                duration: 1.4,
                ease: "sine.inOut",
                yoyo: true,
                repeat: -1,
                stagger: { each: 0.5, from: "random" },
            });
            gsap.fromTo(
                svg.querySelectorAll(".smoke"),
                { y: 0, opacity: 0.4, scale: 0.6 },
                {
                    y: -50,
                    opacity: 0,
                    scale: 2.2,
                    duration: 4,
                    repeat: -1,
                    stagger: 1.6,
                    ease: "power1.out",
                    transformOrigin: "50% 50%",
                },
            );
            gsap.fromTo(
                svg.querySelectorAll(".bird"),
                { x: -120 },
                { x: 960, duration: "random(26,40)", repeat: -1, ease: "none", stagger: 3 },
            );
            gsap.to(svg.querySelectorAll(".halo"), { opacity: 0.55, duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
            gsap.to(svg.querySelectorAll(".streak"), { scaleY: 1.12, opacity: 0.4, duration: 3, ease: "sine.inOut", yoyo: true, repeat: -1, transformOrigin: "50% 0%" });
            gsap.fromTo(svg.querySelectorAll(".mist"), { x: -40 }, { x: 40, duration: 18, ease: "sine.inOut", yoyo: true, repeat: -1 });
            gsap.to(svg.querySelectorAll(".aurora"), { x: 50, scaleY: 1.25, opacity: 0.4, duration: 7, ease: "sine.inOut", yoyo: true, repeat: -1, transformOrigin: "50% 100%" });
            gsap.to(svg.querySelectorAll(".fly"), {
                x: "random(-40,40)",
                y: "random(-30,30)",
                opacity: "random(0.15,1)",
                duration: "random(2,4)",
                repeat: -1,
                yoyo: true,
                ease: "sine.inOut",
                stagger: { each: 0.2, from: "random" },
            });
            gsap.to(svg.querySelectorAll(".flake"), {
                y: "+=130",
                x: "random(-25,25)",
                duration: "random(4,8)",
                repeat: -1,
                ease: "none",
                stagger: { each: 0.1, from: "random" },
            });
            if (big) {
                gsap.to(svg.querySelectorAll(".star"), {
                    opacity: 0.15,
                    duration: 1.2,
                    yoyo: true,
                    repeat: -1,
                    stagger: { each: 0.05, from: "random" },
                });
                gsap.fromTo(
                    svg,
                    { scale: 1.02 },
                    { scale: 1.12, duration: 20, ease: "sine.inOut", yoyo: true, repeat: -1 },
                );
            }
        });

        // Depth effect: the layers slide at different speeds when the mouse moves over a big picture
        document.querySelectorAll(".hero, .auth-img, .prop-top, .page-hero").forEach(function(area) {
            area.addEventListener("mousemove", function(e) {
                let mx = e.clientX / window.innerWidth - 0.5;
                area.querySelectorAll(".layer").forEach(function(layer) {
                    gsap.to(layer, {
                        x: -mx * layer.dataset.depth * 2.2,
                        duration: 1.2,
                        ease: "power2.out",
                        overwrite: "auto",
                    });
                });
            });
        });
    });
    window.addEventListener("load", function() {
        ScrollTrigger.refresh();
    });
}