// Portadas de familia: la caja «La Torre» cerrada de cada estancia (fotos generadas con ChatGPT por decisión de
// Simón, 2026-12-06; logo real superpuesto). Registradas en src/data/product-images.json (familia-<id>).
export const families = [
  { id: "kitchen", label: "Cocina", image: "/products/caja/familia-kitchen-1600.webp", images: ["/products/caja/familia-kitchen-1600.webp"], intro: "Utensilios y accesorios para cocinar desde el primer día.", tagline: "Cocina lista. Sin dar mil vueltas." },
  { id: "bathroom", label: "Baño", image: "/products/caja/familia-bathroom-1600.webp", images: ["/products/caja/familia-bathroom-1600.webp"], intro: "Lo práctico para tener el baño equipado y ordenado.", tagline: "Baño a punto en un clic." },
  { id: "cleaning", label: "Limpieza", image: "/products/caja/familia-cleaning-1600.webp", images: ["/products/caja/familia-cleaning-1600.webp"], intro: "Los básicos para limpiar suelos, superficies y cocina.", tagline: "Todo para limpiar. Nada que no uses." },
  { id: "stationery", label: "Estudio", image: "/products/caja/familia-stationery-1600.webp", images: ["/products/caja/familia-stationery-1600.webp"], intro: "Material para estudiar, organizarte y trabajar en casa.", tagline: "Escritorio listo para rendir." },
] as const;
