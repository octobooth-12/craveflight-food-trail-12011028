/* CraveFlight recommendation engine — 100% offline, rule-based.
 * Works in the browser (window.CraveEngine) and in Node (module.exports). */
(function (root, factory) {
  const engine = factory();
  if (typeof module === 'object' && module.exports) module.exports = engine;
  else root.CraveEngine = engine;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MOODS = {
    rainy: { label: 'Rainy & Cozy', emoji: '🌧️' },
    stressed: { label: 'Stressed & Hungry', emoji: '😤' },
    celebration: { label: 'Celebration Mode', emoji: '🎉' },
    latenight: { label: 'Late Night Chill', emoji: '🌙' },
    adventurous: { label: 'Adventurous Foodie', emoji: '🧭' },
  };

  const DIETS = {
    all: { label: 'All / Non-Veg', allows: ['veg', 'egg', 'nonveg'] },
    veg: { label: 'Pure Veg', allows: ['veg'] },
    egg: { label: 'Eggetarian', allows: ['veg', 'egg'] },
  };

  const STOPS = [
    { key: 'warmup', title: 'The Warm-Up', subtitle: 'Snack / Drink', emoji: '☕', share: 0.25 },
    { key: 'main', title: 'The Main Event', subtitle: 'Hero Main Dish', emoji: '🍛', share: 0.55 },
    { key: 'sweet', title: 'The Sweet Finale', subtitle: 'Dessert', emoji: '🍨', share: 0.2 },
  ];

  const MOOD_HOOKS = {
    rainy: ['warms you up before the next drizzle', 'pure monsoon comfort in every bite', 'a sweet blanket for a grey sky'],
    stressed: ['quick, honest fuel to calm the nerves', 'carb-loaded therapy, no appointment needed', 'instant serotonin, zero meetings'],
    celebration: ['kicks off the party on a crunchy high', 'a hero plate worthy of the win', 'the victory lap your squad deserves'],
    latenight: ['the city is asleep, your taste buds are not', 'midnight soul food done right', 'a slow, sweet sign-off to the night'],
    adventurous: ['a bold local opener most tourists miss', 'the dish locals swear by', 'an unexpected twist to end the trail'],
  };

  // D(name, spot, costPerPerson ₹, spice 1-5, diet, moods[], note, tip, emoji)
  const D = (name, spot, cost, spice, diet, moods, note, tip, emoji) => ({ name, spot, cost, spice, diet, moods, note, tip, emoji });

  const CITIES = {
    Bengaluru: {
      emoji: '🌳',
      keys: ['bengaluru', 'bangalore', 'blr', 'indiranagar', 'koramangala', 'jayanagar', 'hsr', 'whitefield', 'malleshwaram', 'basavanagudi', 'mg road', 'btm', 'jp nagar', 'vv puram'],
      warmup: [
        D('Filter Coffee & Maddur Vada', 'Darshini standing counter', 40, 1, 'veg', ['rainy', 'stressed', 'latenight'], 'Crisp onion vada dunked in frothy decoction', "Order coffee 'by-two' so everyone gets a taste", '☕'),
        D('Mirchi Bajji with Onion Masala', 'Roadside bajji cart', 35, 4, 'veg', ['rainy', 'adventurous'], 'Fiery chilli fritters straight off the kadai', 'Ask them to slit & stuff it with lemon-onion masala', '🌶️'),
        D('Masala Chai & Bun Maska', 'Old-school Iyengar bakery', 30, 1, 'veg', ['stressed', 'latenight', 'rainy'], 'Soft buttered bun with gingery chai', 'Ask for the bun toasted on the tawa', '🫖'),
        D('Kuzhi Paddu with Coconut Chutney', 'Darshini tiffin counter', 50, 2, 'veg', ['celebration', 'adventurous'], 'Crispy-outside, fluffy-inside rice dumplings', 'Ask for the extra-spicy red chutney on the side', '🥟'),
        D('Egg Puff & Ginger Tea', 'Corner bakery', 40, 2, 'egg', ['latenight', 'stressed'], 'Flaky puff hiding a masala-coated egg', 'Ask them to warm it in the oven, not microwave', '🥐'),
        D('Chicken 65 Bites', 'Military hotel front counter', 90, 4, 'nonveg', ['celebration', 'adventurous', 'latenight'], 'Curry-leaf tempered, crackling chicken bites', 'Ask for a squeeze of lime and raw onions', '🍗'),
      ],
      main: [
        D('Benne Masala Dosa', 'Legendary CTR-style darshini', 80, 2, 'veg', ['rainy', 'stressed', 'celebration'], 'Butter-roasted dosa with a soft potato heart', 'Ask for extra benne (butter) on top', '🥞'),
        D('Bisi Bele Bath with Boondi', 'Brahmin-style tiffin room', 70, 2, 'veg', ['rainy', 'stressed'], 'Tangy lentil-rice hug with crunchy boondi', 'Ask for a spoon of ghee and extra boondi', '🍲'),
        D('Thatte Idli & Vada Combo', 'Highway-style idli joint', 60, 1, 'veg', ['stressed', 'latenight'], 'Plate-sized soft idlis soaking up sambar', 'Ask for podi with ghee on the side', '🍚'),
        D('Akki Roti with Ennegai Curry', 'Malnad-style eatery', 110, 3, 'veg', ['adventurous', 'celebration'], 'Rice-flour roti with smoky stuffed brinjal', 'Ask for the roti extra-crisp at the edges', '🫓'),
        D('Egg Kheema Dosa', 'Late-night dosa cart', 90, 3, 'egg', ['latenight', 'adventurous'], 'Dosa loaded with spicy scrambled egg masala', 'Ask them to add cheese if you are feeling bold', '🍳'),
        D('Donne Chicken Biryani', 'Military hotel', 150, 3, 'nonveg', ['celebration', 'adventurous', 'latenight'], 'Green-masala biryani served in a leaf bowl', 'Ask for extra raita and a boiled egg', '🍛'),
        D('Ragi Mudde & Naati Koli Saaru', 'Naati military hotel', 170, 4, 'nonveg', ['adventurous', 'rainy'], 'Finger-millet balls with rustic country chicken curry', 'Swallow the mudde, never chew — locals will cheer', '🍗'),
      ],
      sweet: [
        D('Mysore Pak', 'Sri Krishna-style sweet mart', 45, 1, 'veg', ['celebration', 'stressed'], 'Ghee-rich melt-in-mouth gram flour fudge', 'Ask for the soft version, fresh off the tray', '🍬'),
        D('Holige with Ghee', 'Holige mane', 40, 1, 'veg', ['rainy', 'adventurous'], 'Thin sweet flatbread stuffed with jaggery-dal', 'Ask them to pour warm ghee on top', '🫓'),
        D('Rava Kesari', 'Darshini counter', 30, 1, 'veg', ['stressed', 'latenight'], 'Saffron semolina studded with cashews', 'Ask for it hot — it is the best way', '🍮'),
        D('Gadbad Ice Cream', 'Coastal Udupi ice-cream parlour', 90, 1, 'veg', ['celebration', 'adventurous'], 'Layered ice cream, jelly, fruit and nuts', 'Share one tall glass with long spoons', '🍨'),
        D('Caramel Custard', 'Old-school bakery', 55, 1, 'egg', ['latenight', 'rainy'], 'Silky, wobbly custard with burnt-sugar glaze', 'Ask for the slice from the edge for more caramel', '🍮'),
        D('Death by Chocolate', 'Corner House-style dessert parlour', 180, 1, 'veg', ['celebration'], 'The legendary Bengaluru chocolate sundae', 'Order one to share — it is huge', '🍫'),
      ],
    },
    Hyderabad: {
      emoji: '🕌',
      keys: ['hyderabad', 'hyd', 'secunderabad', 'charminar', 'gachibowli', 'banjara', 'jubilee', 'hitech', 'madhapur', 'kondapur', 'ameerpet', 'tolichowki', 'mehdipatnam'],
      warmup: [
        D('Irani Chai & Osmania Biscuits', 'Old City Irani café', 30, 1, 'veg', ['latenight', 'rainy', 'stressed'], 'Creamy dum chai with buttery-salty biscuits', 'Dunk the biscuit for exactly 3 seconds', '🫖'),
        D('Mirchi Bajji (Hyderabadi style)', 'Roadside bandi', 30, 5, 'veg', ['rainy', 'adventurous'], 'Long green chillies in a gram-flour jacket', 'Ask for chopped onions and chaat masala', '🌶️'),
        D('Lukhmi', 'Deccani bakery', 40, 2, 'nonveg', ['adventurous', 'celebration'], 'Square savoury pastry packed with mutton kheema', 'Ask for the freshest batch — it should flake', '🥟'),
        D('Egg Bonda', 'Late-night tea stall', 35, 2, 'egg', ['latenight', 'stressed'], 'Boiled egg fried in spicy besan batter', 'Ask for green chutney on the side', '🥚'),
        D('Punugulu with Allam Chutney', 'Andhra tiffin centre', 40, 3, 'veg', ['celebration', 'stressed'], 'Bite-sized crispy fritters with ginger chutney', 'Ask for extra allam chutney', '🧆'),
        D('Chicken 65 (Original)', 'Late-night Deccani joint', 110, 4, 'nonveg', ['celebration', 'latenight'], 'Hyderabad’s fiery chicken starter', 'Ask for it dry with fried curry leaves', '🍗'),
      ],
      main: [
        D('Chicken Dum Biryani (Half)', 'Late-night biryani house near Charminar', 130, 3, 'nonveg', ['latenight', 'celebration', 'stressed'], 'Long-grain dum biryani with juicy chicken', 'Ask for extra mirchi ka salan and the leg piece', '🍛'),
        D('Mutton Haleem', 'Old City haleem bhatti', 160, 2, 'nonveg', ['rainy', 'adventurous', 'latenight'], 'Slow-pounded wheat and mutton, topped with fried onions', 'Ask for extra birista and a lime wedge', '🥣'),
        D('Paya with Sheermal', 'Nampally breakfast joint', 140, 3, 'nonveg', ['adventurous', 'rainy'], 'Rich trotter stew with saffron flatbread', 'Ask for nalli (bone marrow) if available', '🍲'),
        D('Veg Dum Biryani', 'Famous biryani café', 120, 2, 'veg', ['celebration', 'latenight', 'stressed'], 'Fragrant dum rice layered with spiced veggies', 'Ask for double salan and raita', '🍛'),
        D('Pesarattu Upma', 'Andhra tiffin centre', 70, 2, 'veg', ['stressed', 'rainy'], 'Green-gram dosa stuffed with soft upma', 'Ask for ginger chutney and a ghee drizzle', '🥞'),
        D('Egg Biryani', 'Biryani point', 100, 3, 'egg', ['latenight', 'stressed'], 'Spiced dum rice with masala-fried eggs', 'Ask them to fry the eggs in the salan', '🍳'),
        D('Bagara Rice & Dalcha', 'Deccani home-style mess', 90, 2, 'veg', ['adventurous', 'rainy'], 'Whole-spice rice with tangy lentil-tamarind dalcha', 'Ask for a crispy papad on top', '🍚'),
      ],
      sweet: [
        D('Double Ka Meetha', 'Old City sweet house', 35, 1, 'veg', ['latenight', 'celebration', 'stressed'], 'Fried bread pudding soaked in saffron milk', 'Ask for it warm with extra dry fruits', '🍞'),
        D('Qubani Ka Meetha with Cream', 'Nawabi dessert counter', 70, 1, 'veg', ['celebration', 'adventurous'], 'Stewed Afghan apricots with fresh malai', 'Crack the apricot seed — the kernel is a treat', '🍑'),
        D('Fruit Custard Faluda', 'Late-night juice centre', 60, 1, 'veg', ['latenight', 'celebration'], 'Chilled custard, falooda and fruit tower', 'Ask for extra rose syrup', '🍧'),
        D('Gil-e-Firdaus', 'Ramzan-style kheer stall', 50, 1, 'veg', ['rainy', 'adventurous'], 'Thick bottle-gourd and rice kheer', 'Ask for it chilled if it’s humid', '🥛'),
        D('Osmania Bakery Plum Cake', 'Heritage bakery', 40, 1, 'egg', ['stressed', 'rainy'], 'Rich dried-fruit cake slice', 'Ask for a fresh-cut slice from the loaf', '🍰'),
      ],
    },
    Mumbai: {
      emoji: '🌊',
      keys: ['mumbai', 'bombay', 'bandra', 'andheri', 'colaba', 'dadar', 'juhu', 'powai', 'lower parel', 'churchgate', 'girgaon', 'thane', 'malad', 'goregaon'],
      warmup: [
        D('Vada Pav & Cutting Chai', 'Station-side vada pav stall', 30, 3, 'veg', ['rainy', 'stressed', 'latenight'], 'Mumbai’s soul in a pav with dry garlic chutney', 'Ask for the fried green chilli on the side', '🍔'),
        D('Pani Puri (6 pcs)', 'Juhu chaat bhaiya', 40, 3, 'veg', ['celebration', 'adventurous'], 'Tangy, spicy water bombs that explode in flavour', 'Ask for sweet + teekha mix and a free sukha puri', '🥙'),
        D('Kanda Bhaji & Chai', 'Irani café', 40, 2, 'veg', ['rainy', 'stressed'], 'Crispy onion fritters for monsoon evenings', 'Ask for green chutney and fried chillies', '🧅'),
        D('Bun Maska & Akuri', 'Parsi Irani café', 80, 1, 'egg', ['latenight', 'adventurous', 'rainy'], 'Parsi spiced scrambled eggs with buttered bun', 'Ask for the akuri runny, Parsi-style', '🍳'),
        D('Chicken Seekh Kebab Roll', 'Mohammed Ali Road stall', 90, 3, 'nonveg', ['latenight', 'celebration'], 'Smoky charcoal kebab wrapped in rumali', 'Ask for extra mint chutney and onions', '🌯'),
      ],
      main: [
        D('Amul Butter Pav Bhaji', 'Juhu beach pav bhaji stall', 140, 2, 'veg', ['celebration', 'rainy', 'stressed'], 'Buttery mashed bhaji with toasted pav', 'Ask for extra Amul butter and a squeeze of lime', '🍛'),
        D('Misal Pav', 'Maharashtrian misal house', 90, 4, 'veg', ['adventurous', 'rainy'], 'Fiery sprout curry with farsan crunch', 'Ask for the tarri (spicy oil) on the side', '🌶️'),
        D('Keema Pav', 'Irani café', 160, 3, 'nonveg', ['latenight', 'adventurous'], 'Minced mutton masala with soft pav', 'Ask for a fried egg on top (keema ghotala)', '🍖'),
        D('Bombil Fry Thali', 'Malvani coastal eatery', 220, 3, 'nonveg', ['adventurous', 'celebration'], 'Crispy Bombay duck with solkadhi and rice', 'Ask for solkadhi refill — it cools the spice', '🐟'),
        D('Egg Bhurji Pav', 'Late-night bhurji gaadi', 80, 3, 'egg', ['latenight', 'stressed'], 'Butter-tossed spicy egg scramble with pav', 'Ask for cheese grated on top', '🍳'),
        D('Bombay Sandwich (Grilled)', 'Street sandwich wala', 70, 2, 'veg', ['stressed', 'latenight'], 'Layered veggies, chutney and cheese, grilled', 'Ask for extra masala and mayo dip', '🥪'),
      ],
      sweet: [
        D('Matka Kulfi', 'Chowpatty kulfi stall', 60, 1, 'veg', ['celebration', 'latenight'], 'Dense, slow-reduced milk ice in a clay pot', 'Ask for malai-pista with falooda strands', '🍦'),
        D('Royal Falooda', 'Iconic Bandra falooda house', 120, 1, 'veg', ['celebration', 'adventurous'], 'Rose milk, sabja, vermicelli and ice cream', 'Share one — it is a full meal', '🍧'),
        D('Modak (Ukadiche)', 'Dadar sweet mart', 40, 1, 'veg', ['rainy', 'stressed'], 'Steamed rice dumpling with coconut-jaggery', 'Ask for a spoon of ghee on top', '🥟'),
        D('Mawa Cake', 'Parsi Irani bakery', 35, 1, 'egg', ['latenight', 'rainy', 'stressed'], 'Rich, cardamom-scented milk cake', 'Ask for it with a cup of Irani chai', '🧁'),
        D('Sitaphal Ice Cream', 'Natural ice-cream parlour', 90, 1, 'veg', ['adventurous', 'celebration'], 'Custard-apple ice cream with real fruit', 'Ask for a double scoop with tender coconut', '🍨'),
      ],
    },
    Delhi: {
      emoji: '🏛️',
      keys: ['delhi', 'new delhi', 'ncr', 'chandni chowk', 'connaught', 'cp', 'hauz khas', 'karol bagh', 'lajpat', 'saket', 'rajouri', 'gurgaon', 'gurugram', 'noida', 'majnu'],
      warmup: [
        D('Aloo Tikki Chaat', 'Chandni Chowk chaat wala', 60, 3, 'veg', ['rainy', 'celebration'], 'Crisp potato patties drowned in curd and chutneys', 'Ask for the tikki extra crispy (karari)', '🥔'),
        D('Kulhad Chai & Mathri', 'Roadside tea tapri', 30, 1, 'veg', ['stressed', 'latenight', 'rainy'], 'Earthy clay-cup chai with flaky mathri', 'Ask for adrak-elaichi chai, kadak', '🫖'),
        D('Raj Kachori', 'Lajpat Nagar chaat corner', 80, 3, 'veg', ['celebration', 'adventurous'], 'Giant crispy kachori stuffed with chaat goodness', 'Ask for extra saunth chutney', '🥙'),
        D('Bread Omelette', 'Late-night anda bhurji stall', 50, 2, 'egg', ['latenight', 'stressed'], 'Masala omelette sandwiched in buttered bread', 'Ask for green chillies and chaat masala', '🍳'),
        D('Mutton Seekh Kebab', 'Jama Masjid kebab lane', 120, 3, 'nonveg', ['adventurous', 'latenight', 'celebration'], 'Charcoal-kissed melt-in-mouth kebabs', 'Ask for onion rings and mint chutney', '🍢'),
      ],
      main: [
        D('Chole Bhature', 'Iconic Old Delhi chole shop', 120, 3, 'veg', ['stressed', 'celebration', 'rainy'], 'Puffy bhature with dark, spicy chole', 'Ask for pickled onions and extra chole', '🫓'),
        D('Parantha Thali', 'Paranthe Wali Gali', 140, 2, 'veg', ['adventurous', 'rainy'], 'Ghee-fried stuffed paranthas with sabzi', 'Try the rabri or papad-stuffed parantha', '🥘'),
        D('Butter Chicken & Naan', 'Daryaganj-style dhaba', 260, 2, 'nonveg', ['celebration', 'stressed'], 'The original creamy tomato-butter chicken', 'Ask for extra makhan on top', '🍗'),
        D('Nihari with Khamiri Roti', 'Old Delhi nihari joint', 200, 3, 'nonveg', ['adventurous', 'latenight', 'rainy'], 'Slow-cooked overnight mutton stew', 'Ask for nalli and a lemon squeeze', '🍲'),
        D('Rajma Chawal', 'Office-lane rajma stall', 80, 2, 'veg', ['stressed', 'latenight'], 'Comforting kidney beans curry with rice', 'Ask for a dollop of ghee and pickle', '🍛'),
        D('Egg Curry & Rice', 'Dhaba near the metro', 100, 3, 'egg', ['latenight', 'stressed'], 'Home-style anda curry with steamed rice', 'Ask for onion-tomato salad', '🥚'),
      ],
      sweet: [
        D('Daulat Ki Chaat', 'Chandni Chowk winter vendor', 60, 1, 'veg', ['adventurous', 'celebration'], 'Cloud-like saffron milk foam', 'Eat it fast — it melts in minutes', '☁️'),
        D('Jalebi with Rabri', 'Old famous jalebi wala', 50, 1, 'veg', ['rainy', 'celebration', 'latenight'], 'Hot crisp jalebi with chilled rabri', 'Ask for the jalebi fresh off the oil', '🍥'),
        D('Kulfi Falooda', 'Roshan di kulfi-style stall', 70, 1, 'veg', ['latenight', 'stressed'], 'Dense kulfi with glossy falooda', 'Ask for rose syrup drizzle', '🍦'),
        D('Gulab Jamun (2 pcs)', 'Halwai shop', 40, 1, 'veg', ['stressed', 'rainy'], 'Warm syrup-soaked khoya dumplings', 'Ask for them warm', '🍡'),
        D('Brownie with Hot Fudge', 'Hauz Khas café', 120, 1, 'egg', ['celebration', 'latenight'], 'Gooey brownie with ice cream', 'Ask for extra fudge sauce', '🍫'),
      ],
    },
    Chennai: {
      emoji: '🛕',
      keys: ['chennai', 'madras', 'mylapore', 't nagar', 't. nagar', 'adyar', 'besant', 'anna nagar', 'velachery', 'nungambakkam', 'triplicane', 'egmore', 'guindy'],
      warmup: [
        D('Filter Kaapi', 'Mylapore tiffin room', 30, 1, 'veg', ['stressed', 'rainy', 'latenight'], 'Strong, frothy dabarah-tumbler coffee', 'Ask for it strong and less sugar', '☕'),
        D('Sundal & Bajji', 'Marina beach cart', 40, 3, 'veg', ['rainy', 'adventurous'], 'Spiced chickpeas with raw-banana bajji', 'Ask for the raw mango in your sundal', '🫘'),
        D('Medu Vada with Sambar', 'Saravana-style tiffin hall', 45, 2, 'veg', ['stressed', 'celebration'], 'Crunchy lentil donut floating in sambar', 'Ask for the vada dipped (sambar vada style)', '🍩'),
        D('Kalaan (Mushroom Masala)', 'Street kalaan cart', 50, 4, 'veg', ['latenight', 'adventurous'], 'Chennai’s cult street mushroom gravy', 'Ask for extra onions and lemon', '🍄'),
        D('Egg Kothu Parotta (Mini)', 'Late-night parotta kadai', 70, 3, 'egg', ['latenight', 'adventurous'], 'Shredded parotta tossed with egg on a clanging tawa', 'Ask for extra salna on top', '🍳'),
        D('Chicken 65 (Buhari-style)', 'Classic Mount Road eatery', 120, 4, 'nonveg', ['celebration', 'adventurous'], 'The OG crisp red chicken starter', 'Ask for onion rings and lemon', '🍗'),
      ],
      main: [
        D('Ghee Pongal & Vada', 'Mylapore tiffin room', 70, 1, 'veg', ['stressed', 'rainy'], 'Peppery, ghee-laden rice-lentil comfort', 'Ask for extra ghee and coconut chutney', '🍚'),
        D('Mini Tiffin Combo', 'Saravana-style tiffin hall', 90, 2, 'veg', ['stressed', 'celebration'], 'Mini idli, dosa, pongal, kesari on one plate', 'Ask for podi with gingelly oil', '🍽️'),
        D('Ghee Roast Dosa', 'Ratna-style café', 100, 2, 'veg', ['celebration', 'latenight'], 'Paper-thin, golden ghee roast', 'Ask for the sambar in a bucket — it’s the house way', '🥞'),
        D('Chettinad Chicken Meals', 'Chettinad mess', 220, 5, 'nonveg', ['adventurous', 'celebration'], 'Pepper-fennel fiery chicken with rice & kuzhambu', 'Ask for a second helping of rasam', '🍗'),
        D('Mutton Biryani (Dindigul-style)', 'Dindigul biryani house', 240, 3, 'nonveg', ['celebration', 'latenight'], 'Seeraga samba rice with tender mutton', 'Ask for bread halwa on the side', '🍛'),
        D('Egg Kothu Parotta', 'Late-night parotta kadai', 110, 3, 'egg', ['latenight', 'stressed'], 'Chopped parotta, eggs and salna — loud and loved', 'Ask for extra salna on top', '🍳'),
        D('Kara Kuzhambu Meals', 'Home-style mess', 120, 4, 'veg', ['adventurous', 'rainy'], 'Tangy tamarind gravy with banana-leaf meals', 'Ask for appalam and extra rasam', '🍛'),
      ],
      sweet: [
        D('Rava Kesari', 'Tiffin room counter', 30, 1, 'veg', ['stressed', 'rainy'], 'Saffron semolina sweet with ghee', 'Ask for it hot with cashews', '🍮'),
        D('Jigarthanda', 'Madurai jigarthanda shop', 70, 1, 'veg', ['celebration', 'adventurous', 'latenight'], 'Almond gum, milk & ice cream cooler', 'Ask for the special with double ice cream', '🥤'),
        D('Elaneer Payasam', 'Kerala-style mess', 60, 1, 'veg', ['rainy', 'adventurous'], 'Tender coconut milk pudding', 'Ask for it chilled', '🥥'),
        D('Badam Halwa', 'Heritage sweet stall', 50, 1, 'veg', ['celebration', 'stressed'], 'Rich almond halwa soaked in ghee', 'Ask for a fresh, warm portion', '🍯'),
        D('Bread Halwa', 'Biryani house dessert counter', 40, 1, 'egg', ['latenight'], 'Caramelised bread pudding, biryani’s best friend', 'Ask for extra fried cashews', '🍞'),
      ],
    },
  };

  const DEFAULT_CITY = 'Bengaluru';
  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function detectCity(text) {
    const t = String(text || '').toLowerCase();
    for (const [city, data] of Object.entries(CITIES)) {
      if (data.keys.some((k) => new RegExp('(^|[^a-z])' + escapeRe(k) + '([^a-z]|$)').test(t))) {
        return { city, matched: true };
      }
    }
    return { city: DEFAULT_CITY, matched: false };
  }

  function dishesFor(city, stopKey, diet) {
    const allows = (DIETS[diet] || DIETS.all).allows;
    return CITIES[city][stopKey].filter((d) => allows.includes(d.diet));
  }

  function score(dish, mood, target) {
    const moodHit = dish.moods.indexOf(mood);
    let s = moodHit === -1 ? 0 : 3 - moodHit * 0.4;
    const t = Math.max(target, 1);
    const diff = dish.cost - target;
    s -= Math.abs(diff) / t;
    if (diff > 0) s -= (diff / t) * 6;
    return s;
  }

  function pickBest(options, mood, target) {
    return options.slice().sort((a, b) => score(b, mood, target) - score(a, mood, target) || a.cost - b.cost)[0];
  }

  function buildStop(dish, mood, stopIndex) {
    const hook = MOOD_HOOKS[mood][stopIndex];
    return { ...STOPS[stopIndex], dish: { ...dish, why: `${dish.note} — ${hook}.` } };
  }

  function summarize(stops, groupSize, budget) {
    const perPersonCost = stops.reduce((sum, s) => sum + s.dish.cost, 0);
    const total = perPersonCost * groupSize;
    return {
      perPersonCost,
      total,
      budget,
      groupSize,
      saved: Math.max(0, budget - total),
      over: Math.max(0, total - budget),
      perPersonSplit: Math.round((total / groupSize) * 100) / 100,
      usedPct: budget > 0 ? Math.min(100, Math.round((total / budget) * 100)) : 100,
    };
  }

  /** Curate a 3-stop trail. Dish prices are per person. */
  function curate({ location = 'Indiranagar, Bengaluru', mood = 'rainy', diet = 'all', groupSize = 2, budget = 300 } = {}) {
    groupSize = Math.min(10, Math.max(1, Math.round(Number(groupSize) || 1)));
    budget = Math.max(0, Math.round(Number(budget) || 0));
    if (!MOODS[mood]) mood = 'rainy';
    if (!DIETS[diet]) diet = 'all';
    const { city, matched } = detectCity(location);
    const pp = budget / groupSize;

    const warm = pickBest(dishesFor(city, 'warmup', diet), mood, pp * STOPS[0].share);
    const sweet = pickBest(dishesFor(city, 'sweet', diet), mood, pp * STOPS[2].share);
    const main = pickBest(dishesFor(city, 'main', diet), mood, Math.max(pp - warm.cost - sweet.cost, pp * 0.3));

    const stops = [buildStop(warm, mood, 0), buildStop(main, mood, 1), buildStop(sweet, mood, 2)];
    return {
      input: { location, mood, diet, groupSize, budget },
      city,
      cityMatched: matched,
      cityEmoji: CITIES[city].emoji,
      moodLabel: MOODS[mood].label,
      dietLabel: DIETS[diet].label,
      perPersonBudget: Math.round(pp),
      stops,
      summary: summarize(stops, groupSize, budget),
    };
  }

  /** Swap a stop to the next alternative at a similar price point (cycles through up to 4 nearest-priced dishes). */
  function swap(trail, stopIndex) {
    const { city, input } = trail;
    const stop = trail.stops[stopIndex];
    const options = dishesFor(city, stop.key, input.diet);
    if (options.length < 2) return trail;
    const anchor = stop.anchorCost != null ? stop.anchorCost : stop.dish.cost;
    const pool = options
      .slice()
      .sort((a, b) => Math.abs(a.cost - anchor) - Math.abs(b.cost - anchor) || a.cost - b.cost)
      .slice(0, 4);
    if (!pool.some((d) => d.name === stop.dish.name)) pool.unshift(options.find((d) => d.name === stop.dish.name));
    const idx = pool.findIndex((d) => d.name === stop.dish.name);
    const next = pool[(idx + 1) % pool.length];
    const stops = trail.stops.slice();
    stops[stopIndex] = { ...buildStop(next, input.mood, stopIndex), anchorCost: anchor };
    return { ...trail, stops, summary: summarize(stops, input.groupSize, input.budget) };
  }

  const inr = (n) => '₹' + (Math.round(n * 100) / 100).toLocaleString('en-IN');

  function whatsappText(trail) {
    const s = trail.summary;
    const lines = [
      `✈️🍽️ *CraveFlight Food Trail* — ${trail.input.location}`,
      `Mood: ${trail.moodLabel} • ${trail.dietLabel} • ${s.groupSize} ${s.groupSize === 1 ? 'person' : 'people'}`,
      '',
    ];
    trail.stops.forEach((st, i) => {
      lines.push(`*Stop ${i + 1}: ${st.title}* ${st.dish.emoji}`);
      lines.push(`• ${st.dish.name} @ ${st.dish.spot}`);
      lines.push(`• ${inr(st.dish.cost)}/person × ${s.groupSize} = ${inr(st.dish.cost * s.groupSize)}`);
      lines.push(`• Spice: ${'🌶️'.repeat(st.dish.spice)} | Tip: ${st.dish.tip}`);
      lines.push('');
    });
    lines.push(`💰 Total: ${inr(s.total)} of ${inr(s.budget)} budget`);
    lines.push(s.over > 0 ? `⚠️ Over budget by ${inr(s.over)}` : s.saved > 0 ? `🎉 Saved ${inr(s.saved)}!` : '🎯 Right on budget!');
    lines.push(`🧾 Split: ${inr(s.total)} ÷ ${s.groupSize} = *${inr(s.perPersonSplit)} per person*`);
    lines.push('', 'Stop scrolling. Start tasting. 🚀');
    return lines.join('\n');
  }

  const PRESETS = [
    { id: 'rainy-blr', label: '🌧️ Rainy Bengaluru (₹300 • 2 Friends)', location: 'Indiranagar, Bengaluru', mood: 'rainy', diet: 'all', groupSize: 2, budget: 300 },
    { id: 'hyd-midnight', label: '🌙 Hyderabad Midnight Craving (₹600 • 3 Friends)', location: 'Charminar, Hyderabad', mood: 'latenight', diet: 'all', groupSize: 3, budget: 600 },
    { id: 'hackathon', label: '🎉 Post-Hackathon Celebration (₹1000 • 4 Friends)', location: 'Bandra, Mumbai', mood: 'celebration', diet: 'all', groupSize: 4, budget: 1000 },
    { id: 'solo', label: '🧘 Solo Comfort Food (₹150 • 1 Person)', location: 'Mylapore, Chennai', mood: 'stressed', diet: 'veg', groupSize: 1, budget: 150 },
  ];

  return { MOODS, DIETS, STOPS, CITIES, PRESETS, detectCity, curate, swap, whatsappText, inr };
});
