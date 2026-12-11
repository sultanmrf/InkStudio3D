export const TATTOO_CATEGORIES = [
  { id: 'minimal', label: 'مینیمال' },
  { id: 'floral', label: 'گل و گیاه' },
  { id: 'geometric', label: 'هندسی' },
  { id: 'nature', label: 'طبیعت' },
];

export const TATTOOS = [
  {
    id: 'minimal-sun',
    name: 'خورشید مینیمال',
    category: 'minimal',
    image: '/tattoos/designs/minimal-sun.png',
    thumbnail: '/tattoos/thumbnails/minimal-sun.png',
  },
  {
    id: 'infinity',
    name: 'بیانهایت',
    category: 'minimal',
    image: '/tattoos/designs/infinity.png',
    thumbnail: '/tattoos/thumbnails/infinity.png',
  },
  {
    id: 'lotus',
    name: 'نیلوفر',
    category: 'floral',
    image: '/tattoos/designs/lotus.png',
    thumbnail: '/tattoos/thumbnails/lotus.png',
  },
  {
    id: 'rose',
    name: 'گل رز',
    category: 'floral',
    image: '/tattoos/designs/rose.png',
    thumbnail: '/tattoos/thumbnails/rose.png',
  },
  {
    id: 'geometric-triangle',
    name: 'مثلث هندسی',
    category: 'geometric',
    image: '/tattoos/designs/geometric-triangle.png',
    thumbnail: '/tattoos/thumbnails/geometric-triangle.png',
  },
  {
    id: 'moon-stars',
    name: 'ماه و ستارگان',
    category: 'geometric',
    image: '/tattoos/designs/moon-stars.png',
    thumbnail: '/tattoos/thumbnails/moon-stars.png',
  },
  {
    id: 'mountain',
    name: 'کوهستان',
    category: 'nature',
    image: '/tattoos/designs/mountain.png',
    thumbnail: '/tattoos/thumbnails/mountain.png',
  },
  {
    id: 'feather',
    name: 'پر',
    category: 'nature',
    image: '/tattoos/designs/feather.png',
    thumbnail: '/tattoos/thumbnails/feather.png',
  },
];

export function getTattooDesign(id) {
  return TATTOOS.find((design) => design.id === id) || null;
}

export function getTattooCategoryLabel(categoryId) {
  return TATTOO_CATEGORIES.find((category) => category.id === categoryId)?.label || categoryId;
}
