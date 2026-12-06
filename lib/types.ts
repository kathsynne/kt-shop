export type Category = {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  sort_order: number;
  created_at?: string;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  image_path: string | null;
  category_id: string | null;
  short_description: string | null;
  description: string | null;
  highlights: string[];
  price: number | null;
  product_url: string;
  video_url: string | null;
  tags: string[];
  keywords: string | null;
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export const PRODUCT_COLUMNS =
  "id,name,slug,image_url,image_path,category_id,short_description,description,highlights,price,product_url,video_url,tags,keywords,is_featured,is_published,sort_order,created_at,updated_at";
