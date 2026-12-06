/* ============================================================
   REMI DAWGS — SAMPLE MENU
   These are play prices, not a real menu.
   King: change the numbers in this file before you sell.

   Chili, cheese, and slaw are listed twice on purpose:
   once as toppings you can sell alone, and again as add-ons
   on a dawg. If you change a price, change both.
   ============================================================ */
const REMI_MENU = {
  sample: true,
  note: "These are sample items and prices, not a real menu.",
  addons: {
    chili: { id: "chili", name: "Chili", price: 0.75 },
    cheese: { id: "cheese", name: "Cheese", price: 0.75 },
    slaw: { id: "slaw", name: "Slaw", price: 0.5 },
    mustard: { id: "mustard", name: "Mustard", price: 0 },
    onion: { id: "onion", name: "Onion", price: 0 },
    flavor: { id: "flavor", name: "Flavor shot", price: 0.5 },
  },
  flavors: {
    soda: ["Cherry", "Grape", "Orange", "Blue raspberry", "Vanilla cream"],
    lemonade: ["Strawberry", "Watermelon", "Peach", "Cherry", "Blue raspberry"],
  },
  categories: [
    {
      id: "hotdogs",
      name: "Hotdogs",
      items: [
        {
          id: "classic-dawg",
          name: "Classic Dawg",
          sample: true,
          blurb: "Grilled frank on a bun.",
          sizes: [
            { id: "regular", name: "Regular", price: 3 },
            { id: "footlong", name: "Footlong", price: 6 },
          ],
          addonIds: ["chili", "cheese", "slaw", "mustard", "onion"],
        },
        {
          id: "wv-slaw-dawg",
          name: "WV Slaw Dawg",
          sample: true,
          blurb: "Chili, mustard, onion, and slaw are already on it.",
          sizes: [
            { id: "regular", name: "Regular", price: 4 },
            { id: "footlong", name: "Footlong", price: 7 },
          ],
          included: ["Chili", "Mustard", "Onion", "Slaw"],
          addonIds: ["chili", "cheese", "slaw"],
        },
        {
          id: "kids-dawg",
          name: "Kid's Dawg",
          sample: true,
          blurb: "A smaller frank that is easy to hold.",
          price: 2,
          addonIds: ["chili", "cheese", "slaw", "mustard", "onion"],
        },
      ],
    },
    {
      id: "toppings",
      name: "Toppings",
      items: [
        {
          id: "top-chili",
          name: "Chili",
          sample: true,
          blurb: "A spoon of chili for the top.",
          price: 0.75,
        },
        {
          id: "top-cheese",
          name: "Cheese",
          sample: true,
          blurb: "Melted cheese.",
          price: 0.75,
        },
        {
          id: "top-slaw",
          name: "Slaw",
          sample: true,
          blurb: "West Virginia slaw.",
          price: 0.5,
        },
        {
          id: "chips",
          name: "Chips",
          sample: true,
          blurb: "A bag of chips.",
          price: 1.25,
        },
        {
          id: "cup-chili",
          name: "Cup of Chili",
          sample: true,
          blurb: "A cup of chili on the side.",
          price: 3,
        },
      ],
    },
    {
      id: "sodas",
      name: "Flavor Fused Sodas",
      items: [
        {
          id: "canned-soda",
          name: "Canned Soda",
          sample: true,
          blurb: "A cold can.",
          price: 1.25,
        },
        {
          id: "bottled-soda",
          name: "Bottled Soda",
          sample: true,
          blurb: "A cold bottle.",
          price: 2.5,
        },
        {
          id: "flavor-fused",
          name: "Flavor-Fused Soda",
          sample: true,
          blurb: "Soda with a fun flavor mixed in.",
          price: 3,
          flavors: "soda",
        },
        {
          id: "water",
          name: "Water",
          sample: true,
          blurb: "A cold bottle of water.",
          price: 1.25,
        },
      ],
    },
    {
      id: "lemonades",
      name: "Lemonades",
      items: [
        {
          id: "lemonade",
          name: "Lemonade",
          sample: true,
          blurb: "Fresh squeezed. Flavor shot is 50¢.",
          sizes: [
            { id: "small", name: "Small", price: 2.25 },
            { id: "medium", name: "Medium", price: 3.25 },
            { id: "large", name: "Large", price: 4.25 },
          ],
          addonIds: ["flavor"],
          flavorGroup: "lemonade",
        },
      ],
    },
    {
      id: "combos",
      name: "Combos",
      items: [
        {
          id: "dawg-combo",
          name: "Dawg Combo",
          sample: true,
          blurb: "Regular dawg, chips, and a canned soda.",
          price: 5.75,
          flavors: "soda",
        },
        {
          id: "footlong-combo",
          name: "Footlong Combo",
          sample: true,
          blurb: "Footlong, chips, and a lemonade.",
          price: 10,
          flavors: "lemonade",
        },
      ],
    },
  ],
};
