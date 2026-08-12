// db/seed.js
// Adds sample products the first time the server runs, so your shop
// pages aren't empty. Safe to run every time - it only inserts if the
// products table is empty. Delete/replace these later with your real
// products (see README.md for how).

const db = require('./init');

function seed() {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM products').get();
  if (count > 0) return; // already seeded

  const placeholder = (label, bg, fg) =>
    `https://placehold.co/800x1000/${bg}/${fg}?font=poppins&text=${encodeURIComponent(label)}`;

  const products = [
    {
      name: 'Chrome Butterfly Crop Top',
      price: 1450,
      theme: 'Y2K',
      tag: 'New',
      description:
        'A cropped tee with a metallic butterfly graphic. Low-rise friendly, made for layering necklaces and low jeans.',
      sizes: ['S', 'M', 'L'],
      images: [placeholder('Chrome Butterfly Top', 'c9c9ff', '15151a'), placeholder('Back View', '8fdcff', '15151a')],
      stock: 12,
      featured: 1
    },
    {
      name: 'Holo Cargo Pants',
      price: 2600,
      theme: 'Y2K',
      tag: '',
      description: 'Low-rise cargo pants with a subtle holographic sheen and utility pockets.',
      sizes: ['XS', 'S', 'M', 'L'],
      images: [placeholder('Holo Cargo Pants', 'ff8ed3', '15151a')],
      stock: 8,
      featured: 0
    },
    {
      name: 'Y2K Mini Bag',
      price: 990,
      theme: 'Y2K',
      tag: '',
      description: 'A tiny chrome shoulder bag, just big enough for the essentials.',
      sizes: ['One Size'],
      images: [placeholder('Y2K Mini Bag', 'aeb4bf', '15151a')],
      stock: 20,
      featured: 0
    },
    {
      name: 'Noir Corset Top',
      price: 1850,
      theme: 'Femme Fatale',
      tag: 'New',
      description: 'Structured corset top with boning detail. Pairs sharp with tailored trousers.',
      sizes: ['S', 'M', 'L'],
      images: [placeholder('Noir Corset Top', 'f2d7d4', '1a1512'), placeholder('Detail', 'f7ede4', '1a1512')],
      stock: 10,
      featured: 1
    },
    {
      name: 'Tailored Trousers',
      price: 2450,
      theme: 'Femme Fatale',
      tag: '',
      description: 'Sharp, high-waisted trousers with a clean straight leg.',
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      images: [placeholder('Tailored Trousers', 'f7ede4', '1a1512')],
      stock: 15,
      featured: 0
    },
    {
      name: 'Red Kiss Clutch',
      price: 1200,
      theme: 'Femme Fatale',
      tag: '',
      description: 'A compact clutch with a bold red lip clasp detail.',
      sizes: ['One Size'],
      images: [placeholder('Red Kiss Clutch', 'f2d7d4', 'a8264a')],
      stock: 9,
      featured: 0
    },
    {
      name: 'Pastel Petal Dress',
      price: 2900,
      theme: 'Whimsical',
      tag: 'New',
      description: 'A flowy dress in soft pastel tones with a floral print, perfect for daydreaming.',
      sizes: ['XS', 'S', 'M', 'L'],
      images: [placeholder('Pastel Petal Dress', 'fbd9e3', '5b4b6b'), placeholder('Full Length', 'e9ddf7', '5b4b6b')],
      stock: 7,
      featured: 1
    },
    {
      name: 'Butterfly Hair Clips (Set of 4)',
      price: 450,
      theme: 'Whimsical',
      tag: '',
      description: 'Four pastel butterfly clips to scatter through your hair.',
      sizes: ['One Size'],
      images: [placeholder('Butterfly Clips', 'd3f1e5', '5b4b6b')],
      stock: 30,
      featured: 0
    },
    {
      name: 'Dreamy Puff Sleeve Blouse',
      price: 1650,
      theme: 'Whimsical',
      tag: '',
      description: 'A soft blouse with oversized puff sleeves and a delicate lace collar.',
      sizes: ['S', 'M', 'L'],
      images: [placeholder('Puff Sleeve Blouse', 'e9ddf7', '5b4b6b')],
      stock: 11,
      featured: 0
    }
  ];

  const insert = db.prepare(`
    INSERT INTO products (name, price, theme, tag, description, sizes, images, stock, featured)
    VALUES (@name, @price, @theme, @tag, @description, @sizes, @images, @stock, @featured)
  `);

  const insertMany = db.transaction((items) => {
    for (const p of items) {
      insert.run({
        ...p,
        sizes: JSON.stringify(p.sizes),
        images: JSON.stringify(p.images)
      });
    }
  });

  insertMany(products);
  console.log(`Seeded ${products.length} sample products.`);
}

module.exports = seed;
