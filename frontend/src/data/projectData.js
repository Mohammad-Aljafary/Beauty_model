export const SCENES = [
  'top',
  'skin',
  'ingredients',
  'problem',
  'solution',
  'how',
  'products',
  'assistant',
  'start',
];
export const SKINS = [
  [
    'Combination',
    '#C99F9A',
    'Oilier through the forehead, nose and chin, drier or normal on the cheeks. Different zones ask for different care.',
  ],
  [
    'Dry',
    '#DDBFA9',
    'Often feels tight and looks dull or flaky. It tends to look for richer, softer textures.',
  ],
  [
    'Normal',
    '#B9A39A',
    'Balanced and rarely bothered by shine or tightness. The goal is keeping it that way.',
  ],
  [
    'Oily',
    '#927477',
    'Shine appears across the face, especially by midday. Lighter textures are often preferred.',
  ],
  [
    'Sensitive',
    '#E3C3C0',
    'Reacts easily to new products or weather. Short, simple ingredient lists matter to many people.',
  ],
];
export const INGREDIENTS = [
  ['Hyaluronic acid', 4, 6, '7s'],
  ['Glycerin', 40, 12, '9s'],
  ['Niacinamide', 70, 4, '8s'],
  ['Fragrance', 18, 38, '10s'],
  ['Ceramides', 58, 34, '7s'],
  ['Aloe vera', 8, 68, '9s'],
  ['Alcohol denat.', 44, 60, '8s'],
  ['Squalane', 74, 72, '11s'],
  ['Salicylic acid', 30, 84, '8s'],
];
export const PILE = [
  ['Cleanser', 'Dry · $18', '8%', '0', -5],
  ['Serum', 'Oily · $42', '30%', '60px', 4],
  ['Moisturizer', 'Combination · $35', '52%', '10px', -3],
  ['Sunscreen', 'Sensitive · $27', '18%', '170px', 6],
  ['Toner', 'Normal · $22', '62%', '180px', -6],
];
export const FACTORS = [
  'Skin type',
  'Product category',
  'Price and budget',
  'Ingredients',
  'Personal preferences',
];
export const FEATURES = [
  ['Skin type selection', 'Choose from five supported skin types.'],
  ['Product category', 'Explore the category you’re interested in.'],
  ['Budget', 'Set your maximum spending limit.'],
  ['Ingredient preferences', 'Name ingredients to include or exclude.'],
  ['Personalized recommendations', 'Compare products ranked by how well they fit your selections.'],
];
export const STEPS = [
  [
    'User preferences',
    'You provide your skin type, product category, maximum budget and ingredient preferences.',
    ['Combination skin', 'Serum', 'Up to $40', 'Avoid: fragrance'],
  ],
  [
    'Product filtering',
    'Products outside your category, over budget, or containing ingredients you avoid are filtered out.',
    ['Serum A', 'Serum B ($58)', 'Serum C (fragrance)', 'Serum D'],
  ],
  ['Machine learning analysis', 'Two complementary approaches look at each remaining product.', []],
  [
    'Scoring and ranking',
    'The scores are combined and the remaining products are ranked by compatibility.',
    ['1  Serum D', '2  Serum A'],
  ],
  [
    'Product recommendations',
    'You receive an organized list of recommended products with their details.',
    ['Serum D', 'Serum A'],
  ],
];
export const PRODUCTS = [
  [
    'Dew Drop Serum',
    'Sample Brand A',
    'Serum',
    '$32',
    'Glycerin, Niacinamide, Aloe vera',
    '#C99F9A',
    86,
  ],
  [
    'Quiet Barrier Cream',
    'Sample Brand B',
    'Moisturizer',
    '$28',
    'Ceramides, Squalane, Glycerin',
    '#927477',
    78,
  ],
  [
    'Soft Cloud Cleanser',
    'Sample Brand C',
    'Cleanser',
    '$19',
    'Aloe vera, Glycerin',
    '#DDBFA9',
    71,
  ],
];
export const QUESTIONS = [
  'Why was this product recommended?',
  'What ingredients does this product contain?',
  'How does this product match my preferences?',
];
