import { connectMongo, getDb, closeMongo } from '../src/bootstrap/database.js';
import { getKafkaProducer, TOPICS } from '../src/bootstrap/kafka.js';
import { ensureTypesenseCollection, typesenseClient, ALIAS_PRODUCTS } from '../src/bootstrap/typesense.js';
import { generateEmbedding, buildProductEmbedText } from '../src/features/search/embed-text.js';
import { logger } from '../src/bootstrap/logger.js';
import { ALL_STORE_IDS } from '../src/locations/stores.js';

// Demo seed catalog: replace sample prices/brands with verified local catalog data before production.
const SEED_CATALOG = [
  {
    "productId": "prod_001_fresh_potato_aloo_batata",
    "title": "Fresh Potato (Aloo / Batata)",
    "pack_size": "1 kg",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 34.0,
    "tags": [
      "potato",
      "aaloo",
      "aloo",
      "batata",
      "alu",
      "potatto"
    ]
  },
  {
    "productId": "prod_002_fresh_red_onion_pyaz_kanda",
    "title": "Fresh Red Onion (Pyaz / Kanda)",
    "pack_size": "1 kg",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 45.0,
    "tags": [
      "onion",
      "pyaz",
      "kanda",
      "vengayam",
      "pyaj"
    ]
  },
  {
    "productId": "prod_003_fresh_hybrid_tomato_tamatar",
    "title": "Fresh Hybrid Tomato (Tamatar)",
    "pack_size": "1 kg",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 38.0,
    "tags": [
      "tomato",
      "tamatar",
      "tamato",
      "thakkali"
    ]
  },
  {
    "productId": "prod_004_green_chilli",
    "title": "Green Chilli",
    "pack_size": "100 g",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 12.0,
    "tags": [
      "green chilli",
      "hari mirch",
      "mirchi"
    ]
  },
  {
    "productId": "prod_005_fresh_ginger",
    "title": "Fresh Ginger",
    "pack_size": "200 g",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 24.0,
    "tags": [
      "ginger",
      "adrak",
      "inji"
    ]
  },
  {
    "productId": "prod_006_fresh_garlic",
    "title": "Fresh Garlic",
    "pack_size": "200 g",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 35.0,
    "tags": [
      "garlic",
      "lahsun",
      "poondu"
    ]
  },
  {
    "productId": "prod_007_lemon",
    "title": "Lemon",
    "pack_size": "250 g",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 30.0,
    "tags": [
      "lemon",
      "nimbu",
      "elumichai"
    ]
  },
  {
    "productId": "prod_008_coriander_leaves",
    "title": "Coriander Leaves",
    "pack_size": "100 g",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 15.0,
    "tags": [
      "coriander",
      "dhaniya",
      "kothamalli"
    ]
  },
  {
    "productId": "prod_009_spinach",
    "title": "Spinach",
    "pack_size": "250 g",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 20.0,
    "tags": [
      "spinach",
      "palak",
      "keerai"
    ]
  },
  {
    "productId": "prod_010_cauliflower",
    "title": "Cauliflower",
    "pack_size": "1 pc",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 35.0,
    "tags": [
      "cauliflower",
      "phool gobhi",
      "gobi"
    ]
  },
  {
    "productId": "prod_011_cabbage",
    "title": "Cabbage",
    "pack_size": "1 pc",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 30.0,
    "tags": [
      "cabbage",
      "patta gobhi"
    ]
  },
  {
    "productId": "prod_012_carrot",
    "title": "Carrot",
    "pack_size": "500 g",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 32.0,
    "tags": [
      "carrot",
      "gajar"
    ]
  },
  {
    "productId": "prod_013_cucumber",
    "title": "Cucumber",
    "pack_size": "500 g",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 28.0,
    "tags": [
      "cucumber",
      "kheera"
    ]
  },
  {
    "productId": "prod_014_capsicum_green",
    "title": "Capsicum Green",
    "pack_size": "500 g",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 45.0,
    "tags": [
      "capsicum",
      "shimla mirch"
    ]
  },
  {
    "productId": "prod_015_brinjal",
    "title": "Brinjal",
    "pack_size": "500 g",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 30.0,
    "tags": [
      "brinjal",
      "baingan",
      "eggplant"
    ]
  },
  {
    "productId": "prod_016_lady_finger",
    "title": "Lady Finger",
    "pack_size": "500 g",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 35.0,
    "tags": [
      "lady finger",
      "bhindi",
      "okra"
    ]
  },
  {
    "productId": "prod_017_bottle_gourd",
    "title": "Bottle Gourd",
    "pack_size": "1 pc",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 32.0,
    "tags": [
      "bottle gourd",
      "lauki",
      "doodhi"
    ]
  },
  {
    "productId": "prod_018_bitter_gourd",
    "title": "Bitter Gourd",
    "pack_size": "500 g",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 38.0,
    "tags": [
      "bitter gourd",
      "karela"
    ]
  },
  {
    "productId": "prod_019_pumpkin",
    "title": "Pumpkin",
    "pack_size": "500 g",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 25.0,
    "tags": [
      "pumpkin",
      "kaddu"
    ]
  },
  {
    "productId": "prod_020_green_peas",
    "title": "Green Peas",
    "pack_size": "500 g",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 55.0,
    "tags": [
      "green peas",
      "matar"
    ]
  },
  {
    "productId": "prod_021_french_beans",
    "title": "French Beans",
    "pack_size": "250 g",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 30.0,
    "tags": [
      "beans",
      "french beans"
    ]
  },
  {
    "productId": "prod_022_radish",
    "title": "Radish",
    "pack_size": "500 g",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 25.0,
    "tags": [
      "radish",
      "mooli"
    ]
  },
  {
    "productId": "prod_023_beetroot",
    "title": "Beetroot",
    "pack_size": "500 g",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 35.0,
    "tags": [
      "beetroot",
      "chukandar"
    ]
  },
  {
    "productId": "prod_024_sweet_corn",
    "title": "Sweet Corn",
    "pack_size": "2 pcs",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 40.0,
    "tags": [
      "sweet corn",
      "makka"
    ]
  },
  {
    "productId": "prod_025_curry_leaves",
    "title": "Curry Leaves",
    "pack_size": "50 g",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 10.0,
    "tags": [
      "curry leaves",
      "kadi patta"
    ]
  },
  {
    "productId": "prod_026_banana",
    "title": "Banana",
    "pack_size": "6 pcs",
    "brand": "Farm Fresh",
    "category": "Fruits & Vegetables",
    "price": 40.0,
    "tags": [
      "banana",
      "kela",
      "vazhai"
    ]
  },
  {
    "productId": "prod_027_apple",
    "title": "Apple",
    "pack_size": "4 pcs",
    "brand": "Farm Fresh",
    "category": "Fruits & Vegetables",
    "price": 120.0,
    "tags": [
      "apple",
      "seb"
    ]
  },
  {
    "productId": "prod_028_nagpur_orange",
    "title": "Nagpur Orange",
    "pack_size": "1 kg",
    "brand": "Farm Fresh",
    "category": "Fruits & Vegetables",
    "price": 85.0,
    "tags": [
      "orange",
      "santra",
      "narangi"
    ]
  },
  {
    "productId": "prod_029_sweet_lime_mosambi",
    "title": "Sweet Lime (Mosambi)",
    "pack_size": "1 kg",
    "brand": "Farm Fresh",
    "category": "Fruits & Vegetables",
    "price": 75.0,
    "tags": [
      "mosambi",
      "sweet lime"
    ]
  },
  {
    "productId": "prod_030_mango",
    "title": "Mango",
    "pack_size": "1 kg",
    "brand": "Farm Fresh",
    "category": "Fruits & Vegetables",
    "price": 110.0,
    "tags": [
      "mango",
      "aam",
      "maanga"
    ]
  },
  {
    "productId": "prod_031_papaya",
    "title": "Papaya",
    "pack_size": "1 pc",
    "brand": "Farm Fresh",
    "category": "Fruits & Vegetables",
    "price": 55.0,
    "tags": [
      "papaya",
      "papita"
    ]
  },
  {
    "productId": "prod_032_watermelon",
    "title": "Watermelon",
    "pack_size": "1 pc",
    "brand": "Farm Fresh",
    "category": "Fruits & Vegetables",
    "price": 65.0,
    "tags": [
      "watermelon",
      "tarbooz"
    ]
  },
  {
    "productId": "prod_033_pomegranate",
    "title": "Pomegranate",
    "pack_size": "500 g",
    "brand": "Farm Fresh",
    "category": "Fruits & Vegetables",
    "price": 95.0,
    "tags": [
      "pomegranate",
      "anar"
    ]
  },
  {
    "productId": "prod_034_guava",
    "title": "Guava",
    "pack_size": "500 g",
    "brand": "Farm Fresh",
    "category": "Fruits & Vegetables",
    "price": 45.0,
    "tags": [
      "guava",
      "amrood"
    ]
  },
  {
    "productId": "prod_035_pineapple",
    "title": "Pineapple",
    "pack_size": "1 pc",
    "brand": "Farm Fresh",
    "category": "Fruits & Vegetables",
    "price": 70.0,
    "tags": [
      "pineapple",
      "ananas"
    ]
  },
  {
    "productId": "prod_036_grapes",
    "title": "Grapes",
    "pack_size": "500 g",
    "brand": "Farm Fresh",
    "category": "Fruits & Vegetables",
    "price": 65.0,
    "tags": [
      "grapes",
      "angoor"
    ]
  },
  {
    "productId": "prod_037_amul_taaza_toned_milk",
    "title": "Amul Taaza Toned Milk",
    "pack_size": "500 ml",
    "brand": "Amul",
    "category": "Dairy & Breakfast",
    "price": 27.0,
    "tags": [
      "milk",
      "doodh",
      "dudh",
      "paal",
      "toned milk"
    ]
  },
  {
    "productId": "prod_038_amul_gold_full_cream_milk",
    "title": "Amul Gold Full Cream Milk",
    "pack_size": "500 ml",
    "brand": "Amul",
    "category": "Dairy & Breakfast",
    "price": 34.0,
    "tags": [
      "full cream milk",
      "amul gold",
      "doodh"
    ]
  },
  {
    "productId": "prod_039_amul_masti_curd",
    "title": "Amul Masti Curd",
    "pack_size": "400 g",
    "brand": "Amul",
    "category": "Dairy & Breakfast",
    "price": 35.0,
    "tags": [
      "curd",
      "dahi",
      "yogurt",
      "thayir"
    ]
  },
  {
    "productId": "prod_040_amul_salted_butter",
    "title": "Amul Salted Butter",
    "pack_size": "100 g",
    "brand": "Amul",
    "category": "Dairy & Breakfast",
    "price": 60.0,
    "tags": [
      "butter",
      "makhan"
    ]
  },
  {
    "productId": "prod_041_amul_cheese_slices",
    "title": "Amul Cheese Slices",
    "pack_size": "200 g",
    "brand": "Amul",
    "category": "Dairy & Breakfast",
    "price": 135.0,
    "tags": [
      "cheese slices",
      "cheese"
    ]
  },
  {
    "productId": "prod_042_amul_paneer",
    "title": "Amul Paneer",
    "pack_size": "200 g",
    "brand": "Amul",
    "category": "Dairy & Breakfast",
    "price": 90.0,
    "tags": [
      "paneer",
      "cottage cheese"
    ]
  },
  {
    "productId": "prod_043_amul_fresh_cream",
    "title": "Amul Fresh Cream",
    "pack_size": "250 ml",
    "brand": "Amul",
    "category": "Dairy & Breakfast",
    "price": 65.0,
    "tags": [
      "fresh cream",
      "cream"
    ]
  },
  {
    "productId": "prod_044_amul_buttermilk",
    "title": "Amul Buttermilk",
    "pack_size": "500 ml",
    "brand": "Amul",
    "category": "Dairy & Breakfast",
    "price": 20.0,
    "tags": [
      "buttermilk",
      "chaas",
      "mattha"
    ]
  },
  {
    "productId": "prod_045_amul_lassi",
    "title": "Amul Lassi",
    "pack_size": "200 ml",
    "brand": "Amul",
    "category": "Dairy & Breakfast",
    "price": 20.0,
    "tags": [
      "lassi",
      "sweet lassi"
    ]
  },
  {
    "productId": "prod_046_mother_dairy_toned_milk",
    "title": "Mother Dairy Toned Milk",
    "pack_size": "500 ml",
    "brand": "Mother Dairy",
    "category": "Dairy & Breakfast",
    "price": 28.0,
    "tags": [
      "milk",
      "mother dairy",
      "doodh"
    ]
  },
  {
    "productId": "prod_047_mother_dairy_paneer",
    "title": "Mother Dairy Paneer",
    "pack_size": "200 g",
    "brand": "Mother Dairy",
    "category": "Dairy & Breakfast",
    "price": 95.0,
    "tags": [
      "paneer",
      "mother dairy paneer"
    ]
  },
  {
    "productId": "prod_048_mother_dairy_curd",
    "title": "Mother Dairy Curd",
    "pack_size": "400 g",
    "brand": "Mother Dairy",
    "category": "Dairy & Breakfast",
    "price": 38.0,
    "tags": [
      "curd",
      "dahi"
    ]
  },
  {
    "productId": "prod_049_eggs",
    "title": "Eggs",
    "pack_size": "6 pcs",
    "brand": "Farm Fresh",
    "category": "Dairy & Breakfast",
    "price": 48.0,
    "tags": [
      "eggs",
      "anda",
      "egg"
    ]
  },
  {
    "productId": "prod_050_brown_bread",
    "title": "Brown Bread",
    "pack_size": "400 g",
    "brand": "Modern",
    "category": "Bakery & Biscuits",
    "price": 45.0,
    "tags": [
      "bread",
      "brown bread"
    ]
  },
  {
    "productId": "prod_051_white_bread",
    "title": "White Bread",
    "pack_size": "400 g",
    "brand": "Harvest Gold",
    "category": "Bakery & Biscuits",
    "price": 40.0,
    "tags": [
      "white bread",
      "bread"
    ]
  },
  {
    "productId": "prod_052_wagh_bakri_premium_ctc_tea",
    "title": "Wagh Bakri Premium CTC Tea",
    "pack_size": "500 g",
    "brand": "Wagh Bakri",
    "category": "Tea, Coffee & More",
    "price": 280.0,
    "tags": [
      "tea",
      "chai",
      "chai patti",
      "ctc tea"
    ]
  },
  {
    "productId": "prod_053_tata_tea_gold",
    "title": "Tata Tea Gold",
    "pack_size": "250 g",
    "brand": "Tata",
    "category": "Tea, Coffee & More",
    "price": 155.0,
    "tags": [
      "tea",
      "tata tea",
      "chai"
    ]
  },
  {
    "productId": "prod_054_red_label_tea",
    "title": "Red Label Tea",
    "pack_size": "250 g",
    "brand": "Brooke Bond",
    "category": "Tea, Coffee & More",
    "price": 135.0,
    "tags": [
      "red label",
      "tea",
      "chai"
    ]
  },
  {
    "productId": "prod_055_nescafe_classic_coffee",
    "title": "Nescafe Classic Coffee",
    "pack_size": "100 g",
    "brand": "Nescafe",
    "category": "Tea, Coffee & More",
    "price": 320.0,
    "tags": [
      "coffee",
      "nescafe",
      "instant coffee"
    ]
  },
  {
    "productId": "prod_056_bru_instant_coffee",
    "title": "Bru Instant Coffee",
    "pack_size": "100 g",
    "brand": "Bru",
    "category": "Tea, Coffee & More",
    "price": 180.0,
    "tags": [
      "bru",
      "coffee"
    ]
  },
  {
    "productId": "prod_057_tata_salt",
    "title": "Tata Salt",
    "pack_size": "1 kg",
    "brand": "Tata",
    "category": "Atta, Rice & Dal",
    "price": 28.0,
    "tags": [
      "salt",
      "namak",
      "tata namak"
    ]
  },
  {
    "productId": "prod_058_madhur_refined_sugar",
    "title": "Madhur Refined Sugar",
    "pack_size": "1 kg",
    "brand": "Madhur",
    "category": "Atta, Rice & Dal",
    "price": 52.0,
    "tags": [
      "sugar",
      "cheeni",
      "shakkar",
      "chini"
    ]
  },
  {
    "productId": "prod_059_aashirvaad_shudh_chakki_atta",
    "title": "Aashirvaad Shudh Chakki Atta",
    "pack_size": "5 kg",
    "brand": "Aashirvaad",
    "category": "Atta, Rice & Dal",
    "price": 245.0,
    "tags": [
      "atta",
      "wheat flour",
      "gehu ka aata"
    ]
  },
  {
    "productId": "prod_060_fortune_chakki_fresh_atta",
    "title": "Fortune Chakki Fresh Atta",
    "pack_size": "5 kg",
    "brand": "Fortune",
    "category": "Atta, Rice & Dal",
    "price": 230.0,
    "tags": [
      "atta",
      "wheat flour"
    ]
  },
  {
    "productId": "prod_061_india_gate_basmati_rice",
    "title": "India Gate Basmati Rice",
    "pack_size": "1 kg",
    "brand": "India Gate",
    "category": "Atta, Rice & Dal",
    "price": 145.0,
    "tags": [
      "rice",
      "basmati chawal",
      "chawal"
    ]
  },
  {
    "productId": "prod_062_daawat_rozana_basmati_rice",
    "title": "Daawat Rozana Basmati Rice",
    "pack_size": "1 kg",
    "brand": "Daawat",
    "category": "Atta, Rice & Dal",
    "price": 95.0,
    "tags": [
      "rice",
      "basmati",
      "chawal"
    ]
  },
  {
    "productId": "prod_063_tata_sampann_toor_dal",
    "title": "Tata Sampann Toor Dal",
    "pack_size": "1 kg",
    "brand": "Tata Sampann",
    "category": "Atta, Rice & Dal",
    "price": 185.0,
    "tags": [
      "toor dal",
      "arhar dal",
      "toor"
    ]
  },
  {
    "productId": "prod_064_moong_dal",
    "title": "Moong Dal",
    "pack_size": "1 kg",
    "brand": "Tata Sampann",
    "category": "Atta, Rice & Dal",
    "price": 145.0,
    "tags": [
      "moong dal",
      "mung dal"
    ]
  },
  {
    "productId": "prod_065_chana_dal",
    "title": "Chana Dal",
    "pack_size": "1 kg",
    "brand": "Tata Sampann",
    "category": "Atta, Rice & Dal",
    "price": 95.0,
    "tags": [
      "chana dal",
      "gram dal"
    ]
  },
  {
    "productId": "prod_066_masoor_dal",
    "title": "Masoor Dal",
    "pack_size": "1 kg",
    "brand": "Tata Sampann",
    "category": "Atta, Rice & Dal",
    "price": 110.0,
    "tags": [
      "masoor dal",
      "red lentils"
    ]
  },
  {
    "productId": "prod_067_urad_dal",
    "title": "Urad Dal",
    "pack_size": "1 kg",
    "brand": "Tata Sampann",
    "category": "Atta, Rice & Dal",
    "price": 135.0,
    "tags": [
      "urad dal",
      "black gram"
    ]
  },
  {
    "productId": "prod_068_kabuli_chana",
    "title": "Kabuli Chana",
    "pack_size": "1 kg",
    "brand": "Tata Sampann",
    "category": "Atta, Rice & Dal",
    "price": 125.0,
    "tags": [
      "chickpeas",
      "chole",
      "kabuli chana"
    ]
  },
  {
    "productId": "prod_069_rajma",
    "title": "Rajma",
    "pack_size": "500 g",
    "brand": "Tata Sampann",
    "category": "Atta, Rice & Dal",
    "price": 85.0,
    "tags": [
      "rajma",
      "kidney beans"
    ]
  },
  {
    "productId": "prod_070_besan",
    "title": "Besan",
    "pack_size": "1 kg",
    "brand": "Fortune",
    "category": "Atta, Rice & Dal",
    "price": 95.0,
    "tags": [
      "besan",
      "gram flour"
    ]
  },
  {
    "productId": "prod_071_maida",
    "title": "Maida",
    "pack_size": "1 kg",
    "brand": "Fortune",
    "category": "Atta, Rice & Dal",
    "price": 48.0,
    "tags": [
      "maida",
      "refined flour"
    ]
  },
  {
    "productId": "prod_072_poha",
    "title": "Poha",
    "pack_size": "500 g",
    "brand": "Tata Sampann",
    "category": "Atta, Rice & Dal",
    "price": 55.0,
    "tags": [
      "poha",
      "flattened rice",
      "chivda"
    ]
  },
  {
    "productId": "prod_073_sooji_rava",
    "title": "Sooji Rava",
    "pack_size": "500 g",
    "brand": "Fortune",
    "category": "Atta, Rice & Dal",
    "price": 38.0,
    "tags": [
      "sooji",
      "rava",
      "semolina"
    ]
  },
  {
    "productId": "prod_074_fortune_sunflower_oil",
    "title": "Fortune Sunflower Oil",
    "pack_size": "1 L",
    "brand": "Fortune",
    "category": "Oils & Masala",
    "price": 145.0,
    "tags": [
      "sunflower oil",
      "cooking oil",
      "tel"
    ]
  },
  {
    "productId": "prod_075_fortune_mustard_oil",
    "title": "Fortune Mustard Oil",
    "pack_size": "1 L",
    "brand": "Fortune",
    "category": "Oils & Masala",
    "price": 165.0,
    "tags": [
      "mustard oil",
      "sarson tel"
    ]
  },
  {
    "productId": "prod_076_groundnut_oil",
    "title": "Groundnut Oil",
    "pack_size": "1 L",
    "brand": "Fortune",
    "category": "Oils & Masala",
    "price": 190.0,
    "tags": [
      "groundnut oil",
      "peanut oil"
    ]
  },
  {
    "productId": "prod_077_ghee",
    "title": "Ghee",
    "pack_size": "500 ml",
    "brand": "Amul",
    "category": "Oils & Masala",
    "price": 315.0,
    "tags": [
      "ghee",
      "clarified butter"
    ]
  },
  {
    "productId": "prod_078_turmeric_powder",
    "title": "Turmeric Powder",
    "pack_size": "200 g",
    "brand": "Everest",
    "category": "Oils & Masala",
    "price": 58.0,
    "tags": [
      "turmeric",
      "haldi"
    ]
  },
  {
    "productId": "prod_079_red_chilli_powder",
    "title": "Red Chilli Powder",
    "pack_size": "200 g",
    "brand": "Everest",
    "category": "Oils & Masala",
    "price": 75.0,
    "tags": [
      "chilli powder",
      "lal mirch"
    ]
  },
  {
    "productId": "prod_080_coriander_powder",
    "title": "Coriander Powder",
    "pack_size": "200 g",
    "brand": "Everest",
    "category": "Oils & Masala",
    "price": 55.0,
    "tags": [
      "coriander powder",
      "dhaniya powder"
    ]
  },
  {
    "productId": "prod_081_garam_masala",
    "title": "Garam Masala",
    "pack_size": "100 g",
    "brand": "MDH",
    "category": "Oils & Masala",
    "price": 78.0,
    "tags": [
      "garam masala",
      "spice mix"
    ]
  },
  {
    "productId": "prod_082_cumin_seeds",
    "title": "Cumin Seeds",
    "pack_size": "100 g",
    "brand": "Catch",
    "category": "Oils & Masala",
    "price": 42.0,
    "tags": [
      "cumin",
      "jeera"
    ]
  },
  {
    "productId": "prod_083_mustard_seeds",
    "title": "Mustard Seeds",
    "pack_size": "100 g",
    "brand": "Catch",
    "category": "Oils & Masala",
    "price": 28.0,
    "tags": [
      "mustard seeds",
      "rai"
    ]
  },
  {
    "productId": "prod_084_black_pepper",
    "title": "Black Pepper",
    "pack_size": "50 g",
    "brand": "Catch",
    "category": "Oils & Masala",
    "price": 65.0,
    "tags": [
      "black pepper",
      "kali mirch"
    ]
  },
  {
    "productId": "prod_085_asafoetida_hing",
    "title": "Asafoetida Hing",
    "pack_size": "10 g",
    "brand": "Everest",
    "category": "Oils & Masala",
    "price": 35.0,
    "tags": [
      "hing",
      "asafoetida"
    ]
  },
  {
    "productId": "prod_086_pav_bhaji_masala",
    "title": "Pav Bhaji Masala",
    "pack_size": "100 g",
    "brand": "Everest",
    "category": "Oils & Masala",
    "price": 65.0,
    "tags": [
      "pav bhaji masala"
    ]
  },
  {
    "productId": "prod_087_chaat_masala",
    "title": "Chaat Masala",
    "pack_size": "100 g",
    "brand": "Everest",
    "category": "Oils & Masala",
    "price": 55.0,
    "tags": [
      "chaat masala"
    ]
  },
  {
    "productId": "prod_088_parle_g_biscuits",
    "title": "Parle-G Biscuits",
    "pack_size": "800 g",
    "brand": "Parle",
    "category": "Bakery & Biscuits",
    "price": 70.0,
    "tags": [
      "biscuit",
      "parle g",
      "gluco biscuit"
    ]
  },
  {
    "productId": "prod_089_britannia_good_day_butter_cookies",
    "title": "Britannia Good Day Butter Cookies",
    "pack_size": "200 g",
    "brand": "Britannia",
    "category": "Bakery & Biscuits",
    "price": 40.0,
    "tags": [
      "cookies",
      "good day",
      "butter biscuits"
    ]
  },
  {
    "productId": "prod_090_britannia_marie_gold",
    "title": "Britannia Marie Gold",
    "pack_size": "250 g",
    "brand": "Britannia",
    "category": "Bakery & Biscuits",
    "price": 35.0,
    "tags": [
      "marie biscuit",
      "tea biscuit"
    ]
  },
  {
    "productId": "prod_091_oreo_original",
    "title": "Oreo Original",
    "pack_size": "120 g",
    "brand": "Oreo",
    "category": "Bakery & Biscuits",
    "price": 35.0,
    "tags": [
      "oreo",
      "chocolate biscuit"
    ]
  },
  {
    "productId": "prod_092_hide_seek_chocolate_chip",
    "title": "Hide & Seek Chocolate Chip",
    "pack_size": "200 g",
    "brand": "Parle",
    "category": "Bakery & Biscuits",
    "price": 40.0,
    "tags": [
      "hide and seek",
      "chocolate cookies"
    ]
  },
  {
    "productId": "prod_093_britannia_nutrichoice_digestive",
    "title": "Britannia NutriChoice Digestive",
    "pack_size": "200 g",
    "brand": "Britannia",
    "category": "Bakery & Biscuits",
    "price": 45.0,
    "tags": [
      "digestive biscuit",
      "nutrichoice"
    ]
  },
  {
    "productId": "prod_094_rusk_toast",
    "title": "Rusk Toast",
    "pack_size": "300 g",
    "brand": "Bisk Farm",
    "category": "Bakery & Biscuits",
    "price": 55.0,
    "tags": [
      "rusk",
      "toast",
      "chai rusk"
    ]
  },
  {
    "productId": "prod_095_maggi_2_minute_masala_noodles",
    "title": "Maggi 2-Minute Masala Noodles",
    "pack_size": "280 g",
    "brand": "Nestle",
    "category": "Instant & Frozen",
    "price": 56.0,
    "tags": [
      "maggi",
      "noodles",
      "magi"
    ]
  },
  {
    "productId": "prod_096_yippee_magic_masala_noodles",
    "title": "Yippee Magic Masala Noodles",
    "pack_size": "260 g",
    "brand": "Sunfeast",
    "category": "Instant & Frozen",
    "price": 55.0,
    "tags": [
      "yippee",
      "noodles"
    ]
  },
  {
    "productId": "prod_097_knorr_tomato_soup",
    "title": "Knorr Tomato Soup",
    "pack_size": "1 pack",
    "brand": "Knorr",
    "category": "Instant & Frozen",
    "price": 65.0,
    "tags": [
      "tomato soup",
      "instant soup"
    ]
  },
  {
    "productId": "prod_098_ching_s_schezwan_chutney",
    "title": "Ching's Schezwan Chutney",
    "pack_size": "250 g",
    "brand": "Ching's",
    "category": "Instant & Frozen",
    "price": 85.0,
    "tags": [
      "schezwan chutney",
      "chutney"
    ]
  },
  {
    "productId": "prod_099_frozen_green_peas",
    "title": "Frozen Green Peas",
    "pack_size": "500 g",
    "brand": "Safal",
    "category": "Instant & Frozen",
    "price": 75.0,
    "tags": [
      "frozen peas",
      "matar"
    ]
  },
  {
    "productId": "prod_100_frozen_french_fries",
    "title": "Frozen French Fries",
    "pack_size": "400 g",
    "brand": "McCain",
    "category": "Instant & Frozen",
    "price": 115.0,
    "tags": [
      "french fries",
      "fries"
    ]
  },
  {
    "productId": "prod_101_kissan_tomato_ketchup",
    "title": "Kissan Tomato Ketchup",
    "pack_size": "500 g",
    "brand": "Kissan",
    "category": "Sauces & Spreads",
    "price": 115.0,
    "tags": [
      "ketchup",
      "tomato sauce"
    ]
  },
  {
    "productId": "prod_102_maggi_hot_sweet_sauce",
    "title": "Maggi Hot & Sweet Sauce",
    "pack_size": "500 g",
    "brand": "Maggi",
    "category": "Sauces & Spreads",
    "price": 125.0,
    "tags": [
      "hot and sweet",
      "sauce"
    ]
  },
  {
    "productId": "prod_103_veeba_eggless_mayonnaise",
    "title": "Veeba Eggless Mayonnaise",
    "pack_size": "250 g",
    "brand": "Veeba",
    "category": "Sauces & Spreads",
    "price": 95.0,
    "tags": [
      "mayonnaise",
      "mayo"
    ]
  },
  {
    "productId": "prod_104_kissan_mixed_fruit_jam",
    "title": "Kissan Mixed Fruit Jam",
    "pack_size": "200 g",
    "brand": "Kissan",
    "category": "Sauces & Spreads",
    "price": 75.0,
    "tags": [
      "jam",
      "mixed fruit jam"
    ]
  },
  {
    "productId": "prod_105_patanjali_honey",
    "title": "Patanjali Honey",
    "pack_size": "250 g",
    "brand": "Patanjali",
    "category": "Sauces & Spreads",
    "price": 120.0,
    "tags": [
      "honey",
      "shahad"
    ]
  },
  {
    "productId": "prod_106_nutella_hazelnut_spread",
    "title": "Nutella Hazelnut Spread",
    "pack_size": "180 g",
    "brand": "Nutella",
    "category": "Sauces & Spreads",
    "price": 199.0,
    "tags": [
      "nutella",
      "chocolate spread"
    ]
  },
  {
    "productId": "prod_107_lay_s_classic_salted_chips",
    "title": "Lay's Classic Salted Chips",
    "pack_size": "52 g",
    "brand": "Lay's",
    "category": "Snacks",
    "price": 20.0,
    "tags": [
      "chips",
      "lays",
      "potato chips"
    ]
  },
  {
    "productId": "prod_108_kurkure_masala_munch",
    "title": "Kurkure Masala Munch",
    "pack_size": "90 g",
    "brand": "Kurkure",
    "category": "Snacks",
    "price": 20.0,
    "tags": [
      "kurkure",
      "namkeen"
    ]
  },
  {
    "productId": "prod_109_haldiram_aloo_bhujia",
    "title": "Haldiram Aloo Bhujia",
    "pack_size": "200 g",
    "brand": "Haldiram's",
    "category": "Snacks",
    "price": 55.0,
    "tags": [
      "bhujia",
      "namkeen",
      "aloo bhujia"
    ]
  },
  {
    "productId": "prod_110_bingo_mad_angles",
    "title": "Bingo Mad Angles",
    "pack_size": "72 g",
    "brand": "Bingo",
    "category": "Snacks",
    "price": 20.0,
    "tags": [
      "mad angles",
      "chips"
    ]
  },
  {
    "productId": "prod_111_too_yumm_karare",
    "title": "Too Yumm Karare",
    "pack_size": "60 g",
    "brand": "Too Yumm",
    "category": "Snacks",
    "price": 20.0,
    "tags": [
      "karare",
      "snacks"
    ]
  },
  {
    "productId": "prod_112_haldiram_moong_dal",
    "title": "Haldiram Moong Dal",
    "pack_size": "200 g",
    "brand": "Haldiram's",
    "category": "Snacks",
    "price": 55.0,
    "tags": [
      "moong dal namkeen",
      "namkeen"
    ]
  },
  {
    "productId": "prod_113_bikaji_bhujia",
    "title": "Bikaji Bhujia",
    "pack_size": "200 g",
    "brand": "Bikaji",
    "category": "Snacks",
    "price": 50.0,
    "tags": [
      "bhujia",
      "bikaneri bhujia"
    ]
  },
  {
    "productId": "prod_114_cadbury_dairy_milk",
    "title": "Cadbury Dairy Milk",
    "pack_size": "52 g",
    "brand": "Cadbury",
    "category": "Chocolates & Sweets",
    "price": 40.0,
    "tags": [
      "chocolate",
      "dairy milk"
    ]
  },
  {
    "productId": "prod_115_kitkat",
    "title": "KitKat",
    "pack_size": "42 g",
    "brand": "Nestle",
    "category": "Chocolates & Sweets",
    "price": 30.0,
    "tags": [
      "kitkat",
      "wafer chocolate"
    ]
  },
  {
    "productId": "prod_116_perk_chocolate",
    "title": "Perk Chocolate",
    "pack_size": "40 g",
    "brand": "Cadbury",
    "category": "Chocolates & Sweets",
    "price": 20.0,
    "tags": [
      "perk",
      "chocolate"
    ]
  },
  {
    "productId": "prod_117_5_star_chocolate",
    "title": "5 Star Chocolate",
    "pack_size": "40 g",
    "brand": "Cadbury",
    "category": "Chocolates & Sweets",
    "price": 20.0,
    "tags": [
      "five star",
      "chocolate"
    ]
  },
  {
    "productId": "prod_118_munch_chocolate",
    "title": "Munch Chocolate",
    "pack_size": "40 g",
    "brand": "Nestle",
    "category": "Chocolates & Sweets",
    "price": 20.0,
    "tags": [
      "munch",
      "wafer"
    ]
  },
  {
    "productId": "prod_119_haldiram_gulab_jamun",
    "title": "Haldiram Gulab Jamun",
    "pack_size": "1 kg",
    "brand": "Haldiram's",
    "category": "Chocolates & Sweets",
    "price": 220.0,
    "tags": [
      "gulab jamun",
      "mithai"
    ]
  },
  {
    "productId": "prod_120_coca_cola",
    "title": "Coca-Cola",
    "pack_size": "750 ml",
    "brand": "Coca-Cola",
    "category": "Cold Drinks",
    "price": 40.0,
    "tags": [
      "coke",
      "cola",
      "cold drink"
    ]
  },
  {
    "productId": "prod_121_thums_up",
    "title": "Thums Up",
    "pack_size": "750 ml",
    "brand": "Thums Up",
    "category": "Cold Drinks",
    "price": 40.0,
    "tags": [
      "thums up",
      "cola"
    ]
  },
  {
    "productId": "prod_122_sprite",
    "title": "Sprite",
    "pack_size": "750 ml",
    "brand": "Sprite",
    "category": "Cold Drinks",
    "price": 40.0,
    "tags": [
      "sprite",
      "lemon soda"
    ]
  },
  {
    "productId": "prod_123_fanta_orange",
    "title": "Fanta Orange",
    "pack_size": "750 ml",
    "brand": "Fanta",
    "category": "Cold Drinks",
    "price": 40.0,
    "tags": [
      "fanta",
      "orange drink"
    ]
  },
  {
    "productId": "prod_124_limca",
    "title": "Limca",
    "pack_size": "750 ml",
    "brand": "Limca",
    "category": "Cold Drinks",
    "price": 40.0,
    "tags": [
      "limca",
      "lemon drink"
    ]
  },
  {
    "productId": "prod_125_real_mango_juice",
    "title": "Real Mango Juice",
    "pack_size": "1 L",
    "brand": "Real",
    "category": "Juices",
    "price": 110.0,
    "tags": [
      "mango juice",
      "real juice"
    ]
  },
  {
    "productId": "prod_126_tropicana_mixed_fruit_juice",
    "title": "Tropicana Mixed Fruit Juice",
    "pack_size": "1 L",
    "brand": "Tropicana",
    "category": "Juices",
    "price": 115.0,
    "tags": [
      "mixed fruit juice",
      "tropicana"
    ]
  },
  {
    "productId": "prod_127_paper_boat_aam_panna",
    "title": "Paper Boat Aam Panna",
    "pack_size": "600 ml",
    "brand": "Paper Boat",
    "category": "Juices",
    "price": 45.0,
    "tags": [
      "aam panna",
      "raw mango drink"
    ]
  },
  {
    "productId": "prod_128_bisleri_mineral_water",
    "title": "Bisleri Mineral Water",
    "pack_size": "1 L",
    "brand": "Bisleri",
    "category": "Water",
    "price": 20.0,
    "tags": [
      "water",
      "mineral water",
      "paani"
    ]
  },
  {
    "productId": "prod_129_kinley_water",
    "title": "Kinley Water",
    "pack_size": "1 L",
    "brand": "Kinley",
    "category": "Water",
    "price": 20.0,
    "tags": [
      "kinley",
      "drinking water"
    ]
  },
  {
    "productId": "prod_130_red_bull_energy_drink",
    "title": "Red Bull Energy Drink",
    "pack_size": "250 ml",
    "brand": "Red Bull",
    "category": "Cold Drinks",
    "price": 125.0,
    "tags": [
      "energy drink",
      "red bull"
    ]
  },
  {
    "productId": "prod_131_nescafe_cold_coffee",
    "title": "Nescafe Cold Coffee",
    "pack_size": "180 ml",
    "brand": "Nescafe",
    "category": "Cold Drinks",
    "price": 40.0,
    "tags": [
      "cold coffee",
      "iced coffee"
    ]
  },
  {
    "productId": "prod_132_surf_excel_easy_wash",
    "title": "Surf Excel Easy Wash",
    "pack_size": "1 kg",
    "brand": "Surf Excel",
    "category": "Household Essentials",
    "price": 145.0,
    "tags": [
      "detergent",
      "washing powder",
      "surf"
    ]
  },
  {
    "productId": "prod_133_tide_plus_detergent",
    "title": "Tide Plus Detergent",
    "pack_size": "1 kg",
    "brand": "Tide",
    "category": "Household Essentials",
    "price": 120.0,
    "tags": [
      "tide",
      "detergent powder"
    ]
  },
  {
    "productId": "prod_134_ariel_matic_liquid",
    "title": "Ariel Matic Liquid",
    "pack_size": "1 L",
    "brand": "Ariel",
    "category": "Household Essentials",
    "price": 230.0,
    "tags": [
      "ariel",
      "liquid detergent"
    ]
  },
  {
    "productId": "prod_135_vim_dishwash_bar",
    "title": "Vim Dishwash Bar",
    "pack_size": "200 g",
    "brand": "Vim",
    "category": "Household Essentials",
    "price": 20.0,
    "tags": [
      "dishwash",
      "bartan soap"
    ]
  },
  {
    "productId": "prod_136_vim_dishwash_liquid",
    "title": "Vim Dishwash Liquid",
    "pack_size": "500 ml",
    "brand": "Vim",
    "category": "Household Essentials",
    "price": 105.0,
    "tags": [
      "dishwash liquid"
    ]
  },
  {
    "productId": "prod_137_harpic_toilet_cleaner",
    "title": "Harpic Toilet Cleaner",
    "pack_size": "500 ml",
    "brand": "Harpic",
    "category": "Household Essentials",
    "price": 105.0,
    "tags": [
      "toilet cleaner",
      "harpic"
    ]
  },
  {
    "productId": "prod_138_lizol_floor_cleaner",
    "title": "Lizol Floor Cleaner",
    "pack_size": "500 ml",
    "brand": "Lizol",
    "category": "Household Essentials",
    "price": 110.0,
    "tags": [
      "floor cleaner",
      "lizol"
    ]
  },
  {
    "productId": "prod_139_colin_glass_cleaner",
    "title": "Colin Glass Cleaner",
    "pack_size": "500 ml",
    "brand": "Colin",
    "category": "Household Essentials",
    "price": 105.0,
    "tags": [
      "glass cleaner",
      "colin"
    ]
  },
  {
    "productId": "prod_140_exo_dishwash_bar",
    "title": "Exo Dishwash Bar",
    "pack_size": "250 g",
    "brand": "Exo",
    "category": "Household Essentials",
    "price": 25.0,
    "tags": [
      "dishwash bar",
      "exo"
    ]
  },
  {
    "productId": "prod_141_good_knight_mosquito_refill",
    "title": "Good Knight Mosquito Refill",
    "pack_size": "45 ml",
    "brand": "Good Knight",
    "category": "Household Essentials",
    "price": 75.0,
    "tags": [
      "mosquito repellent",
      "good knight"
    ]
  },
  {
    "productId": "prod_142_eveready_aa_batteries",
    "title": "Eveready AA Batteries",
    "pack_size": "2 pcs",
    "brand": "Eveready",
    "category": "Household Essentials",
    "price": 30.0,
    "tags": [
      "aa battery",
      "batteries"
    ]
  },
  {
    "productId": "prod_143_cello_garbage_bags",
    "title": "Cello Garbage Bags",
    "pack_size": "30 pcs",
    "brand": "Cello",
    "category": "Household Essentials",
    "price": 95.0,
    "tags": [
      "garbage bags",
      "trash bags"
    ]
  },
  {
    "productId": "prod_144_parachute_coconut_oil",
    "title": "Parachute Coconut Oil",
    "pack_size": "200 ml",
    "brand": "Parachute",
    "category": "Personal Care",
    "price": 85.0,
    "tags": [
      "coconut oil",
      "hair oil"
    ]
  },
  {
    "productId": "prod_145_dabur_amla_hair_oil",
    "title": "Dabur Amla Hair Oil",
    "pack_size": "180 ml",
    "brand": "Dabur",
    "category": "Personal Care",
    "price": 95.0,
    "tags": [
      "amla oil",
      "hair oil"
    ]
  },
  {
    "productId": "prod_146_head_shoulders_shampoo",
    "title": "Head & Shoulders Shampoo",
    "pack_size": "180 ml",
    "brand": "Head & Shoulders",
    "category": "Personal Care",
    "price": 165.0,
    "tags": [
      "shampoo",
      "anti dandruff"
    ]
  },
  {
    "productId": "prod_147_clinic_plus_shampoo",
    "title": "Clinic Plus Shampoo",
    "pack_size": "175 ml",
    "brand": "Clinic Plus",
    "category": "Personal Care",
    "price": 105.0,
    "tags": [
      "shampoo",
      "clinic plus"
    ]
  },
  {
    "productId": "prod_148_dove_bathing_bar",
    "title": "Dove Bathing Bar",
    "pack_size": "100 g",
    "brand": "Dove",
    "category": "Personal Care",
    "price": 60.0,
    "tags": [
      "soap",
      "bathing bar"
    ]
  },
  {
    "productId": "prod_149_lifebuoy_soap",
    "title": "Lifebuoy Soap",
    "pack_size": "100 g",
    "brand": "Lifebuoy",
    "category": "Personal Care",
    "price": 35.0,
    "tags": [
      "soap",
      "lifebuoy"
    ]
  },
  {
    "productId": "prod_150_lux_rose_soap",
    "title": "Lux Rose Soap",
    "pack_size": "100 g",
    "brand": "Lux",
    "category": "Personal Care",
    "price": 35.0,
    "tags": [
      "lux soap",
      "bathing soap"
    ]
  },
  {
    "productId": "prod_151_dettol_original_soap",
    "title": "Dettol Original Soap",
    "pack_size": "125 g",
    "brand": "Dettol",
    "category": "Personal Care",
    "price": 55.0,
    "tags": [
      "dettol soap",
      "antibacterial soap"
    ]
  },
  {
    "productId": "prod_152_colgate_strong_teeth_toothpaste",
    "title": "Colgate Strong Teeth Toothpaste",
    "pack_size": "150 g",
    "brand": "Colgate",
    "category": "Personal Care",
    "price": 95.0,
    "tags": [
      "toothpaste",
      "colgate"
    ]
  },
  {
    "productId": "prod_153_pepsodent_germicheck_toothpaste",
    "title": "Pepsodent Germicheck Toothpaste",
    "pack_size": "150 g",
    "brand": "Pepsodent",
    "category": "Personal Care",
    "price": 85.0,
    "tags": [
      "toothpaste",
      "pepsodent"
    ]
  },
  {
    "productId": "prod_154_oral_b_toothbrush",
    "title": "Oral-B Toothbrush",
    "pack_size": "1 pc",
    "brand": "Oral-B",
    "category": "Personal Care",
    "price": 45.0,
    "tags": [
      "toothbrush",
      "brush"
    ]
  },
  {
    "productId": "prod_155_closeup_red_hot_toothpaste",
    "title": "Closeup Red Hot Toothpaste",
    "pack_size": "150 g",
    "brand": "Closeup",
    "category": "Personal Care",
    "price": 95.0,
    "tags": [
      "toothpaste",
      "closeup"
    ]
  },
  {
    "productId": "prod_156_nivea_soft_cream",
    "title": "Nivea Soft Cream",
    "pack_size": "100 ml",
    "brand": "Nivea",
    "category": "Personal Care",
    "price": 145.0,
    "tags": [
      "moisturizer",
      "nivea cream"
    ]
  },
  {
    "productId": "prod_157_vaseline_petroleum_jelly",
    "title": "Vaseline Petroleum Jelly",
    "pack_size": "100 ml",
    "brand": "Vaseline",
    "category": "Personal Care",
    "price": 75.0,
    "tags": [
      "petroleum jelly",
      "vaseline"
    ]
  },
  {
    "productId": "prod_158_pond_s_dreamflower_talc",
    "title": "Pond's Dreamflower Talc",
    "pack_size": "100 g",
    "brand": "Pond's",
    "category": "Personal Care",
    "price": 95.0,
    "tags": [
      "talcum powder",
      "talc"
    ]
  },
  {
    "productId": "prod_159_whisper_ultra_sanitary_pads",
    "title": "Whisper Ultra Sanitary Pads",
    "pack_size": "7 pcs",
    "brand": "Whisper",
    "category": "Personal Care",
    "price": 45.0,
    "tags": [
      "sanitary pads",
      "whisper"
    ]
  },
  {
    "productId": "prod_160_gillette_shaving_foam",
    "title": "Gillette Shaving Foam",
    "pack_size": "196 g",
    "brand": "Gillette",
    "category": "Personal Care",
    "price": 225.0,
    "tags": [
      "shaving foam",
      "gillette"
    ]
  },
  {
    "productId": "prod_161_dettol_handwash",
    "title": "Dettol Handwash",
    "pack_size": "200 ml",
    "brand": "Dettol",
    "category": "Personal Care",
    "price": 75.0,
    "tags": [
      "handwash",
      "hand wash"
    ]
  },
  {
    "productId": "prod_162_johnson_s_baby_powder",
    "title": "Johnson's Baby Powder",
    "pack_size": "200 g",
    "brand": "Johnson's",
    "category": "Baby Care",
    "price": 145.0,
    "tags": [
      "baby powder",
      "johnsons"
    ]
  },
  {
    "productId": "prod_163_pampers_baby_dry_diapers",
    "title": "Pampers Baby Dry Diapers",
    "pack_size": "M, 10 pcs",
    "brand": "Pampers",
    "category": "Baby Care",
    "price": 145.0,
    "tags": [
      "diapers",
      "nappy",
      "pampers"
    ]
  },
  {
    "productId": "prod_164_himalaya_baby_lotion",
    "title": "Himalaya Baby Lotion",
    "pack_size": "200 ml",
    "brand": "Himalaya",
    "category": "Baby Care",
    "price": 160.0,
    "tags": [
      "baby lotion"
    ]
  },
  {
    "productId": "prod_165_cerelac_wheat_apple",
    "title": "Cerelac Wheat Apple",
    "pack_size": "300 g",
    "brand": "Nestle",
    "category": "Baby Care",
    "price": 280.0,
    "tags": [
      "cerelac",
      "baby food"
    ]
  },
  {
    "productId": "prod_166_mamypoko_pants",
    "title": "MamyPoko Pants",
    "pack_size": "M, 9 pcs",
    "brand": "MamyPoko",
    "category": "Baby Care",
    "price": 135.0,
    "tags": [
      "diapers",
      "mamy poko"
    ]
  },
  {
    "productId": "prod_167_pedigree_adult_dog_food",
    "title": "Pedigree Adult Dog Food",
    "pack_size": "1 kg",
    "brand": "Pedigree",
    "category": "Pet Supplies",
    "price": 220.0,
    "tags": [
      "dog food",
      "pedigree"
    ]
  },
  {
    "productId": "prod_168_whiskas_adult_cat_food",
    "title": "Whiskas Adult Cat Food",
    "pack_size": "480 g",
    "brand": "Whiskas",
    "category": "Pet Supplies",
    "price": 190.0,
    "tags": [
      "cat food",
      "whiskas"
    ]
  },
  {
    "productId": "prod_169_haldiram_soan_papdi",
    "title": "Haldiram Soan Papdi",
    "pack_size": "250 g",
    "brand": "Haldiram's",
    "category": "Chocolates & Sweets",
    "price": 95.0,
    "tags": [
      "soan papdi",
      "mithai"
    ]
  },
  {
    "productId": "prod_170_mtr_gulab_jamun_mix",
    "title": "MTR Gulab Jamun Mix",
    "pack_size": "200 g",
    "brand": "MTR",
    "category": "Instant & Frozen",
    "price": 95.0,
    "tags": [
      "gulab jamun mix",
      "dessert mix"
    ]
  },
  {
    "productId": "prod_171_mtr_ready_to_eat_paneer_butter_masala",
    "title": "MTR Ready-to-Eat Paneer Butter Masala",
    "pack_size": "300 g",
    "brand": "MTR",
    "category": "Instant & Frozen",
    "price": 110.0,
    "tags": [
      "ready to eat",
      "paneer butter masala"
    ]
  },
  {
    "productId": "prod_172_gits_dhokla_mix",
    "title": "Gits Dhokla Mix",
    "pack_size": "180 g",
    "brand": "Gits",
    "category": "Instant & Frozen",
    "price": 75.0,
    "tags": [
      "dhokla mix",
      "instant mix"
    ]
  },
  {
    "productId": "prod_173_pillsbury_cake_mix",
    "title": "Pillsbury Cake Mix",
    "pack_size": "1 pack",
    "brand": "Pillsbury",
    "category": "Bakery & Biscuits",
    "price": 120.0,
    "tags": [
      "cake mix",
      "baking mix"
    ]
  },
  {
    "productId": "prod_174_tata_sampann_poha",
    "title": "Tata Sampann Poha",
    "pack_size": "500 g",
    "brand": "Tata Sampann",
    "category": "Atta, Rice & Dal",
    "price": 60.0,
    "tags": [
      "poha",
      "flattened rice"
    ]
  },
  {
    "productId": "prod_175_quaker_oats",
    "title": "Quaker Oats",
    "pack_size": "400 g",
    "brand": "Quaker",
    "category": "Breakfast & Cereals",
    "price": 95.0,
    "tags": [
      "oats",
      "rolled oats"
    ]
  },
  {
    "productId": "prod_176_kellogg_s_corn_flakes",
    "title": "Kellogg's Corn Flakes",
    "pack_size": "250 g",
    "brand": "Kellogg's",
    "category": "Breakfast & Cereals",
    "price": 115.0,
    "tags": [
      "corn flakes",
      "breakfast cereal"
    ]
  },
  {
    "productId": "prod_177_bagrry_s_muesli",
    "title": "Bagrry's Muesli",
    "pack_size": "400 g",
    "brand": "Bagrry's",
    "category": "Breakfast & Cereals",
    "price": 245.0,
    "tags": [
      "muesli",
      "breakfast cereal"
    ]
  },
  {
    "productId": "prod_178_saffola_masala_oats",
    "title": "Saffola Masala Oats",
    "pack_size": "500 g",
    "brand": "Saffola",
    "category": "Breakfast & Cereals",
    "price": 175.0,
    "tags": [
      "masala oats",
      "oats"
    ]
  },
  {
    "productId": "prod_179_peanut_butter_creamy",
    "title": "Peanut Butter Creamy",
    "pack_size": "340 g",
    "brand": "Pintola",
    "category": "Breakfast & Cereals",
    "price": 220.0,
    "tags": [
      "peanut butter",
      "nut butter"
    ]
  },
  {
    "productId": "prod_180_amul_cheese_spread",
    "title": "Amul Cheese Spread",
    "pack_size": "200 g",
    "brand": "Amul",
    "category": "Dairy & Breakfast",
    "price": 85.0,
    "tags": [
      "cheese spread",
      "cheese"
    ]
  },
  {
    "productId": "prod_181_amul_dark_chocolate",
    "title": "Amul Dark Chocolate",
    "pack_size": "150 g",
    "brand": "Amul",
    "category": "Chocolates & Sweets",
    "price": 120.0,
    "tags": [
      "dark chocolate",
      "chocolate"
    ]
  },
  {
    "productId": "prod_182_mother_dairy_mishti_doi",
    "title": "Mother Dairy Mishti Doi",
    "pack_size": "400 g",
    "brand": "Mother Dairy",
    "category": "Dairy & Breakfast",
    "price": 55.0,
    "tags": [
      "mishti doi",
      "sweet curd"
    ]
  },
  {
    "productId": "prod_183_yakult_probiotic_drink",
    "title": "Yakult Probiotic Drink",
    "pack_size": "5 x 65 ml",
    "brand": "Yakult",
    "category": "Dairy & Breakfast",
    "price": 85.0,
    "tags": [
      "yakult",
      "probiotic drink"
    ]
  },
  {
    "productId": "prod_184_epigamia_greek_yogurt",
    "title": "Epigamia Greek Yogurt",
    "pack_size": "90 g",
    "brand": "Epigamia",
    "category": "Dairy & Breakfast",
    "price": 45.0,
    "tags": [
      "greek yogurt",
      "yogurt"
    ]
  },
  {
    "productId": "prod_185_paper_boat_coconut_water",
    "title": "Paper Boat Coconut Water",
    "pack_size": "200 ml",
    "brand": "Paper Boat",
    "category": "Juices",
    "price": 40.0,
    "tags": [
      "coconut water",
      "nariyal pani"
    ]
  },
  {
    "productId": "prod_186_raw_peanuts",
    "title": "Raw Peanuts",
    "pack_size": "500 g",
    "brand": "Farm Fresh",
    "category": "Atta, Rice & Dal",
    "price": 75.0,
    "tags": [
      "peanuts",
      "moongphali",
      "groundnuts"
    ]
  },
  {
    "productId": "prod_187_cashew_nuts",
    "title": "Cashew Nuts",
    "pack_size": "200 g",
    "brand": "Happilo",
    "category": "Dry Fruits & Nuts",
    "price": 220.0,
    "tags": [
      "cashew",
      "kaju"
    ]
  },
  {
    "productId": "prod_188_almonds",
    "title": "Almonds",
    "pack_size": "200 g",
    "brand": "Happilo",
    "category": "Dry Fruits & Nuts",
    "price": 195.0,
    "tags": [
      "almonds",
      "badam"
    ]
  },
  {
    "productId": "prod_189_raisins",
    "title": "Raisins",
    "pack_size": "200 g",
    "brand": "Happilo",
    "category": "Dry Fruits & Nuts",
    "price": 95.0,
    "tags": [
      "raisins",
      "kishmish"
    ]
  },
  {
    "productId": "prod_190_dates",
    "title": "Dates",
    "pack_size": "250 g",
    "brand": "Happilo",
    "category": "Dry Fruits & Nuts",
    "price": 145.0,
    "tags": [
      "dates",
      "khajoor"
    ]
  },
  {
    "productId": "prod_191_chia_seeds",
    "title": "Chia Seeds",
    "pack_size": "200 g",
    "brand": "True Elements",
    "category": "Dry Fruits & Nuts",
    "price": 165.0,
    "tags": [
      "chia seeds"
    ]
  },
  {
    "productId": "prod_192_sunflower_seeds",
    "title": "Sunflower Seeds",
    "pack_size": "200 g",
    "brand": "True Elements",
    "category": "Dry Fruits & Nuts",
    "price": 125.0,
    "tags": [
      "sunflower seeds"
    ]
  },
  {
    "productId": "prod_193_makhana_plain",
    "title": "Makhana Plain",
    "pack_size": "100 g",
    "brand": "Farmley",
    "category": "Dry Fruits & Nuts",
    "price": 110.0,
    "tags": [
      "makhana",
      "fox nuts"
    ]
  },
  {
    "productId": "prod_194_puffed_rice",
    "title": "Puffed Rice",
    "pack_size": "500 g",
    "brand": "Farm Fresh",
    "category": "Snacks",
    "price": 45.0,
    "tags": [
      "puffed rice",
      "murmura"
    ]
  },
  {
    "productId": "prod_195_roasted_chana",
    "title": "Roasted Chana",
    "pack_size": "200 g",
    "brand": "Haldiram's",
    "category": "Snacks",
    "price": 45.0,
    "tags": [
      "roasted chana",
      "bhuna chana"
    ]
  },
  {
    "productId": "prod_196_khakhra_jeera",
    "title": "Khakhra Jeera",
    "pack_size": "200 g",
    "brand": "Haldiram's",
    "category": "Snacks",
    "price": 75.0,
    "tags": [
      "khakhra",
      "jeera khakhra"
    ]
  },
  {
    "productId": "prod_197_instant_poha_cup",
    "title": "Instant Poha Cup",
    "pack_size": "80 g",
    "brand": "MTR",
    "category": "Instant & Frozen",
    "price": 45.0,
    "tags": [
      "instant poha",
      "poha cup"
    ]
  },
  {
    "productId": "prod_198_instant_upma_mix",
    "title": "Instant Upma Mix",
    "pack_size": "200 g",
    "brand": "MTR",
    "category": "Instant & Frozen",
    "price": 75.0,
    "tags": [
      "upma mix",
      "instant upma"
    ]
  },
  {
    "productId": "prod_199_idli_dosa_batter",
    "title": "Idli Dosa Batter",
    "pack_size": "1 kg",
    "brand": "iD Fresh",
    "category": "Instant & Frozen",
    "price": 90.0,
    "tags": [
      "idli batter",
      "dosa batter"
    ]
  },
  {
    "productId": "prod_200_coconut_milk",
    "title": "Coconut Milk",
    "pack_size": "200 ml",
    "brand": "Dabur Hommade",
    "category": "Instant & Frozen",
    "price": 55.0,
    "tags": [
      "coconut milk"
    ]
  },
  {
    "productId": "prod_201_white_vinegar",
    "title": "White Vinegar",
    "pack_size": "500 ml",
    "brand": "Synthetic",
    "category": "Sauces & Spreads",
    "price": 35.0,
    "tags": [
      "vinegar",
      "sirka"
    ]
  },
  {
    "productId": "prod_202_soy_sauce",
    "title": "Soy Sauce",
    "pack_size": "200 ml",
    "brand": "Ching's",
    "category": "Sauces & Spreads",
    "price": 55.0,
    "tags": [
      "soy sauce",
      "soya sauce"
    ]
  },
  {
    "productId": "prod_203_green_chilli_sauce",
    "title": "Green Chilli Sauce",
    "pack_size": "200 g",
    "brand": "Ching's",
    "category": "Sauces & Spreads",
    "price": 55.0,
    "tags": [
      "chilli sauce"
    ]
  },
  {
    "productId": "prod_204_pasta_penne",
    "title": "Pasta Penne",
    "pack_size": "500 g",
    "brand": "Del Monte",
    "category": "Instant & Frozen",
    "price": 95.0,
    "tags": [
      "pasta",
      "penne"
    ]
  },
  {
    "productId": "prod_205_macaroni_pasta",
    "title": "Macaroni Pasta",
    "pack_size": "500 g",
    "brand": "Bambino",
    "category": "Instant & Frozen",
    "price": 65.0,
    "tags": [
      "macaroni",
      "pasta"
    ]
  },
  {
    "productId": "prod_206_vermicelli_sevai",
    "title": "Vermicelli Sevai",
    "pack_size": "400 g",
    "brand": "Bambino",
    "category": "Atta, Rice & Dal",
    "price": 55.0,
    "tags": [
      "vermicelli",
      "sevai",
      "semiya"
    ]
  },
  {
    "productId": "prod_207_pasta_sauce",
    "title": "Pasta Sauce",
    "pack_size": "400 g",
    "brand": "Del Monte",
    "category": "Sauces & Spreads",
    "price": 115.0,
    "tags": [
      "pasta sauce"
    ]
  },
  {
    "productId": "prod_208_peanut_chikki",
    "title": "Peanut Chikki",
    "pack_size": "200 g",
    "brand": "Rajgira",
    "category": "Snacks",
    "price": 55.0,
    "tags": [
      "chikki",
      "peanut brittle"
    ]
  },
  {
    "productId": "prod_209_instant_coffee_sachets",
    "title": "Instant Coffee Sachets",
    "pack_size": "10 sachets",
    "brand": "Nescafe",
    "category": "Tea, Coffee & More",
    "price": 75.0,
    "tags": [
      "coffee sachets",
      "instant coffee"
    ]
  },
  {
    "productId": "prod_210_green_tea_bags",
    "title": "Green Tea Bags",
    "pack_size": "25 bags",
    "brand": "Tetley",
    "category": "Tea, Coffee & More",
    "price": 145.0,
    "tags": [
      "green tea",
      "tea bags"
    ]
  },
  {
    "productId": "prod_211_tata_agni_tea",
    "title": "Tata Agni Tea",
    "pack_size": "500 g",
    "brand": "Tata",
    "category": "Tea, Coffee & More",
    "price": 190.0,
    "tags": [
      "tata agni",
      "tea",
      "chai"
    ]
  },
  {
    "productId": "prod_212_amul_kool_elaichi",
    "title": "Amul Kool Elaichi",
    "pack_size": "180 ml",
    "brand": "Amul",
    "category": "Dairy & Breakfast",
    "price": 25.0,
    "tags": [
      "flavoured milk",
      "elaichi milk"
    ]
  },
  {
    "productId": "prod_213_chocolate_milkshake",
    "title": "Chocolate Milkshake",
    "pack_size": "180 ml",
    "brand": "Cavin's",
    "category": "Dairy & Breakfast",
    "price": 35.0,
    "tags": [
      "milkshake",
      "chocolate milk"
    ]
  },
  {
    "productId": "prod_214_paneer_tikka_masala_mix",
    "title": "Paneer Tikka Masala Mix",
    "pack_size": "100 g",
    "brand": "MDH",
    "category": "Oils & Masala",
    "price": 65.0,
    "tags": [
      "paneer tikka masala",
      "spice mix"
    ]
  },
  {
    "productId": "prod_215_pav_bhaji_bread",
    "title": "Pav Bhaji Bread",
    "pack_size": "6 pcs",
    "brand": "Modern",
    "category": "Bakery & Biscuits",
    "price": 40.0,
    "tags": [
      "pav",
      "bread rolls"
    ]
  },
  {
    "productId": "prod_216_burger_buns",
    "title": "Burger Buns",
    "pack_size": "4 pcs",
    "brand": "Harvest Gold",
    "category": "Bakery & Biscuits",
    "price": 35.0,
    "tags": [
      "burger buns",
      "buns"
    ]
  },
  {
    "productId": "prod_217_pizza_base",
    "title": "Pizza Base",
    "pack_size": "2 pcs",
    "brand": "Modern",
    "category": "Bakery & Biscuits",
    "price": 45.0,
    "tags": [
      "pizza base"
    ]
  },
  {
    "productId": "prod_218_tortilla_wraps",
    "title": "Tortilla Wraps",
    "pack_size": "6 pcs",
    "brand": "Sumeru",
    "category": "Bakery & Biscuits",
    "price": 95.0,
    "tags": [
      "wraps",
      "tortilla"
    ]
  },
  {
    "productId": "prod_219_frozen_sweet_corn",
    "title": "Frozen Sweet Corn",
    "pack_size": "500 g",
    "brand": "Sumeru",
    "category": "Instant & Frozen",
    "price": 85.0,
    "tags": [
      "frozen corn",
      "sweet corn"
    ]
  },
  {
    "productId": "prod_220_frozen_paratha",
    "title": "Frozen Paratha",
    "pack_size": "5 pcs",
    "brand": "Prasuma",
    "category": "Instant & Frozen",
    "price": 110.0,
    "tags": [
      "frozen paratha",
      "paratha"
    ]
  },
  {
    "productId": "prod_221_frozen_momos",
    "title": "Frozen Momos",
    "pack_size": "250 g",
    "brand": "Prasuma",
    "category": "Instant & Frozen",
    "price": 150.0,
    "tags": [
      "momos",
      "frozen momos"
    ]
  },
  {
    "productId": "prod_222_ice_cream_vanilla",
    "title": "Ice Cream Vanilla",
    "pack_size": "700 ml",
    "brand": "Amul",
    "category": "Frozen Desserts",
    "price": 150.0,
    "tags": [
      "ice cream",
      "vanilla"
    ]
  },
  {
    "productId": "prod_223_ice_cream_chocolate",
    "title": "Ice Cream Chocolate",
    "pack_size": "700 ml",
    "brand": "Amul",
    "category": "Frozen Desserts",
    "price": 165.0,
    "tags": [
      "chocolate ice cream"
    ]
  },
  {
    "productId": "prod_224_kulfi_malai",
    "title": "Kulfi Malai",
    "pack_size": "4 pcs",
    "brand": "Mother Dairy",
    "category": "Frozen Desserts",
    "price": 100.0,
    "tags": [
      "kulfi",
      "malai kulfi"
    ]
  },
  {
    "productId": "prod_225_laundry_soap_bar",
    "title": "Laundry Soap Bar",
    "pack_size": "250 g",
    "brand": "Rin",
    "category": "Household Essentials",
    "price": 25.0,
    "tags": [
      "laundry soap",
      "washing bar"
    ]
  },
  {
    "productId": "prod_226_floor_wiper",
    "title": "Floor Wiper",
    "pack_size": "1 pc",
    "brand": "Gala",
    "category": "Household Essentials",
    "price": 125.0,
    "tags": [
      "wiper",
      "floor wiper"
    ]
  },
  {
    "productId": "prod_227_kitchen_tissue_roll",
    "title": "Kitchen Tissue Roll",
    "pack_size": "2 rolls",
    "brand": "Origami",
    "category": "Household Essentials",
    "price": 85.0,
    "tags": [
      "tissue roll",
      "kitchen tissue"
    ]
  },
  {
    "productId": "prod_228_aluminium_foil",
    "title": "Aluminium Foil",
    "pack_size": "9 m",
    "brand": "Freshwrapp",
    "category": "Household Essentials",
    "price": 75.0,
    "tags": [
      "aluminium foil",
      "foil"
    ]
  },
  {
    "productId": "prod_229_cling_film",
    "title": "Cling Film",
    "pack_size": "20 m",
    "brand": "Freshwrapp",
    "category": "Household Essentials",
    "price": 95.0,
    "tags": [
      "cling film",
      "food wrap"
    ]
  },
  {
    "productId": "prod_230_paper_napkins",
    "title": "Paper Napkins",
    "pack_size": "100 pcs",
    "brand": "Origami",
    "category": "Household Essentials",
    "price": 45.0,
    "tags": [
      "napkins",
      "paper napkins"
    ]
  },
  {
    "productId": "prod_231_hand_sanitizer",
    "title": "Hand Sanitizer",
    "pack_size": "100 ml",
    "brand": "Dettol",
    "category": "Personal Care",
    "price": 55.0,
    "tags": [
      "sanitizer",
      "hand sanitizer"
    ]
  },
  {
    "productId": "prod_232_face_wash_neem",
    "title": "Face Wash Neem",
    "pack_size": "100 g",
    "brand": "Himalaya",
    "category": "Personal Care",
    "price": 115.0,
    "tags": [
      "face wash",
      "neem face wash"
    ]
  },
  {
    "productId": "prod_233_sunscreen_spf_50",
    "title": "Sunscreen SPF 50",
    "pack_size": "50 g",
    "brand": "Lakme",
    "category": "Personal Care",
    "price": 299.0,
    "tags": [
      "sunscreen",
      "sunblock"
    ]
  },
  {
    "productId": "prod_234_lip_balm",
    "title": "Lip Balm",
    "pack_size": "10 g",
    "brand": "Nivea",
    "category": "Personal Care",
    "price": 125.0,
    "tags": [
      "lip balm"
    ]
  },
  {
    "productId": "prod_235_cotton_ear_buds",
    "title": "Cotton Ear Buds",
    "pack_size": "100 pcs",
    "brand": " buds",
    "category": "Personal Care",
    "price": 35.0,
    "tags": [
      "ear buds",
      "cotton buds"
    ]
  },
  {
    "productId": "prod_236_shaving_razor",
    "title": "Shaving Razor",
    "pack_size": "1 pc",
    "brand": "Gillette",
    "category": "Personal Care",
    "price": 75.0,
    "tags": [
      "razor",
      "shaving"
    ]
  },
  {
    "productId": "prod_237_room_freshener",
    "title": "Room Freshener",
    "pack_size": "220 ml",
    "brand": "Godrej aer",
    "category": "Household Essentials",
    "price": 120.0,
    "tags": [
      "room freshener",
      "air freshener"
    ]
  },
  {
    "productId": "prod_238_mosquito_coil",
    "title": "Mosquito Coil",
    "pack_size": "10 coils",
    "brand": "Good Knight",
    "category": "Household Essentials",
    "price": 35.0,
    "tags": [
      "mosquito coil"
    ]
  },
  {
    "productId": "prod_239_matchbox",
    "title": "Matchbox",
    "pack_size": "10 boxes",
    "brand": "Ship",
    "category": "Household Essentials",
    "price": 20.0,
    "tags": [
      "matchbox",
      "matches"
    ]
  },
  {
    "productId": "prod_240_led_bulb_9w",
    "title": "LED Bulb 9W",
    "pack_size": "1 pc",
    "brand": "Philips",
    "category": "Household Essentials",
    "price": 90.0,
    "tags": [
      "led bulb",
      "light bulb"
    ]
  },
  {
    "productId": "prod_241_basmati_rice_mini_pack",
    "title": "Basmati Rice Mini Pack",
    "pack_size": "500 g",
    "brand": "India Gate",
    "category": "Atta, Rice & Dal",
    "price": 75.0,
    "tags": [
      "basmati rice",
      "chawal"
    ]
  },
  {
    "productId": "prod_242_brown_sugar",
    "title": "Brown Sugar",
    "pack_size": "500 g",
    "brand": "Madhur",
    "category": "Atta, Rice & Dal",
    "price": 65.0,
    "tags": [
      "brown sugar"
    ]
  },
  {
    "productId": "prod_243_jaggery_powder",
    "title": "Jaggery Powder",
    "pack_size": "500 g",
    "brand": "Organic Tattva",
    "category": "Atta, Rice & Dal",
    "price": 85.0,
    "tags": [
      "jaggery",
      "gur",
      "gud"
    ]
  },
  {
    "productId": "prod_244_rock_salt",
    "title": "Rock Salt",
    "pack_size": "1 kg",
    "brand": "Tata",
    "category": "Atta, Rice & Dal",
    "price": 35.0,
    "tags": [
      "rock salt",
      "sendha namak"
    ]
  },
  {
    "productId": "prod_245_black_chana",
    "title": "Black Chana",
    "pack_size": "500 g",
    "brand": "Tata Sampann",
    "category": "Atta, Rice & Dal",
    "price": 65.0,
    "tags": [
      "black chana",
      "kala chana"
    ]
  },
  {
    "productId": "prod_246_green_moong_whole",
    "title": "Green Moong Whole",
    "pack_size": "500 g",
    "brand": "Tata Sampann",
    "category": "Atta, Rice & Dal",
    "price": 70.0,
    "tags": [
      "green moong",
      "sabut moong"
    ]
  },
  {
    "productId": "prod_247_soya_chunks",
    "title": "Soya Chunks",
    "pack_size": "200 g",
    "brand": "Nutrela",
    "category": "Atta, Rice & Dal",
    "price": 45.0,
    "tags": [
      "soya chunks",
      "soy nuggets"
    ]
  },
  {
    "productId": "prod_248_sattu_flour",
    "title": "Sattu Flour",
    "pack_size": "500 g",
    "brand": "Local",
    "category": "Atta, Rice & Dal",
    "price": 55.0,
    "tags": [
      "sattu",
      "roasted gram flour"
    ]
  },
  {
    "productId": "prod_249_jowar_flour",
    "title": "Jowar Flour",
    "pack_size": "500 g",
    "brand": "Aashirvaad",
    "category": "Atta, Rice & Dal",
    "price": 75.0,
    "tags": [
      "jowar flour",
      "sorghum flour"
    ]
  },
  {
    "productId": "prod_250_bajra_flour",
    "title": "Bajra Flour",
    "pack_size": "500 g",
    "brand": "Aashirvaad",
    "category": "Atta, Rice & Dal",
    "price": 55.0,
    "tags": [
      "bajra flour",
      "pearl millet flour"
    ]
  },
  {
    "productId": "prod_251_ragi_flour",
    "title": "Ragi Flour",
    "pack_size": "500 g",
    "brand": "Tata Sampann",
    "category": "Atta, Rice & Dal",
    "price": 75.0,
    "tags": [
      "ragi flour",
      "nachni"
    ]
  },
  {
    "productId": "prod_252_amul_taaza_milk",
    "title": "Amul Taaza Milk",
    "pack_size": "1 L",
    "brand": "Amul",
    "category": "Dairy & Breakfast",
    "price": 54.0,
    "tags": [
      "milk",
      "doodh",
      "amul taaza"
    ]
  },
  {
    "productId": "prod_253_amul_butter",
    "title": "Amul Butter",
    "pack_size": "500 g",
    "brand": "Amul",
    "category": "Dairy & Breakfast",
    "price": 275.0,
    "tags": [
      "butter",
      "makhan"
    ]
  },
  {
    "productId": "prod_254_amul_cheese_cubes",
    "title": "Amul Cheese Cubes",
    "pack_size": "200 g",
    "brand": "Amul",
    "category": "Dairy & Breakfast",
    "price": 125.0,
    "tags": [
      "cheese cubes"
    ]
  },
  {
    "productId": "prod_255_mother_dairy_full_cream_milk",
    "title": "Mother Dairy Full Cream Milk",
    "pack_size": "1 L",
    "brand": "Mother Dairy",
    "category": "Dairy & Breakfast",
    "price": 68.0,
    "tags": [
      "full cream milk",
      "doodh"
    ]
  },
  {
    "productId": "prod_256_farm_fresh_coconut",
    "title": "Farm Fresh Coconut",
    "pack_size": "1 pc",
    "brand": "Farm Fresh",
    "category": "Vegetables & Fruits",
    "price": 35.0,
    "tags": [
      "coconut",
      "nariyal"
    ]
  },
  {
    "productId": "prod_257_raw_mango",
    "title": "Raw Mango",
    "pack_size": "500 g",
    "brand": "Farm Fresh",
    "category": "Fruits & Vegetables",
    "price": 45.0,
    "tags": [
      "raw mango",
      "kachha aam"
    ]
  },
  {
    "productId": "prod_258_green_apple",
    "title": "Green Apple",
    "pack_size": "4 pcs",
    "brand": "Farm Fresh",
    "category": "Fruits & Vegetables",
    "price": 160.0,
    "tags": [
      "green apple",
      "apple"
    ]
  },
  {
    "productId": "prod_259_strawberry",
    "title": "Strawberry",
    "pack_size": "200 g",
    "brand": "Farm Fresh",
    "category": "Fruits & Vegetables",
    "price": 110.0,
    "tags": [
      "strawberry"
    ]
  },
  {
    "productId": "prod_260_kiwi",
    "title": "Kiwi",
    "pack_size": "3 pcs",
    "brand": "Farm Fresh",
    "category": "Fruits & Vegetables",
    "price": 130.0,
    "tags": [
      "kiwi fruit"
    ]
  }
] as const;

interface SeedProduct {
  productId: string;
  baseProductId: string;
  title: string;
  pack_size: string;
  brand: string;
  category: string;
  price: number;
  tags: readonly string[];
}

interface VariantSpec {
  suffix: string;
  label: string;
  packSize: string;
  priceFactor: number;
}

function getVariantSpecs(item: { pack_size: string }): VariantSpec[] {
  const size = item.pack_size.toLowerCase();

  if (size.includes('kg')) {
    return [
      { suffix: '500g', label: '500 g Pack', packSize: '500 g', priceFactor: 0.55 },
      { suffix: '2kg', label: '2 kg Saver Pack', packSize: '2 kg', priceFactor: 1.9 },
      { suffix: 'family_5kg', label: '5 kg Family Pack', packSize: '5 kg', priceFactor: 4.5 }
    ];
  }
  if (size.includes('ml') || size.endsWith(' l')) {
    return [
      { suffix: '1l', label: '1 L Pack', packSize: '1 L', priceFactor: 1.85 },
      { suffix: '250ml', label: '250 ml Mini Pack', packSize: '250 ml', priceFactor: 0.55 },
      { suffix: 'pack2', label: 'Pack of 2', packSize: `2 x ${item.pack_size}`, priceFactor: 1.9 }
    ];
  }
  return [
    { suffix: 'small', label: 'Mini Pack', packSize: 'Mini Pack', priceFactor: 0.6 },
    { suffix: 'pack2', label: 'Pack of 2', packSize: `2 x ${item.pack_size}`, priceFactor: 1.9 },
    { suffix: 'family', label: 'Family Saver Pack', packSize: `3 x ${item.pack_size}`, priceFactor: 2.75 }
  ];
}

function buildExpandedCatalog(): SeedProduct[] {
  const expanded: SeedProduct[] = SEED_CATALOG.map(base => ({
    ...base,
    baseProductId: base.productId
  }));

  for (const base of SEED_CATALOG) {
    const specs = getVariantSpecs(base);
    for (const spec of specs) {
      const scaledPrice = Math.max(10, Math.round(base.price * spec.priceFactor));
      expanded.push({
        productId: `${base.productId}_${spec.suffix}`,
        baseProductId: base.productId,
        title: `${base.title} (${spec.label})`,
        pack_size: spec.packSize,
        brand: base.brand,
        category: base.category,
        price: scaledPrice,
        tags: Array.from(new Set([...base.tags, spec.packSize.toLowerCase(), spec.label.toLowerCase()]))
      });
    }
  }

  return expanded;
}

const DEFAULT_SAFE_AI_COUNT = 800;

async function fastSeedDirect(itemsToSeed: SeedProduct[]): Promise<void> {
  logger.info(
    { seedingCount: itemsToSeed.length },
    '⚡ Fast Seed Mode: Computing base BGE-M3 vectors & bulk-upserting MongoDB + Typesense...'
  );

  await connectMongo();
  await ensureTypesenseCollection();
  const db = getDb();

  // Compute BGE-M3 embedding once per unique base product (reused across its pack-size variants)
  const baseVectorCache = new Map<string, number[]>();
  const uniqueBases = Array.from(
    new Map(itemsToSeed.map(item => [item.baseProductId, item])).values()
  );

  const EMBED_CONCURRENCY = 4;
  for (let i = 0; i < uniqueBases.length; i += EMBED_CONCURRENCY) {
    const chunk = uniqueBases.slice(i, i + EMBED_CONCURRENCY);
    await Promise.all(
      chunk.map(async base => {
        const embedText = buildProductEmbedText({
          title: base.title,
          brand: base.brand,
          category: base.category,
          flat_search_tokens: [...base.tags]
        });
        const vector = await generateEmbedding(embedText);
        baseVectorCache.set(base.baseProductId, vector);
      })
    );

    if ((i + EMBED_CONCURRENCY) % 40 === 0 || i + EMBED_CONCURRENCY >= uniqueBases.length) {
      logger.info(
        { embeddedBases: Math.min(i + EMBED_CONCURRENCY, uniqueBases.length), totalBases: uniqueBases.length },
        'Generated BGE-M3 embeddings for base catalog items'
      );
    }
  }

  // Bulk write to MongoDB + Typesense in safe chunks
  const CHUNK_SIZE = 100;
  for (let i = 0; i < itemsToSeed.length; i += CHUNK_SIZE) {
    const chunk = itemsToSeed.slice(i, i + CHUNK_SIZE);
    const now = new Date();

    const mongoOps = chunk.map(item => {
      const tokens = Array.from(new Set(item.tags.map(t => t.trim().toLowerCase()).filter(Boolean)));
      const vector = baseVectorCache.get(item.baseProductId) || [];
      return {
        updateOne: {
          filter: { productId: item.productId },
          update: {
            $set: {
              productId: item.productId,
              title: item.title,
              pack_size: item.pack_size,
              brand: item.brand || 'Generic',
              category: item.category,
              aisle: item.category,
              price: Number(item.price),
              admin_tags: tokens,
              flat_search_tokens: tokens,
              available_store_ids: ALL_STORE_IDS,
              embedding: vector,
              status: 'indexed',
              indexedAt: now,
              updatedAt: now
            },
            $setOnInsert: { createdAt: now }
          },
          upsert: true
        }
      };
    });

    await db.collection('products').bulkWrite(mongoOps, { ordered: false });

    const typesenseDocs = chunk.map(item => {
      const tokens = Array.from(new Set(item.tags.map(t => t.trim().toLowerCase()).filter(Boolean)));
      return {
        id: item.productId,
        title: item.title,
        brand: item.brand || 'Generic',
        category: item.category,
        aisle: item.category,
        tags: tokens,
        flat_search_tokens: tokens,
        available_store_ids: ALL_STORE_IDS,
        price: Number(item.price),
        in_stock: true,
        embedding: baseVectorCache.get(item.baseProductId) || []
      };
    });

    await typesenseClient
      .collections(ALIAS_PRODUCTS)
      .documents()
      .import(typesenseDocs, { action: 'upsert' });

    logger.info(
      { indexed: Math.min(i + CHUNK_SIZE, itemsToSeed.length), total: itemsToSeed.length },
      'Bulk indexed batch into MongoDB & Typesense ✅'
    );
  }

  await closeMongo();
}

async function seedProducts(): Promise<void> {
  const fullCatalog = buildExpandedCatalog();
  const useMax = process.argv.includes('--max');
  const useFast = process.argv.includes('--fast');
  const countArg = process.argv.find(arg => arg.startsWith('--count='));
  const parsedCount = countArg ? parseInt(countArg.split('=')[1], 10) : NaN;

  const targetCount = useMax
    ? fullCatalog.length
    : !Number.isNaN(parsedCount) && parsedCount > 0
    ? parsedCount
    : Math.min(DEFAULT_SAFE_AI_COUNT, fullCatalog.length);

  const itemsToSeed = fullCatalog.slice(0, Math.min(targetCount, fullCatalog.length));

  if (useFast) {
    await fastSeedDirect(itemsToSeed);
    logger.info({ count: itemsToSeed.length }, '🎉 Fast seed complete! All products are ready for search.');
    return;
  }

  logger.info(
    {
      baseCatalog: SEED_CATALOG.length,
      totalGenerated: fullCatalog.length,
      seedingCount: itemsToSeed.length
    },
    'Seeding BlinkMe catalog via Kafka ingestion pipeline...'
  );

  await connectMongo();
  const producer = await getKafkaProducer();

  const BATCH_SIZE = 25;
  try {
    for (let i = 0; i < itemsToSeed.length; i += BATCH_SIZE) {
      const batch = itemsToSeed.slice(i, i + BATCH_SIZE);
      await producer.send({
        topic: TOPICS.INGEST,
        messages: batch.map(item => ({
          key: item.productId,
          value: JSON.stringify({
            eventId: `seed_${item.productId}`,
            ...item,
            assigned_store_ids: ALL_STORE_IDS
          })
        }))
      });

      logger.info(
        { published: Math.min(i + BATCH_SIZE, itemsToSeed.length), total: itemsToSeed.length },
        'Published product batch to Kafka ingest queue'
      );

      await new Promise(resolve => setTimeout(resolve, 120));
    }

    logger.info(
      { count: itemsToSeed.length },
      'Seed events published! Kafka workers are enriching embeddings & indexing Typesense.'
    );
  } finally {
    await producer.disconnect().catch(() => {});
    await closeMongo();
  }
}

seedProducts()
  .then(() => process.exit(0))
  .catch((error) => {
    logger.error({ err: error }, 'Product seeding failed');
    process.exit(1);
  });
